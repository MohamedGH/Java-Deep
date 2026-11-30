import React, { useState } from 'react';
import { useJavaStore } from '../store/useJavaStore';
import { getCompactMetrics } from '../utils/compactEngine';
import {
  StreamOrderItem,
  StreamTerminalOp,
  LambdaImplementationKind,
  SpliteratorSourceType,
  simulateStreamPipeline,
  evaluateLambdaInternals,
  evaluateCollectorsAndGatherers,
  simulateParallelStream
} from '../utils/streamEngine';
import {
  Workflow,
  Zap,
  Cpu,
  Layers,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Terminal,
  GitMerge,
  Split,
  Ban,
  ArrowRight,
  RotateCcw
} from 'lucide-react';

type StreamTab = 'pipeline' | 'lambdas' | 'collectors' | 'parallel';

const SOURCE_PRESETS: Array<{ id: string; label: string; values: number[] }> = [
  { id: 'seq', label: '[1, 2, 3, 4, 5, 6, 7, 8]', values: [1, 2, 3, 4, 5, 6, 7, 8] },
  { id: 'unsorted', label: '[3, 2, 2, 4, 1, 6, 8, 5]', values: [3, 2, 2, 4, 1, 6, 8, 5] },
  { id: 'late_even', label: '[1, 3, 5, 7, 9, 10]', values: [1, 3, 5, 7, 9, 10] }
];

const SAMPLE_ORDERS: StreamOrderItem[] = [
  { id: 'CMD-1', customer: 'Alice', tier: 'VIP', tags: ['jvm', 'cloud'], amount: 240 },
  { id: 'CMD-2', customer: 'Bob', tier: 'STANDARD', tags: ['web', 'cloud'], amount: 85 },
  { id: 'CMD-3', customer: 'Alice', tier: 'VIP', tags: ['spring', 'jvm'], amount: 160 },
  { id: 'CMD-4', customer: 'Claire', tier: 'STANDARD', tags: ['sql'], amount: 310 },
  { id: 'CMD-5', customer: 'Dan', tier: 'VIP', tags: ['loom', 'spring'], amount: 120 }
];

export const StreamView: React.FC = () => {
  const { language, addError, isCompactMode } = useJavaStore();
  const density = getCompactMetrics(isCompactMode);
  const [activeTab, setActiveTab] = useState<StreamTab>('pipeline');

  // --- Tab 1: Lazy Pipeline & Loop Fusion State ---
  const [presetId, setPresetId] = useState<string>('seq');
  const [useFilterEven, setUseFilterEven] = useState<boolean>(true);
  const [useMapSquare, setUseMapSquare] = useState<boolean>(true);
  const [useDistinct, setUseDistinct] = useState<boolean>(false);
  const [useSorted, setUseSorted] = useState<boolean>(false);
  const [limitEnabled, setLimitEnabled] = useState<boolean>(true);
  const [limitCount, setLimitCount] = useState<number>(2);
  const [terminalOp, setTerminalOp] = useState<StreamTerminalOp>('collect_list');
  const [simulateReuse, setSimulateReuse] = useState<boolean>(false);

  const activePreset = SOURCE_PRESETS.find((p) => p.id === presetId) ?? SOURCE_PRESETS[0];
  const pipelineSim = simulateStreamPipeline({
    sourceNumbers: activePreset.values,
    useFilterEven,
    useMapSquare,
    useDistinct,
    useSorted,
    limitCount: limitEnabled ? limitCount : null,
    terminalOp,
    simulateReuseAfterTerminal: simulateReuse
  });

  // --- Tab 2: Lambda & invokedynamic State ---
  const [lambdaKind, setLambdaKind] = useState<LambdaImplementationKind>('stateless_lambda');
  const lambdaProfile = evaluateLambdaInternals(lambdaKind);

  // --- Tab 3: Collectors & Gatherers State ---
  const [windowSize, setWindowSize] = useState<number>(2);
  const [thresholdAmount, setThresholdAmount] = useState<number>(150);
  const [useToMapMerge, setUseToMapMerge] = useState<boolean>(true);
  const collectorsRes = evaluateCollectorsAndGatherers(
    SAMPLE_ORDERS,
    windowSize,
    thresholdAmount,
    useToMapMerge
  );

  // --- Tab 4: Parallel Stream & Spliterator State ---
  const [sourceType, setSourceType] = useState<SpliteratorSourceType>('array_list');
  const [elementCount, setElementCount] = useState<number>(5000);
  const [isBlockingIo, setIsBlockingIo] = useState<boolean>(false);
  const [useUnsafeList, setUseUnsafeList] = useState<boolean>(false);
  const parallelSim = simulateParallelStream({
    sourceType,
    elementCount,
    isBlockingIo,
    useUnsafeExternalList: useUnsafeList,
    cpuCores: 8
  });

  const handleToggleReuse = () => {
    const next = !simulateReuse;
    setSimulateReuse(next);
    if (next && terminalOp !== 'none') {
      addError(
        language === 'fr'
          ? 'IllegalStateException : ce Stream a déjà été consommé par une opération terminale !'
          : 'IllegalStateException: stream has already been operated upon or closed!'
      );
    }
  };

  const handleSelectLambda = (kind: LambdaImplementationKind) => {
    setLambdaKind(kind);
    if (kind === 'mutating_capture_error') {
      addError(
        language === 'fr'
          ? 'Erreur javac : les variables locales capturées par une lambda doivent être final ou effectively final.'
          : 'javac error: local variables referenced from a lambda expression must be final or effectively final.'
      );
    }
  };

  const handleToggleToMapMerge = () => {
    const next = !useToMapMerge;
    setUseToMapMerge(next);
    if (!next) {
      addError(
        language === 'fr'
          ? 'IllegalStateException : Duplicate key Alice dans Collectors.toMap() sans fonction de fusion !'
          : 'IllegalStateException: Duplicate key Alice in Collectors.toMap() without merge function!'
      );
    }
  };

  const handleToggleUnsafeList = () => {
    const next = !useUnsafeList;
    setUseUnsafeList(next);
    if (next) {
      addError(
        language === 'fr'
          ? 'Race Condition détectée : ArrayList.add() depuis parallelStream() corrompt les indices !'
          : 'Race Condition detected: mutating shared ArrayList inside parallelStream() drops elements!'
      );
    }
  };

  const handleToggleBlockingIo = () => {
    const next = !isBlockingIo;
    setIsBlockingIo(next);
    if (next) {
      addError(
        language === 'fr'
          ? 'Famine ForkJoinPool.commonPool : évitez tout I/O bloquant dans un parallelStream() !'
          : 'ForkJoinPool.commonPool starvation: avoid blocking I/O inside parallelStream()!'
      );
    }
  };

  const generatedJavaCode = [
    `List<Integer> src = List.of(${activePreset.values.join(', ')});`,
    `var result = src.stream()`,
    useFilterEven ? `    .filter(n -> n % 2 == 0)` : null,
    useMapSquare ? `    .map(n -> n * n)` : null,
    useDistinct ? `    .distinct()` : null,
    useSorted ? `    .sorted()` : null,
    limitEnabled ? `    .limit(${limitCount})` : null,
    terminalOp === 'collect_list'
      ? `    .toList();`
      : terminalOp === 'find_first'
      ? `    .findFirst();`
      : terminalOp === 'count'
      ? `    .count();`
      : terminalOp === 'reduce_sum'
      ? `    .reduce(0, Integer::sum);`
      : `    // Aucune opération terminale -> exécution paresseuse différée`
  ]
    .filter(Boolean)
    .join('\n');

  const maxBarMs = Math.max(parallelSim.sequentialMs, parallelSim.parallelMs, 1);

  return (
    <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${density.pageSpacing}`}>
      {/* Header */}
      <section
        className={`bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.sectionPadding} ${
          isCompactMode ? 'space-y-3' : 'space-y-4'
        }`}
      >
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-400">
            <Workflow className="w-4 h-4 shrink-0" />
            <span>Java 8–24 · ReferencePipeline · invokedynamic · Gatherers · Spliterator</span>
          </div>
          <h1
            className={`${
              isCompactMode ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
            } font-extrabold text-white tracking-tight text-balance`}
          >
            {language === 'fr'
              ? 'Java Streams : Pipelines Paresseux, Lambdas & Parallélisme'
              : 'Java Streams: Lazy Pipelines, Lambdas & Parallelism'}
          </h1>
          {!isCompactMode && (
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {language === 'fr'
                ? 'Explorez la mécanique interne des Streams Java : fusion verticale des boucles (loop fusion), court-circuits, barrières stateful comme sorted(), bytecode invokedynamic, Gatherers Java 24 et pièges de ForkJoinPool.commonPool().'
                : 'Explore Java Stream internals: vertical loop fusion, short-circuiting, stateful barriers like sorted(), invokedynamic lambdas, Java 24 Gatherers, and ForkJoinPool.commonPool() traps.'}
            </p>
          )}
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-3 border-t border-slate-800/90 pb-1">
          {[
            {
              id: 'pipeline' as const,
              fr: 'Pipeline & Loop Fusion',
              en: 'Pipeline & Loop Fusion',
              icon: <Workflow className="w-3.5 h-3.5 shrink-0" />
            },
            {
              id: 'lambdas' as const,
              fr: 'invokedynamic & Lambdas',
              en: 'invokedynamic & Lambdas',
              icon: <Cpu className="w-3.5 h-3.5 shrink-0" />
            },
            {
              id: 'collectors' as const,
              fr: 'Collectors, flatMap & Gatherers',
              en: 'Collectors, flatMap & Gatherers',
              icon: <GitMerge className="w-3.5 h-3.5 shrink-0" />
            },
            {
              id: 'parallel' as const,
              fr: 'parallelStream & Spliterator',
              en: 'parallelStream & Spliterator',
              icon: <Split className="w-3.5 h-3.5 shrink-0" />
            }
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[44px] sm:min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 border ${
                  active
                    ? 'bg-sky-500 text-slate-950 border-sky-400 font-bold'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:text-white'
                }`}
              >
                {tab.icon}
                <span>{language === 'fr' ? tab.fr : tab.en}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* =================================================================== */}
      {/* TAB 1: LAZY PIPELINE & VERTICAL LOOP FUSION                         */}
      {/* =================================================================== */}
      {activeTab === 'pipeline' && (
        <div className={`grid grid-cols-1 lg:grid-cols-12 items-start ${density.gridGap}`}>
          {/* Control Deck */}
          <div className={`lg:col-span-5 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-sky-400" />
                <span>{language === 'fr' ? 'Construction du Pipeline' : 'Pipeline Builder'}</span>
              </h2>
              <button
                onClick={() => {
                  setPresetId('seq');
                  setUseFilterEven(true);
                  setUseMapSquare(true);
                  setUseDistinct(false);
                  setUseSorted(false);
                  setLimitEnabled(true);
                  setLimitCount(2);
                  setTerminalOp('collect_list');
                  setSimulateReuse(false);
                }}
                className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-slate-300 flex items-center gap-1 whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{language === 'fr' ? 'Réinitialiser' : 'Reset'}</span>
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1.5 font-medium">1. Source (Collection) :</label>
                <div className="grid grid-cols-1 gap-1.5">
                  {SOURCE_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setPresetId(p.id)}
                      className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-left font-mono transition-colors ${
                        presetId === p.id
                          ? 'bg-sky-500/15 border-sky-500/50 text-sky-300 font-semibold'
                          : 'bg-[#090D16] border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1.5 font-medium">
                  2. Opérations intermédiaires (Paresseuses) :
                </label>
                <div className="grid grid-cols-2 gap-2 font-mono">
                  <button
                    onClick={() => setUseFilterEven(!useFilterEven)}
                    className={`min-h-[44px] p-2.5 rounded-xl border text-left transition-colors ${
                      useFilterEven
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                        : 'bg-[#090D16] border-slate-800 text-slate-500'
                    }`}
                  >
                    <div className="font-semibold">.filter(pair)</div>
                    <div className="text-[10px] text-slate-400">StatelessOp</div>
                  </button>

                  <button
                    onClick={() => setUseMapSquare(!useMapSquare)}
                    className={`min-h-[44px] p-2.5 rounded-xl border text-left transition-colors ${
                      useMapSquare
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                        : 'bg-[#090D16] border-slate-800 text-slate-500'
                    }`}
                  >
                    <div className="font-semibold">.map(n * n)</div>
                    <div className="text-[10px] text-slate-400">StatelessOp</div>
                  </button>

                  <button
                    onClick={() => setUseDistinct(!useDistinct)}
                    className={`min-h-[44px] p-2.5 rounded-xl border text-left transition-colors ${
                      useDistinct
                        ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                        : 'bg-[#090D16] border-slate-800 text-slate-500'
                    }`}
                  >
                    <div className="font-semibold">.distinct()</div>
                    <div className="text-[10px] text-slate-400">StatefulOp (Set)</div>
                  </button>

                  <button
                    onClick={() => setUseSorted(!useSorted)}
                    className={`min-h-[44px] p-2.5 rounded-xl border text-left transition-colors ${
                      useSorted
                        ? 'bg-rose-500/15 border-rose-500/50 text-rose-300'
                        : 'bg-[#090D16] border-slate-800 text-slate-500'
                    }`}
                  >
                    <div className="font-semibold">.sorted()</div>
                    <div className="text-[10px] text-slate-400">Barrière complète</div>
                  </button>
                </div>
              </div>

              <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <button
                    onClick={() => setLimitEnabled(!limitEnabled)}
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg border font-mono text-xs font-semibold ${
                      limitEnabled
                        ? 'bg-sky-500/15 border-sky-500/50 text-sky-300'
                        : 'bg-slate-900 border-slate-800 text-slate-500'
                    }`}
                  >
                    .limit({limitCount}) : {limitEnabled ? 'ACTIF' : 'INACTIF'}
                  </button>
                  <span className="font-mono text-amber-400 tabular-nums font-bold">N = {limitCount}</span>
                </div>
                {limitEnabled && (
                  <input
                    type="range"
                    min={1}
                    max={5}
                    step={1}
                    value={limitCount}
                    onChange={(e) => setLimitCount(Number(e.target.value))}
                    className="w-full accent-sky-500"
                  />
                )}
              </div>

              <div>
                <label className="text-slate-400 block mb-1.5 font-medium">3. Opération terminale (Déclencheur) :</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { id: 'collect_list' as const, label: '.toList()' },
                    { id: 'find_first' as const, label: '.findFirst()' },
                    { id: 'count' as const, label: '.count()' },
                    { id: 'reduce_sum' as const, label: '.reduce(sum)' },
                    { id: 'none' as const, label: 'Aucune (Lazy)' }
                  ].map((op) => (
                    <button
                      key={op.id}
                      onClick={() => {
                        setTerminalOp(op.id);
                        if (op.id === 'none') setSimulateReuse(false);
                      }}
                      className={`min-h-[40px] px-3 py-1.5 rounded-xl border font-mono text-xs font-semibold transition-colors ${
                        terminalOp === op.id
                          ? 'bg-sky-500 text-slate-950 border-sky-400 font-bold'
                          : 'bg-[#090D16] border-slate-800 text-slate-300 hover:text-white'
                      }`}
                    >
                      {op.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={handleToggleReuse}
                disabled={terminalOp === 'none'}
                className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between transition-colors disabled:opacity-40 ${
                  simulateReuse
                    ? 'bg-rose-500/20 border-rose-500/50 text-rose-300'
                    : 'bg-[#090D16] border-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                <span>Tester piège : réutiliser le Stream consommé</span>
                <span className="font-mono font-bold">{simulateReuse ? 'ACTIF' : 'OFF'}</span>
              </button>
            </div>
          </div>

          {/* Stage & Trace */}
          <div className={`lg:col-span-7 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-sky-400" />
                <span className="text-sm font-bold text-white">Trace d'Exécution & Loop Fusion</span>
              </div>
              <span className="text-xs font-mono text-amber-400">
                {pipelineSim.terminalSummary}
              </span>
            </div>

            <pre className="bg-[#090D16] border border-slate-800 rounded-xl p-3.5 font-mono text-xs text-slate-200 overflow-x-auto leading-relaxed">
              {generatedJavaCode}
            </pre>

            {/* KPI Summary Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono">
              <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3">
                <div className="text-slate-400 text-[11px]">Éléments lus</div>
                <div className="text-base font-bold text-sky-400 tabular-nums">
                  {pipelineSim.elementsTouched} / {pipelineSim.totalSourceElements}
                </div>
              </div>
              <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3">
                <div className="text-slate-400 text-[11px]">Opérations vs Eager</div>
                <div className="text-base font-bold text-emerald-400 tabular-nums">
                  {pipelineSim.operationsExecuted} <span className="text-slate-500 text-xs">/ {pipelineSim.eagerEquivalentOps}</span>
                </div>
              </div>
              <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3">
                <div className="text-slate-400 text-[11px]">Listes intermédiaires</div>
                <div className="text-base font-bold text-amber-400 tabular-nums">
                  {pipelineSim.intermediateListsAllocated}
                </div>
              </div>
              <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3">
                <div className="text-slate-400 text-[11px]">Court-circuit</div>
                <div className={`text-base font-bold ${pipelineSim.shortCircuited ? 'text-emerald-400' : 'text-slate-400'}`}>
                  {pipelineSim.shortCircuited ? 'OUI' : 'NON'}
                </div>
              </div>
            </div>

            {pipelineSim.streamConsumedError && (
              <div className="bg-rose-500/15 border border-rose-500/50 rounded-xl p-3.5 text-xs text-rose-200 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-mono font-bold text-rose-300">{pipelineSim.streamConsumedError}</div>
                  <p className="text-slate-300 mt-1">
                    Un Stream Java consomme son Spliterator une seule fois. Pour enchaîner deux terminaux, utilisez <code className="font-mono text-amber-300">Supplier&lt;Stream&gt;</code> ou matérialisez la collection.
                  </p>
                </div>
              </div>
            )}

            {/* Step-by-step trace */}
            <div className="space-y-1.5 max-h-[340px] overflow-y-auto pr-1">
              {pipelineSim.trace.map((ev) => {
                const statusStyle =
                  ev.outcome === 'EMITTED'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                    : ev.outcome === 'SHORT_CIRCUITED'
                    ? 'border-sky-500/40 bg-sky-500/10 text-sky-300'
                    : ev.outcome === 'BUFFERED'
                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                    : ev.outcome === 'DROPPED' || ev.outcome === 'UNEXECUTED'
                    ? 'border-rose-500/30 bg-rose-950/20 text-rose-300'
                    : 'border-slate-800 bg-[#090D16] text-slate-300';

                return (
                  <div
                    key={ev.step}
                    className={`rounded-xl border px-3 py-2 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 ${statusStyle}`}
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                        {String(ev.step).padStart(2, '0')}.
                      </span>
                      <span className="font-mono font-semibold text-white shrink-0">{ev.elementLabel}</span>
                      <span className="text-slate-300 leading-snug">{ev.detail}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 font-mono text-[11px]">
                      <span>{ev.outcome}</span>
                      <ArrowRight className="w-3 h-3 text-slate-500" />
                      <span className="text-white font-bold">{ev.valueAfter}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2: INVOKEDYNAMIC & LAMBDAMETAFACTORY                            */}
      {/* =================================================================== */}
      {activeTab === 'lambdas' && (
        <div className={`grid grid-cols-1 lg:grid-cols-12 items-start ${density.gridGap}`}>
          <div className={`lg:col-span-5 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <h2 className="text-sm font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-2">
              <Cpu className="w-4 h-4 text-sky-400" />
              <span>Forme de Lambda / Closure Java</span>
            </h2>

            <div className="space-y-2 text-xs">
              {[
                {
                  id: 'stateless_lambda' as const,
                  title: '1. Lambda sans capture (Stateless)',
                  sub: 'n -> n % 2 == 0 · Singleton 0 octet'
                },
                {
                  id: 'capturing_lambda' as const,
                  title: '2. Lambda avec capture locale',
                  sub: 'int factor = 3; n -> n * factor · Copie Stack'
                },
                {
                  id: 'method_reference' as const,
                  title: '3. Référence de méthode (::)',
                  sub: 'Integer::sum · Direct MethodHandle'
                },
                {
                  id: 'mutating_capture_error' as const,
                  title: '4. Piège : variable locale mutée',
                  sub: 'sum += n · Erreur effectively final'
                },
                {
                  id: 'anonymous_class_legacy' as const,
                  title: '5. Classe anonyme (Avant Java 8)',
                  sub: 'new Predicate<>() · Génère Main$1.class'
                }
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleSelectLambda(item.id)}
                  className={`w-full min-h-[48px] p-3 rounded-xl border text-left transition-colors ${
                    lambdaKind === item.id
                      ? item.id === 'mutating_capture_error'
                        ? 'bg-rose-500/20 border-rose-500/50 text-rose-200'
                        : 'bg-sky-500 text-slate-950 border-sky-400 font-bold'
                      : 'bg-[#090D16] border-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  <div className="text-xs font-semibold">{item.title}</div>
                  <div
                    className={`text-[11px] font-mono mt-0.5 ${
                      lambdaKind === item.id && item.id !== 'mutating_capture_error'
                        ? 'text-slate-900'
                        : 'text-slate-400'
                    }`}
                  >
                    {item.sub}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className={`lg:col-span-7 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-sm font-bold text-white">Inspection Bytecode (javap -c -p)</span>
              <span
                className={`text-xs font-mono font-bold flex items-center gap-1.5 ${
                  lambdaProfile.compilesCleanly ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {lambdaProfile.compilesCleanly ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>COMPILATION OK</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-3.5 h-3.5" />
                    <span>ERREUR JAVAC</span>
                  </>
                )}
              </span>
            </div>

            <pre className="bg-[#090D16] border border-slate-800 rounded-xl p-3.5 font-mono text-xs text-amber-300 overflow-x-auto">
              {lambdaProfile.javaSnippet}
            </pre>

            {lambdaProfile.compileError && (
              <div className="bg-rose-500/15 border border-rose-500/50 rounded-xl p-3 text-xs font-mono text-rose-300 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{lambdaProfile.compileError}</span>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2.5 font-mono text-xs">
              <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3">
                <div className="text-slate-400 text-[11px]">Fichiers .class</div>
                <div className="text-base font-bold text-sky-400 tabular-nums">
                  {lambdaProfile.classFilesGenerated}
                </div>
              </div>
              <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3">
                <div className="text-slate-400 text-[11px]">Alloc. Heap / appel</div>
                <div className="text-base font-bold text-emerald-400 tabular-nums">
                  {lambdaProfile.heapAllocationPerCallBytes} B
                </div>
              </div>
              <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3">
                <div className="text-slate-400 text-[11px]">Singleton Caché</div>
                <div className="text-base font-bold text-amber-400">
                  {lambdaProfile.singletonCached ? 'OUI' : 'NON'}
                </div>
              </div>
            </div>

            <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3.5 font-mono text-xs text-sky-300 space-y-1">
              <div className="text-slate-400 text-[11px] mb-1">Bytecode généré par javac :</div>
              {lambdaProfile.bytecodeDisassembly.map((line, i) => (
                <div key={i} className="leading-relaxed">
                  {line}
                </div>
              ))}
            </div>

            <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3.5 text-xs text-slate-300 leading-relaxed">
              <span className="text-amber-400 font-semibold">Mécanique JVM : </span>
              {lambdaProfile.explanation}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 3: COLLECTORS, FLATMAP & JAVA 24 GATHERERS (JEP 485)            */}
      {/* =================================================================== */}
      {activeTab === 'collectors' && (
        <div className={`grid grid-cols-1 lg:grid-cols-12 items-start ${density.gridGap}`}>
          <div className={`lg:col-span-5 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <h2 className="text-sm font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-2">
              <GitMerge className="w-4 h-4 text-sky-400" />
              <span>Jeu de Commandes & Paramètres</span>
            </h2>

            <div className="space-y-1.5 font-mono text-[11px]">
              {SAMPLE_ORDERS.map((o) => (
                <div
                  key={o.id}
                  className="bg-[#090D16] border border-slate-800 rounded-xl px-3 py-2 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 truncate">
                    <span className="text-sky-400 font-bold">{o.id}</span>
                    <span className="text-slate-500 mx-1.5">·</span>
                    <span className="text-white">{o.customer}</span>
                    <span className="text-slate-500 mx-1.5">·</span>
                    <span className="text-emerald-400">{o.tier}</span>
                  </div>
                  <div className="shrink-0 text-amber-400 font-bold tabular-nums">{o.amount}€</div>
                </div>
              ))}
            </div>

            <div className="space-y-3 text-xs pt-2 border-t border-slate-800">
              <div>
                <div className="flex justify-between text-slate-300 mb-1">
                  <span>Taille fenêtre Gatherers (JEP 485) :</span>
                  <span className="font-mono text-sky-400 font-bold tabular-nums">{windowSize}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={4}
                  step={1}
                  value={windowSize}
                  onChange={(e) => setWindowSize(Number(e.target.value))}
                  className="w-full accent-sky-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-slate-300 mb-1">
                  <span>Seuil partitioningBy(amount &ge; X) :</span>
                  <span className="font-mono text-amber-400 font-bold tabular-nums">{thresholdAmount}€</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={300}
                  step={10}
                  value={thresholdAmount}
                  onChange={(e) => setThresholdAmount(Number(e.target.value))}
                  className="w-full accent-amber-500"
                />
              </div>

              <button
                onClick={handleToggleToMapMerge}
                className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-xs font-mono flex items-center justify-between transition-colors ${
                  useToMapMerge
                    ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                    : 'bg-rose-500/15 border-rose-500/50 text-rose-300'
                }`}
              >
                <span>toMap(..., Integer::sum) MergeFn</span>
                <span className="font-bold">{useToMapMerge ? 'ACTIVE' : 'ABSENTE (Piège)'}</span>
              </button>
            </div>
          </div>

          <div className={`lg:col-span-7 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <div className="border-b border-slate-800 pb-2">
              <span className="text-sm font-bold text-white">Résultats Collectors, flatMap & Java 24 Gatherers</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3.5 space-y-1.5">
                <div className="font-mono font-semibold text-sky-400">Collectors.groupingBy(Order::tier)</div>
                {Object.entries(collectorsRes.groupedByTier).map(([tier, items]) => (
                  <div key={tier} className="font-mono text-[11px] text-slate-300">
                    <span className="text-amber-400 font-bold">{tier}</span> &rarr; [{items.join(', ')}]
                  </div>
                ))}
              </div>

              <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3.5 space-y-1.5">
                <div className="font-mono font-semibold text-emerald-400">
                  partitioningBy(o &rarr; o.amount &ge; {thresholdAmount})
                </div>
                <div className="font-mono text-[11px] text-slate-300">
                  <span className="text-emerald-400 font-bold">true</span> &rarr; [{collectorsRes.partitionedHighValue.high.join(', ')}]
                </div>
                <div className="font-mono text-[11px] text-slate-300">
                  <span className="text-slate-400 font-bold">false</span> &rarr; [{collectorsRes.partitionedHighValue.regular.join(', ')}]
                </div>
              </div>
            </div>

            <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3.5 space-y-1.5 text-xs">
              <div className="font-mono font-semibold text-amber-400">
                flatMap(o &rarr; o.tags().stream()).distinct() vs map()
              </div>
              <div className="font-mono text-[11px] text-slate-200">
                Aplati (Stream&lt;String&gt;) : [{collectorsRes.flatMappedTags.join(', ')}]
              </div>
              <p className="text-[11px] text-slate-400">
                Règle : <code className="font-mono text-sky-300">map()</code> produit 1&rarr;1 (<code className="font-mono">Stream&lt;List&lt;String&gt;&gt;</code>), tandis que <code className="font-mono text-sky-300">flatMap()</code> fusionne N sous-flux (1&rarr;N) en un seul flux plat. Java 16 ajoute <code className="font-mono text-emerald-300">mapMulti()</code> pour éviter d'allouer un sous-Stream par élément.
              </p>
            </div>

            {/* Collectors.toMap conflict trap */}
            {collectorsRes.toMapError ? (
              <div className="bg-rose-500/15 border border-rose-500/50 rounded-xl p-3.5 text-xs text-rose-200 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-mono font-bold text-rose-300">{collectorsRes.toMapError}</div>
                  <p className="text-[11px] text-slate-300 mt-1">
                    Alice apparaît 2 fois (CMD-1 et CMD-3). Ajoutez le 3e argument <code className="font-mono text-emerald-300">Integer::sum</code> pour fusionner les doublons.
                  </p>
                </div>
              </div>
            ) : (
              <div className="bg-[#090D16] border border-emerald-500/30 rounded-xl p-3.5 text-xs space-y-1">
                <div className="font-mono font-semibold text-emerald-400">
                  Collectors.toMap(Order::customer, Order::amount, Integer::sum)
                </div>
                <div className="font-mono text-[11px] text-slate-200">
                  {Object.entries(collectorsRes.toMapSafeResult)
                    .map(([k, v]) => `${k}=${v}€`)
                    .join(' · ')}
                </div>
              </div>
            )}

            {/* Java 24 Gatherers (JEP 485) */}
            <div className="bg-[#090D16] border border-sky-500/30 rounded-xl p-3.5 space-y-2 text-xs">
              <div className="font-mono font-bold text-sky-400">
                Java 24 Stream.gather(Gatherers.*) — JEP 485
              </div>
              <div className="space-y-1.5 font-mono text-[11px]">
                <div className="text-slate-200">
                  <span className="text-amber-400">windowFixed({windowSize}):</span>{' '}
                  {collectorsRes.windowFixedChunks.map((c) => `[${c.join(', ')}]`).join(' ')}
                </div>
                <div className="text-slate-200">
                  <span className="text-emerald-400">windowSliding({windowSize}):</span>{' '}
                  {collectorsRes.windowSlidingChunks.map((c) => `[${c.join(', ')}]`).join(' ')}
                </div>
                <div className="text-slate-200">
                  <span className="text-sky-300">scan(0, Integer::sum):</span>{' '}
                  [{collectorsRes.runningScanTotals.map((v) => `${v}€`).join(' → ')}]
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 4: PARALLEL STREAM, SPLITERATOR & FORKJOINPOOL                  */}
      {/* =================================================================== */}
      {activeTab === 'parallel' && (
        <div className={`grid grid-cols-1 lg:grid-cols-12 items-start ${density.gridGap}`}>
          <div className={`lg:col-span-5 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <h2 className="text-sm font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-2">
              <Split className="w-4 h-4 text-sky-400" />
              <span>Configuration Spliterator & ForkJoinPool</span>
            </h2>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1.5 font-medium">Structure Source (Spliterator) :</label>
                <div className="space-y-1.5">
                  {[
                    { id: 'array_list' as const, label: 'ArrayList / IntStream.range (Split O(1))' },
                    { id: 'linked_list' as const, label: 'LinkedList (Split O(N) coûteux)' },
                    { id: 'stream_iterate' as const, label: 'Stream.iterate(0, n -> n + 1) (Séquentiel)' }
                  ].map((s) => (
                    <button
                      key={s.id}
                      onClick={() => setSourceType(s.id)}
                      className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-left font-mono font-semibold transition-colors ${
                        sourceType === s.id
                          ? 'bg-sky-500 text-slate-950 border-sky-400 font-bold'
                          : 'bg-[#090D16] border-slate-800 text-slate-300 hover:text-white'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between text-slate-300 mb-1">
                  <span>Volume d'éléments (N) :</span>
                  <span className="font-mono text-amber-400 font-bold tabular-nums">
                    {elementCount.toLocaleString()}
                  </span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={20000}
                  step={100}
                  value={elementCount}
                  onChange={(e) => setElementCount(Number(e.target.value))}
                  className="w-full accent-sky-500"
                />
              </div>

              <div className="space-y-2 pt-1">
                <button
                  onClick={handleToggleBlockingIo}
                  className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-left font-mono flex items-center justify-between transition-colors ${
                    isBlockingIo
                      ? 'bg-rose-500/15 border-rose-500/50 text-rose-300'
                      : 'bg-[#090D16] border-slate-800 text-slate-300'
                  }`}
                >
                  <span>Simuler appel HTTP / SQL bloquant</span>
                  <span className="font-bold">{isBlockingIo ? 'ACTIF' : 'CPU PUR'}</span>
                </button>

                <button
                  onClick={handleToggleUnsafeList}
                  className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-left font-mono flex items-center justify-between transition-colors ${
                    useUnsafeList
                      ? 'bg-rose-500/15 border-rose-500/50 text-rose-300'
                      : 'bg-[#090D16] border-slate-800 text-slate-300'
                  }`}
                >
                  <span>Mutate ArrayList externe via forEach</span>
                  <span className="font-bold">{useUnsafeList ? 'NON SAFE' : 'COLLECT() SAFE'}</span>
                </button>
              </div>
            </div>
          </div>

          <div className={`lg:col-span-7 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-sm font-bold text-white">Benchmark Séquentiel vs parallelStream() (8 cœurs)</span>
              <span className="text-xs font-mono text-sky-400 tabular-nums">
                Ratio : {parallelSim.speedupRatio}x
              </span>
            </div>

            {/* Comparative latency bars */}
            <div className="bg-[#090D16] border border-slate-800 rounded-xl p-4 space-y-3 text-xs font-mono">
              <div className="space-y-1">
                <div className="flex justify-between text-slate-300">
                  <span>stream() séquentiel (1 thread)</span>
                  <span className="tabular-nums text-white font-bold">{parallelSim.sequentialMs} ms</span>
                </div>
                <div className="h-3 bg-slate-900 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-slate-400 rounded-full"
                    style={{ width: `${Math.max(4, Math.round((parallelSim.sequentialMs / maxBarMs) * 100))}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-slate-300">
                  <span>parallelStream() (ForkJoinPool.commonPool)</span>
                  <span
                    className={`tabular-nums font-bold ${
                      parallelSim.speedupRatio >= 1.5 && !parallelSim.commonPoolStarved
                        ? 'text-emerald-400'
                        : 'text-amber-400'
                    }`}
                  >
                    {parallelSim.parallelMs} ms
                  </span>
                </div>
                <div className="h-3 bg-slate-900 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      parallelSim.commonPoolStarved
                        ? 'bg-rose-500'
                        : parallelSim.speedupRatio >= 1.5
                        ? 'bg-emerald-500'
                        : 'bg-amber-500'
                    }`}
                    style={{ width: `${Math.max(4, Math.round((parallelSim.parallelMs / maxBarMs) * 100))}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs font-mono">
              <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3">
                <div className="text-slate-400 text-[11px]">Qualité trySplit()</div>
                <div className="text-sm font-bold text-sky-400 mt-0.5">{parallelSim.splitCostQuality}</div>
              </div>
              <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3">
                <div className="text-slate-400 text-[11px]">Flags Spliterator</div>
                <div className="text-xs font-bold text-amber-300 mt-0.5">
                  {parallelSim.spliteratorFlags.join(' · ')}
                </div>
              </div>
              <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3">
                <div className="text-slate-400 text-[11px]">Éléments corrompus</div>
                <div
                  className={`text-sm font-bold mt-0.5 tabular-nums ${
                    parallelSim.raceConditionLostElements > 0 ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  {parallelSim.raceConditionLostElements}
                </div>
              </div>
            </div>

            <div
              className={`rounded-xl border p-3.5 text-xs leading-relaxed flex items-start gap-2.5 ${
                parallelSim.commonPoolStarved || parallelSim.raceConditionLostElements > 0
                  ? 'bg-rose-500/15 border-rose-500/50 text-rose-200'
                  : 'bg-[#090D16] border-slate-800 text-slate-300'
              }`}
            >
              {parallelSim.commonPoolStarved || parallelSim.raceConditionLostElements > 0 ? (
                <Ban className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              ) : (
                <Zap className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              )}
              <div>
                <span className="font-semibold text-white">Diagnostic JVM : </span>
                {parallelSim.verdict}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
