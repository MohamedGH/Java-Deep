/**
 * Pure functional Java Streams API & JVM Internals simulation engine:
 * 1. Lazy ReferencePipeline & Loop Fusion Tracer (vertical pull vs eager horizontal vs stateful barriers)
 * 2. LambdaMetafactory / invokedynamic & Effectively-Final Closure Analyzer
 * 3. Collectors, flatMap vs mapMulti & Java 24 Stream Gatherers (JEP 485)
 * 4. parallelStream() Spliterator Splitting & ForkJoinPool.commonPool Simulator
 */

export type StreamPresetId = 'numbers' | 'orders' | 'logs';

export type StreamIntermediateOp =
  | 'filter'
  | 'map'
  | 'distinct'
  | 'sorted'
  | 'limit';

export type StreamTerminalOp =
  | 'collect_list'
  | 'find_first'
  | 'count'
  | 'reduce_sum'
  | 'none';

export interface StreamTraceEvent {
  step: number;
  elementLabel: string;
  stage: 'source' | 'filter' | 'map' | 'distinct' | 'sorted_barrier' | 'limit' | 'terminal' | 'lazy_noop';
  outcome: 'PASSED' | 'DROPPED' | 'BUFFERED' | 'SHORT_CIRCUITED' | 'EMITTED' | 'UNEXECUTED';
  detail: string;
  valueAfter: string;
}

export interface StreamPipelineSimulation {
  executed: boolean;
  shortCircuited: boolean;
  totalSourceElements: number;
  elementsTouched: number;
  operationsExecuted: number;
  eagerEquivalentOps: number;
  intermediateListsAllocated: number;
  hasStatefulBarrier: boolean;
  resultValues: string[];
  terminalSummary: string;
  trace: StreamTraceEvent[];
  streamConsumedError?: string;
}

export interface StreamPipelineConfig {
  sourceNumbers: ReadonlyArray<number>;
  useFilterEven: boolean;
  useMapSquare: boolean;
  useDistinct: boolean;
  useSorted: boolean;
  limitCount: number | null;
  terminalOp: StreamTerminalOp;
  simulateReuseAfterTerminal?: boolean;
}

/**
 * Pure simulator modeling Java's ReferencePipeline pull/fusion model.
 * - Without a terminal op (`none`), 0 elements are touched (strict laziness).
 * - Without stateful ops (`sorted`/`distinct`), elements flow vertically one by one (loop fusion).
 * - With `limit(N)` or `findFirst()`, upstream traversal stops immediately once N items are satisfied.
 * - `sorted()` introduces a stateful barrier requiring full upstream drain before downstream continues.
 */
export const simulateStreamPipeline = (
  config: StreamPipelineConfig
): StreamPipelineSimulation => {
  const source = config.sourceNumbers;

  if (config.simulateReuseAfterTerminal && config.terminalOp !== 'none') {
    return {
      executed: false,
      shortCircuited: false,
      totalSourceElements: source.length,
      elementsTouched: 0,
      operationsExecuted: 0,
      eagerEquivalentOps: source.length * 3,
      intermediateListsAllocated: 0,
      hasStatefulBarrier: config.useSorted || config.useDistinct,
      resultValues: [],
      terminalSummary: 'IllegalStateException: stream has already been operated upon or closed',
      trace: [
        {
          step: 1,
          elementLabel: 'Stream<Integer>',
          stage: 'terminal',
          outcome: 'DROPPED',
          detail: 'ReferencePipeline.linkedOrConsumed == true : un Stream est à usage unique (single-use iterator/spliterator).',
          valueAfter: 'IllegalStateException'
        }
      ],
      streamConsumedError:
        'java.lang.IllegalStateException: stream has already been operated upon or closed'
    };
  }

  // Strict laziness: no terminal op => 0 execution
  if (config.terminalOp === 'none') {
    return {
      executed: false,
      shortCircuited: false,
      totalSourceElements: source.length,
      elementsTouched: 0,
      operationsExecuted: 0,
      eagerEquivalentOps: source.length * 2,
      intermediateListsAllocated: 0,
      hasStatefulBarrier: config.useSorted || config.useDistinct,
      resultValues: [],
      terminalSummary: 'Aucune opération terminale : le pipeline est paresseux (0 élément parcouru).',
      trace: [
        {
          step: 1,
          elementLabel: 'Pipeline',
          stage: 'lazy_noop',
          outcome: 'UNEXECUTED',
          detail:
            'filter()/map()/sorted() ne font qu’enchaîner des ReferencePipeline.StatelessOp en mémoire (~64 octets). Aucun itérateur démarré !',
          valueAfter: 'ReferencePipeline$2@0x4A10'
        }
      ]
    };
  }

  const trace: StreamTraceEvent[] = [];
  let stepCounter = 0;
  let operationsExecuted = 0;
  let elementsTouched = 0;
  let shortCircuited = false;
  const seenDistinct = new Set<number>();

  const targetLimit =
    config.terminalOp === 'find_first'
      ? 1
      : config.limitCount !== null
      ? Math.max(0, config.limitCount)
      : null;

  const hasStatefulBarrier = config.useSorted;

  // Eager comparison baseline: full pass per stage + intermediate ArrayLists
  const activeStageCount =
    (config.useFilterEven ? 1 : 0) +
    (config.useMapSquare ? 1 : 0) +
    (config.useDistinct ? 1 : 0) +
    (config.useSorted ? 1 : 0) +
    1;
  const eagerEquivalentOps = source.length * activeStageCount;

  const outputNumbers: number[] = [];

  if (!hasStatefulBarrier) {
    // True vertical loop fusion!
    for (let i = 0; i < source.length; i++) {
      if (targetLimit !== null && outputNumbers.length >= targetLimit) {
        shortCircuited = true;
        trace.push({
          step: ++stepCounter,
          elementLabel: `[${source.slice(i).join(', ')}]`,
          stage: 'limit',
          outcome: 'SHORT_CIRCUITED',
          detail: `Court-circuit atteint (${targetLimit} élément(s) produit(s)) : les ${source.length - i} éléments restants ne sont jamais lus.`,
          valueAfter: 'STOP'
        });
        break;
      }

      const raw = source[i];
      elementsTouched++;
      let current = raw;

      trace.push({
        step: ++stepCounter,
        elementLabel: `#${i + 1} (${raw})`,
        stage: 'source',
        outcome: 'PASSED',
        detail: `Spliterator.tryAdvance() extrait ${raw}`,
        valueAfter: String(raw)
      });

      if (config.useFilterEven) {
        operationsExecuted++;
        if (current % 2 !== 0) {
          trace.push({
            step: ++stepCounter,
            elementLabel: `#${i + 1} (${raw})`,
            stage: 'filter',
            outcome: 'DROPPED',
            detail: `filter(n -> n % 2 == 0) rejette ${current} immédiatement (aucune étape suivante exécutée pour cet élément).`,
            valueAfter: '✗'
          });
          continue;
        }
        trace.push({
          step: ++stepCounter,
          elementLabel: `#${i + 1} (${raw})`,
          stage: 'filter',
          outcome: 'PASSED',
          detail: `filter(n -> n % 2 == 0) accepte ${current}`,
          valueAfter: String(current)
        });
      }

      if (config.useMapSquare) {
        operationsExecuted++;
        const nextVal = current * current;
        trace.push({
          step: ++stepCounter,
          elementLabel: `#${i + 1} (${raw})`,
          stage: 'map',
          outcome: 'PASSED',
          detail: `map(n -> n * n) transforme ${current} → ${nextVal} dans le même cadre de pile (loop fusion)`,
          valueAfter: String(nextVal)
        });
        current = nextVal;
      }

      if (config.useDistinct) {
        operationsExecuted++;
        if (seenDistinct.has(current)) {
          trace.push({
            step: ++stepCounter,
            elementLabel: `#${i + 1} (${raw})`,
            stage: 'distinct',
            outcome: 'DROPPED',
            detail: `distinct() détecte doublon ${current} dans ConcurrentHashMap/HashSet interne.`,
            valueAfter: '✗'
          });
          continue;
        }
        seenDistinct.add(current);
        trace.push({
          step: ++stepCounter,
          elementLabel: `#${i + 1} (${raw})`,
          stage: 'distinct',
          outcome: 'PASSED',
          detail: `distinct() enregistre clé unique ${current}`,
          valueAfter: String(current)
        });
      }

      operationsExecuted++;
      outputNumbers.push(current);
      trace.push({
        step: ++stepCounter,
        elementLabel: `#${i + 1} (${raw})`,
        stage: 'terminal',
        outcome: 'EMITTED',
        detail: `Sink terminal reçoit ${current}`,
        valueAfter: String(current)
      });

      if (targetLimit !== null && outputNumbers.length >= targetLimit && i < source.length - 1) {
        shortCircuited = true;
        trace.push({
          step: ++stepCounter,
          elementLabel: `[${source.slice(i + 1).join(', ')}]`,
          stage: 'limit',
          outcome: 'SHORT_CIRCUITED',
          detail: `Court-circuit actif (${config.terminalOp === 'find_first' ? 'findFirst()' : `limit(${targetLimit})`}) : arrêt immédiat sans évaluer ${source.length - (i + 1)} élément(s).`,
          valueAfter: 'STOP'
        });
        break;
      }
    }
  } else {
    // Stateful barrier: sorted() must consume ALL pre-sorted elements into a buffer first!
    const preSortBuffer: number[] = [];
    for (let i = 0; i < source.length; i++) {
      const raw = source[i];
      elementsTouched++;
      let current = raw;

      if (config.useFilterEven) {
        operationsExecuted++;
        if (current % 2 !== 0) {
          trace.push({
            step: ++stepCounter,
            elementLabel: `#${i + 1} (${raw})`,
            stage: 'filter',
            outcome: 'DROPPED',
            detail: `filter rejette ${current} avant la barrière sorted()`,
            valueAfter: '✗'
          });
          continue;
        }
      }

      if (config.useMapSquare) {
        operationsExecuted++;
        current = current * current;
      }

      if (config.useDistinct) {
        operationsExecuted++;
        if (seenDistinct.has(current)) continue;
        seenDistinct.add(current);
      }

      operationsExecuted++;
      preSortBuffer.push(current);
      trace.push({
        step: ++stepCounter,
        elementLabel: `#${i + 1} (${raw})`,
        stage: 'sorted_barrier',
        outcome: 'BUFFERED',
        detail: `Barrière stateful sorted() : accumule ${current} dans SpinedBuffer/array avant TimSort (impossible de court-circuiter en amont !)`,
        valueAfter: `[${preSortBuffer.join(', ')}]`
      });
    }

    const sortedValues = [...preSortBuffer].sort((a, b) => a - b);
    operationsExecuted += sortedValues.length;
    trace.push({
      step: ++stepCounter,
      elementLabel: 'Arrays.sort()',
      stage: 'sorted_barrier',
      outcome: 'PASSED',
      detail: `TimSort O(N log N) exécuté sur ${sortedValues.length} élément(s) : [${sortedValues.join(', ')}]`,
      valueAfter: `[${sortedValues.join(', ')}]`
    });

    for (let j = 0; j < sortedValues.length; j++) {
      if (targetLimit !== null && outputNumbers.length >= targetLimit) {
        shortCircuited = true;
        trace.push({
          step: ++stepCounter,
          elementLabel: `post-sort`,
          stage: 'limit',
          outcome: 'SHORT_CIRCUITED',
          detail: `Court-circuit post-tri après ${targetLimit} élément(s) (le tri en amont a tout de même consommé 100% de la source).`,
          valueAfter: 'STOP'
        });
        break;
      }
      outputNumbers.push(sortedValues[j]);
      operationsExecuted++;
      trace.push({
        step: ++stepCounter,
        elementLabel: `sorted[${j}]`,
        stage: 'terminal',
        outcome: 'EMITTED',
        detail: `Sink terminal reçoit ${sortedValues[j]}`,
        valueAfter: String(sortedValues[j])
      });
    }
  }

  let terminalSummary = '';
  if (config.terminalOp === 'collect_list') {
    terminalSummary = `List.of(${outputNumbers.join(', ')}) [${outputNumbers.length} élément(s)]`;
  } else if (config.terminalOp === 'find_first') {
    terminalSummary =
      outputNumbers.length > 0
        ? `Optional.of(${outputNumbers[0]})`
        : 'Optional.empty()';
  } else if (config.terminalOp === 'count') {
    terminalSummary = `long count = ${outputNumbers.length}L`;
  } else if (config.terminalOp === 'reduce_sum') {
    const sum = outputNumbers.reduce((acc, v) => acc + v, 0);
    terminalSummary = `reduce(0, Integer::sum) = ${sum}`;
  }

  return {
    executed: true,
    shortCircuited,
    totalSourceElements: source.length,
    elementsTouched,
    operationsExecuted,
    eagerEquivalentOps,
    intermediateListsAllocated: hasStatefulBarrier ? 1 : 0,
    hasStatefulBarrier,
    resultValues: outputNumbers.map(String),
    terminalSummary,
    trace
  };
};

export type LambdaImplementationKind =
  | 'stateless_lambda'
  | 'capturing_lambda'
  | 'method_reference'
  | 'mutating_capture_error'
  | 'anonymous_class_legacy';

export interface LambdaInternalsProfile {
  kind: LambdaImplementationKind;
  compilesCleanly: boolean;
  compileError?: string;
  bytecodeInstruction: string;
  classFilesGenerated: number;
  heapAllocationPerCallBytes: number;
  singletonCached: boolean;
  javaSnippet: string;
  bytecodeDisassembly: string[];
  explanation: string;
}

/**
 * Pure evaluator explaining how javac + JVM implement lambdas via invokedynamic & LambdaMetafactory.
 */
export const evaluateLambdaInternals = (
  kind: LambdaImplementationKind
): LambdaInternalsProfile => {
  switch (kind) {
    case 'stateless_lambda':
      return {
        kind,
        compilesCleanly: true,
        bytecodeInstruction: 'invokedynamic #0:test()Ljava/util/function/Predicate;',
        classFilesGenerated: 0,
        heapAllocationPerCallBytes: 0,
        singletonCached: true,
        javaSnippet: `list.stream().filter(n -> n % 2 == 0).toList();`,
        bytecodeDisassembly: [
          '0: invokedynamic #12, 0 // BootstrapMethods[0]: LambdaMetafactory.metafactory',
          '5: invokeinterface #18, 2 // Stream.filter:(Predicate)Stream',
          '// Méthode synthétique privée générée dans la classe hôte :',
          'private static boolean lambda$main$0(Integer n) { return n % 2 == 0; }'
        ],
        explanation:
          'Aucune capture de variable locale : LambdaMetafactory génère une classe cachée (Hidden Class) une seule fois au premier appel et met en cache un singleton permanent (0 octet alloué sur le tas par appel).'
      };

    case 'capturing_lambda':
      return {
        kind,
        compilesCleanly: true,
        bytecodeInstruction: 'invokedynamic #0:apply(I)Ljava/util/function/Function;',
        classFilesGenerated: 0,
        heapAllocationPerCallBytes: 24,
        singletonCached: false,
        javaSnippet: `int factor = 3; // effectively final\nlist.stream().map(n -> n * factor).toList();`,
        bytecodeDisassembly: [
          '2: iload_1 // Charge factor depuis la pile locale',
          '3: invokedynamic #14, 0 // metafactory(factor: int) -> Function',
          '// Hidden Class avec champ final int arg$1',
          'private static Integer lambda$main$1(int factor, Integer n) { return n * factor; }'
        ],
        explanation:
          'Capture de variable locale "factor" : le CallSite crée une petite instance (~24 octets avec en-tête 16B + int 4B + padding) à chaque exécution contenant une COPIE de la valeur de factor (d’où l’obligation qu’elle soit effectively final).'
      };

    case 'method_reference':
      return {
        kind,
        compilesCleanly: true,
        bytecodeInstruction: 'invokedynamic #0:apply()Ljava/util/function/BinaryOperator;',
        classFilesGenerated: 0,
        heapAllocationPerCallBytes: 0,
        singletonCached: true,
        javaSnippet: `int total = list.stream().reduce(0, Integer::sum);`,
        bytecodeDisassembly: [
          '0: iconst_0',
          '1: invokedynamic #16, 0 // Direct MethodHandle REF_invokeStatic Integer.sum:(II)I',
          '6: invokeinterface #22, 3 // Stream.reduce:(Object, BinaryOperator)Object'
        ],
        explanation:
          'Encore plus direct qu’une lambda : aucune méthode synthétique lambda$0 n’est même générée par javac ! LambdaMetafactory relie directement le MethodHandle natif de Integer.sum.'
      };

    case 'mutating_capture_error':
      return {
        kind,
        compilesCleanly: false,
        compileError:
          'error: local variables referenced from a lambda expression must be final or effectively final',
        bytecodeInstruction: 'COMPILATION ABORTED (javac Attr.checkEffectivelyFinal)',
        classFilesGenerated: 0,
        heapAllocationPerCallBytes: 0,
        singletonCached: false,
        javaSnippet: `int sum = 0;\nlist.forEach(n -> { sum += n; }); // ERREUR DE COMPILATION !`,
        bytecodeDisassembly: [
          '// javac refuse la compilation :',
          '// "sum" vit sur la Stack du thread appelant.',
          '// La lambda peut être exécutée plus tard ou dans un autre thread (parallelStream).'
        ],
        explanation:
          'En Java, les variables locales vivent sur la Pile (Stack) qui disparaît au retour de la méthode. Pour éviter des pointeurs pendants comme en C, Java copie la valeur dans la lambda et interdit toute réassignation.'
      };

    case 'anonymous_class_legacy':
      return {
        kind,
        compilesCleanly: true,
        bytecodeInstruction: 'new Main$1; dup; invokespecial Main$1.<init>',
        classFilesGenerated: 1,
        heapAllocationPerCallBytes: 32,
        singletonCached: false,
        javaSnippet: `list.stream().filter(new Predicate<Integer>() {\n  public boolean test(Integer n) { return n % 2 == 0; }\n});`,
        bytecodeDisassembly: [
          '0: new #2 // class Main$1',
          '3: dup',
          '4: invokespecial #3 // Main$1.<init>()',
          '// Génère physiquement Main$1.class sur disque (coût Metaspace + chargement)'
        ],
        explanation:
          'Avant Java 8 : génère un vrai fichier .class sur disque (Main$1.class), charge des métadonnées dans le Metaspace et alloue un nouvel objet à chaque passage.'
      };
  }
};

export interface StreamOrderItem {
  id: string;
  customer: string;
  tier: 'VIP' | 'STANDARD';
  tags: string[];
  amount: number;
}

export interface CollectorsAndGatherersResult {
  groupedByTier: Record<string, string[]>;
  partitionedHighValue: { high: string[]; regular: string[] };
  flatMappedTags: string[];
  windowFixedChunks: string[][];
  windowSlidingChunks: string[][];
  runningScanTotals: number[];
  toMapError: string | null;
  toMapSafeResult: Record<string, number>;
}

/**
 * Pure simulation of Collectors (groupingBy, partitioningBy, toMap conflict trap),
 * flatMap vs mapMulti, and Java 24 Stream Gatherers (JEP 485).
 */
export const evaluateCollectorsAndGatherers = (
  orders: ReadonlyArray<StreamOrderItem>,
  windowSize: number,
  thresholdAmount: number,
  useToMapMergeFunction: boolean
): CollectorsAndGatherersResult => {
  const safeWindow = Math.max(1, Math.min(4, windowSize));

  const groupedByTier: Record<string, string[]> = {};
  for (const o of orders) {
    if (!groupedByTier[o.tier]) groupedByTier[o.tier] = [];
    groupedByTier[o.tier].push(`${o.id}(${o.customer})`);
  }

  const partitionedHighValue = {
    high: orders.filter((o) => o.amount >= thresholdAmount).map((o) => `${o.id}: ${o.amount}€`),
    regular: orders.filter((o) => o.amount < thresholdAmount).map((o) => `${o.id}: ${o.amount}€`)
  };

  // flatMap deduplicated tags preserving encounter order
  const flatMappedTags = Array.from(new Set(orders.flatMap((o) => o.tags)));

  // Gatherers.windowFixed(n)
  const amounts = orders.map((o) => `${o.id}:${o.amount}€`);
  const windowFixedChunks: string[][] = [];
  for (let i = 0; i < amounts.length; i += safeWindow) {
    windowFixedChunks.push(amounts.slice(i, i + safeWindow));
  }

  // Gatherers.windowSliding(n)
  const windowSlidingChunks: string[][] = [];
  if (amounts.length >= safeWindow) {
    for (let i = 0; i <= amounts.length - safeWindow; i++) {
      windowSlidingChunks.push(amounts.slice(i, i + safeWindow));
    }
  } else if (amounts.length > 0) {
    windowSlidingChunks.push([...amounts]);
  }

  // Gatherers.scan(() -> 0, Integer::sum)
  const runningScanTotals: number[] = [];
  let running = 0;
  for (const o of orders) {
    running += o.amount;
    runningScanTotals.push(running);
  }

  // Collectors.toMap(Order::customer, Order::amount) duplicate key check
  const seenCustomers = new Set<string>();
  let duplicateCustomer: string | null = null;
  const toMapSafeResult: Record<string, number> = {};

  for (const o of orders) {
    if (seenCustomers.has(o.customer) && duplicateCustomer === null) {
      duplicateCustomer = o.customer;
    }
    seenCustomers.add(o.customer);
    toMapSafeResult[o.customer] = (toMapSafeResult[o.customer] ?? 0) + o.amount;
  }

  const toMapError =
    !useToMapMergeFunction && duplicateCustomer !== null
      ? `IllegalStateException: Duplicate key ${duplicateCustomer} (attempted merging values without BinaryOperator mergeFunction)`
      : null;

  return {
    groupedByTier,
    partitionedHighValue,
    flatMappedTags,
    windowFixedChunks,
    windowSlidingChunks,
    runningScanTotals,
    toMapError,
    toMapSafeResult
  };
};

export type SpliteratorSourceType = 'array_list' | 'linked_list' | 'stream_iterate';

export interface ParallelStreamSimulation {
  sourceType: SpliteratorSourceType;
  elementCount: number;
  isBlockingIo: boolean;
  useUnsafeExternalList: boolean;
  cpuCores: number;
  splitCostQuality: 'O(1) Balanced' | 'O(N) Poor Split' | 'Sequential Spine';
  spliteratorFlags: string[];
  sequentialMs: number;
  parallelMs: number;
  speedupRatio: number;
  commonPoolStarved: boolean;
  raceConditionLostElements: number;
  verdict: string;
}

/**
 * Pure simulation modeling parallelStream() performance, Spliterator splitting,
 * ForkJoinPool.commonPool starvation, and shared-mutable-list race conditions.
 */
export const simulateParallelStream = (params: {
  sourceType: SpliteratorSourceType;
  elementCount: number;
  isBlockingIo: boolean;
  useUnsafeExternalList: boolean;
  cpuCores?: number;
}): ParallelStreamSimulation => {
  const cores = Math.max(2, params.cpuCores ?? 8);
  const count = Math.max(10, params.elementCount);

  const splitCostQuality: ParallelStreamSimulation['splitCostQuality'] =
    params.sourceType === 'array_list'
      ? 'O(1) Balanced'
      : params.sourceType === 'linked_list'
      ? 'O(N) Poor Split'
      : 'Sequential Spine';

  const spliteratorFlags =
    params.sourceType === 'array_list'
      ? ['ORDERED', 'SIZED', 'SUBSIZED']
      : params.sourceType === 'linked_list'
      ? ['ORDERED', 'SIZED']
      : ['ORDERED', 'IMMUTABLE'];

  // Sequential cost baseline (ms)
  const perElementMs = params.isBlockingIo ? 2.5 : 0.015;
  const sequentialMs = Math.round(count * perElementMs * 10) / 10;

  let parallelMs: number;
  if (params.isBlockingIo) {
    // Blocking I/O saturates commonPool (cores - 1) and causes context-switch overhead + starvation
    const commonPoolWorkers = Math.max(1, cores - 1);
    const batches = Math.ceil(count / commonPoolWorkers);
    parallelMs = Math.round((batches * 2.5 + 12) * 10) / 10;
  } else if (params.sourceType === 'array_list') {
    const forkOverheadMs = 1.8;
    const parallelWork = (count * perElementMs) / (cores * 0.85);
    parallelMs = Math.round((forkOverheadMs + parallelWork) * 10) / 10;
  } else if (params.sourceType === 'linked_list') {
    // LinkedList splits in O(N) chunks -> copies into arrays during trySplit()
    const splitPenaltyMs = count * 0.018;
    parallelMs = Math.round((splitPenaltyMs + (count * perElementMs) / 2.2) * 10) / 10;
  } else {
    // Stream.iterate cannot split efficiently -> often slower than sequential!
    parallelMs = Math.round((sequentialMs * 1.45 + 2.5) * 10) / 10;
  }

  const speedupRatio = Math.round((sequentialMs / Math.max(0.1, parallelMs)) * 100) / 100;
  const commonPoolStarved = params.isBlockingIo;
  const raceConditionLostElements = params.useUnsafeExternalList
    ? Math.max(1, Math.round(count * 0.14))
    : 0;

  let verdict = '';
  if (params.useUnsafeExternalList) {
    verdict = `RACE CONDITION : ${raceConditionLostElements} élément(s) perdus ou ArrayIndexOutOfBoundsException ! Utilisez .collect(Collectors.toList()) ou .toList().`;
  } else if (params.isBlockingIo) {
    verdict = `FAMINE ForkJoinPool.commonPool : les appels bloquants monopolisent les ${cores - 1} threads partagés de toute la JVM ! Utilisez Virtual Threads ou CompletableFuture avec Executor dédié.`;
  } else if (params.sourceType !== 'array_list') {
    verdict =
      params.sourceType === 'linked_list'
        ? `Spliterator sous-optimal (O(N) pour diviser LinkedList) : l’overhead de copie annule une grande partie du gain parallèle (${speedupRatio}x).`
        : `Stream.iterate() est intrinsèquement séquentiel : parallelStream() est PLUS LENT que stream() (${speedupRatio}x).`;
  } else if (count < 500) {
    verdict = `Volume trop faible (${count} éléments) : le coût de ForkJoinTask (${parallelMs} ms) dépasse le séquentiel (${sequentialMs} ms).`;
  } else {
    verdict = `Gain idéal (${speedupRatio}x) : ArrayList Spliterator (SIZED | SUBSIZED) découpe l’espace en O(1) sur ${cores} cœurs.`;
  }

  return {
    sourceType: params.sourceType,
    elementCount: count,
    isBlockingIo: params.isBlockingIo,
    useUnsafeExternalList: params.useUnsafeExternalList,
    cpuCores: cores,
    splitCostQuality,
    spliteratorFlags,
    sequentialMs,
    parallelMs,
    speedupRatio,
    commonPoolStarved,
    raceConditionLostElements,
    verdict
  };
};
