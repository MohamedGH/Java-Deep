/**
 * Pure functional Spring Framework & Boot JVM simulation engine:
 * - IoC Bean Graph Topological Resolver & Circular Dependency Detector
 * - Bean Scope JVM Memory & Lifecycle Calculator (singleton vs prototype vs request)
 * - AOP Proxy Call-Chain Evaluator (CGLIB / JDK Dynamic Proxy vs Self-Invocation trap)
 */

export interface BeanDefinition {
  name: string;
  stereotype: '@RestController' | '@Service' | '@Repository' | '@Bean';
  dependsOn: string[];
  proxied?: boolean;
}

export interface IocResolutionResult {
  success: boolean;
  creationOrder: string[];
  cyclePath: string[] | null;
  error: string | null;
}

/**
 * Pure DFS topological sort resolving Spring IoC Constructor Injection order.
 * Detects cycles immediately (BeanCurrentlyInCreationException).
 */
export const resolveSpringIocGraph = (
  beans: ReadonlyArray<BeanDefinition>
): IocResolutionResult => {
  const beanMap = new Map<string, BeanDefinition>(beans.map((b) => [b.name, b]));
  const visited = new Set<string>();
  const visiting = new Set<string>();
  const creationOrder: string[] = [];

  const dfs = (beanName: string, stack: string[]): string[] | null => {
    if (visiting.has(beanName)) {
      const idx = stack.indexOf(beanName);
      return [...stack.slice(idx), beanName];
    }
    if (visited.has(beanName)) return null;

    visiting.add(beanName);
    const def = beanMap.get(beanName);
    if (def) {
      for (const dep of def.dependsOn) {
        const cycle = dfs(dep, [...stack, beanName]);
        if (cycle) {
          return cycle;
        }
      }
    }
    visiting.delete(beanName);
    visited.add(beanName);
    creationOrder.push(beanName);
    return null;
  };

  for (const bean of beans) {
    if (!visited.has(bean.name)) {
      const detectedCycle = dfs(bean.name, []);
      if (detectedCycle) {
        return {
          success: false,
          creationOrder: [],
          cyclePath: detectedCycle,
          error: `BeanCurrentlyInCreationException: Requested bean is currently in creation: Is there an unresolvable circular reference? (${detectedCycle.join(' -> ')})`
        };
      }
    }
  }

  return {
    success: true,
    creationOrder,
    cyclePath: null,
    error: null
  };
};

export type SpringScope = 'singleton' | 'prototype' | 'request';

export interface ScopeMemoryProfile {
  scope: SpringScope;
  instancesAllocated: number;
  heapBytesPerInstance: number;
  totalHeapBytes: number;
  preDestroyCalled: boolean;
  threadSafeRisk: string;
}

/**
 * Pure function calculating JVM Heap usage and lifecycle semantics for Spring Bean Scopes.
 */
export const calculateBeanScopeMemory = (
  scope: SpringScope,
  requestCount: number,
  beanSizeBytes: number = 48
): ScopeMemoryProfile => {
  const safeRequests = Math.max(1, requestCount);
  if (scope === 'singleton') {
    return {
      scope,
      instancesAllocated: 1,
      heapBytesPerInstance: beanSizeBytes,
      totalHeapBytes: beanSizeBytes,
      preDestroyCalled: true,
      threadSafeRisk: 'CRITICAL if stateful: shared across all concurrent Tomcat/Jetty threads!'
    };
  }
  if (scope === 'prototype') {
    return {
      scope,
      instancesAllocated: safeRequests,
      heapBytesPerInstance: beanSizeBytes,
      totalHeapBytes: safeRequests * beanSizeBytes,
      preDestroyCalled: false,
      threadSafeRisk: 'Safe (isolated instance), but GC pressure rises and @PreDestroy is NOT invoked!'
    };
  }
  return {
    scope: 'request',
    instancesAllocated: safeRequests,
    heapBytesPerInstance: beanSizeBytes,
    totalHeapBytes: safeRequests * beanSizeBytes,
    preDestroyCalled: true,
    threadSafeRisk: 'Safe per HTTP request (scoped proxy injects current RequestAttributes).'
  };
};

export interface AopCallStep {
  step: string;
  actor: 'Caller' | 'CGLIB Proxy (OrderService$$SpringCGLIB$$0)' | 'TransactionInterceptor' | 'Target POJO (OrderService)';
  active: boolean;
}

export interface AopSimulationResult {
  proxyIntercepted: boolean;
  transactionOpened: boolean;
  rollbackOnError: boolean;
  steps: AopCallStep[];
  summary: string;
}

/**
 * Pure function simulating Spring AOP Proxy interception vs Self-Invocation trap.
 */
export const simulateSpringAopCall = (
  callType: 'external_proxy' | 'self_invocation',
  simulateSqlError: boolean
): AopSimulationResult => {
  if (callType === 'external_proxy') {
    return {
      proxyIntercepted: true,
      transactionOpened: true,
      rollbackOnError: simulateSqlError,
      steps: [
        { step: '1. OrderController invokes orderService.placeOrder()', actor: 'Caller', active: true },
        { step: '2. Call enters generated subclass OrderService$$SpringCGLIB$$0', actor: 'CGLIB Proxy (OrderService$$SpringCGLIB$$0)', active: true },
        { step: '3. PlatformTransactionManager.getTransaction() -> BEGIN SQL TX', actor: 'TransactionInterceptor', active: true },
        { step: '4. super.placeOrder() executes real POJO business logic', actor: 'Target POJO (OrderService)', active: true },
        {
          step: simulateSqlError
            ? '5. RuntimeException thrown -> TransactionInterceptor calls ROLLBACK!'
            : '5. Method returns cleanly -> TransactionInterceptor calls COMMIT!',
          actor: 'TransactionInterceptor',
          active: true
        }
      ],
      summary: simulateSqlError
        ? 'Proxy caught RuntimeException and rolled back DB transaction cleanly.'
        : 'Proxy intercepted call, managed SQL transaction, and committed.'
    };
  }

  return {
    proxyIntercepted: false,
    transactionOpened: false,
    rollbackOnError: false,
    steps: [
      { step: '1. OrderService.outerMethod() executes inside real target POJO', actor: 'Target POJO (OrderService)', active: true },
      { step: '2. Calls this.saveAuditLog() directly using JVM invokevirtual/invokespecial on "this"', actor: 'Target POJO (OrderService)', active: true },
      { step: '3. BYPASSED: CGLIB Proxy & TransactionInterceptor are NEVER invoked!', actor: 'CGLIB Proxy (OrderService$$SpringCGLIB$$0)', active: false },
      {
        step: simulateSqlError
          ? '4. RuntimeException thrown -> NO TRANSACTION OPENED -> Partial DB writes NOT rolled back!'
          : '4. Executed without @Transactional / @Async / @Cacheable aspect!',
        actor: 'TransactionInterceptor',
        active: false
      }
    ],
    summary: 'SELF-INVOCATION TRAP: "this.method()" bypasses the Spring Proxy completely! @Transactional ignored.'
  };
};

// ==========================================
// SPRING BOOT SPECIALIZED INTERNALS ENGINES
// ==========================================

export interface AutoConfigDefinition {
  name: string;
  starter: string;
  conditionalOnClasses?: string[];
  conditionalOnMissingBeans?: string[];
  conditionalOnProperty?: {
    name: string;
    havingValue?: string;
    matchIfMissing?: boolean;
  };
  producedBeans: string[];
}

export interface AutoConfigEvaluationItem {
  name: string;
  starter: string;
  matched: boolean;
  producedBeans: string[];
  reasons: string[];
}

export interface AutoConfigReport {
  matched: AutoConfigEvaluationItem[];
  negative: AutoConfigEvaluationItem[];
  totalEvaluated: number;
}

export const CANONICAL_AUTO_CONFIGS: ReadonlyArray<AutoConfigDefinition> = [
  {
    name: 'DataSourceAutoConfiguration',
    starter: 'spring-boot-starter-jdbc',
    conditionalOnClasses: ['javax.sql.DataSource', 'com.zaxxer.hikari.HikariDataSource'],
    conditionalOnMissingBeans: ['javax.sql.DataSource'],
    conditionalOnProperty: { name: 'spring.datasource.url', matchIfMissing: false },
    producedBeans: ['dataSource (HikariDataSource)', 'jdbcTemplate']
  },
  {
    name: 'RedisAutoConfiguration',
    starter: 'spring-boot-starter-data-redis',
    conditionalOnClasses: ['org.springframework.data.redis.connection.RedisConnectionFactory'],
    conditionalOnMissingBeans: ['org.springframework.data.redis.connection.RedisConnectionFactory'],
    conditionalOnProperty: { name: 'spring.data.redis.host', matchIfMissing: true },
    producedBeans: ['redisConnectionFactory (Lettuce)', 'stringRedisTemplate']
  },
  {
    name: 'SecurityAutoConfiguration',
    starter: 'spring-boot-starter-security',
    conditionalOnClasses: ['org.springframework.security.web.SecurityFilterChain'],
    conditionalOnMissingBeans: ['org.springframework.security.web.SecurityFilterChain'],
    producedBeans: ['defaultSecurityFilterChain', 'userDetailsService (in-memory default)']
  },
  {
    name: 'WebMvcAutoConfiguration',
    starter: 'spring-boot-starter-web',
    conditionalOnClasses: ['jakarta.servlet.Servlet', 'org.springframework.web.servlet.DispatcherServlet'],
    conditionalOnMissingBeans: ['org.springframework.web.servlet.DispatcherServlet'],
    producedBeans: ['dispatcherServlet', 'requestMappingHandlerMapping', 'embeddedTomcat']
  },
  {
    name: 'ActuatorAutoConfiguration',
    starter: 'spring-boot-starter-actuator',
    conditionalOnClasses: ['org.springframework.boot.actuate.health.HealthEndpoint'],
    conditionalOnProperty: { name: 'management.endpoints.enabled', matchIfMissing: true },
    producedBeans: ['healthEndpoint', 'metricsEndpoint', 'envEndpoint']
  }
];

/**
 * Pure evaluation of Spring Boot @AutoConfiguration Conditionals.
 * Mimics Spring Boot's internal ConditionEvaluationReport (--debug / actuator/conditions).
 */
export const evaluateSpringBootAutoConfig = (
  configs: ReadonlyArray<AutoConfigDefinition>,
  environment: {
    classpathClasses: ReadonlyArray<string>;
    userDefinedBeans: ReadonlyArray<string>;
    properties: Record<string, string>;
  }
): AutoConfigReport => {
  const matched: AutoConfigEvaluationItem[] = [];
  const negative: AutoConfigEvaluationItem[] = [];

  for (const cfg of configs) {
    const reasons: string[] = [];
    let isMatched = true;

    // 1. Check @ConditionalOnClass
    if (cfg.conditionalOnClasses) {
      for (const requiredClass of cfg.conditionalOnClasses) {
        if (!environment.classpathClasses.includes(requiredClass)) {
          isMatched = false;
          reasons.push(`@ConditionalOnClass: Classe requise '${requiredClass}' absente du ClassPath.`);
        }
      }
    }

    // 2. Check @ConditionalOnMissingBean
    if (cfg.conditionalOnMissingBeans) {
      for (const bean of cfg.conditionalOnMissingBeans) {
        if (environment.userDefinedBeans.includes(bean)) {
          isMatched = false;
          reasons.push(`@ConditionalOnMissingBean: Le développeur a défini son propre Bean '${bean}', configuration automatique ignorée.`);
        }
      }
    }

    // 3. Check @ConditionalOnProperty
    if (cfg.conditionalOnProperty) {
      const propName = cfg.conditionalOnProperty.name;
      const propVal = environment.properties[propName];
      const matchIfMissing = cfg.conditionalOnProperty.matchIfMissing ?? false;
      if (propVal === undefined) {
        if (!matchIfMissing) {
          isMatched = false;
          reasons.push(`@ConditionalOnProperty: Propriété '${propName}' non renseignée et matchIfMissing=false.`);
        }
      } else if (
        cfg.conditionalOnProperty.havingValue !== undefined &&
        propVal !== cfg.conditionalOnProperty.havingValue
      ) {
        isMatched = false;
        reasons.push(
          `@ConditionalOnProperty: Propriété '${propName}' vaut '${propVal}', attendu '${cfg.conditionalOnProperty.havingValue}'.`
        );
      }
    }

    if (isMatched) {
      matched.push({
        name: cfg.name,
        starter: cfg.starter,
        matched: true,
        producedBeans: cfg.producedBeans,
        reasons: ['Toutes les conditions @Conditional (classe, bean, propriété) sont VALIDÉES.']
      });
    } else {
      negative.push({
        name: cfg.name,
        starter: cfg.starter,
        matched: false,
        producedBeans: [],
        reasons
      });
    }
  }

  return {
    matched,
    negative,
    totalEvaluated: configs.length
  };
};

export interface FatJarFileEntry {
  path: string;
  layer: 'dependencies' | 'spring-boot-loader' | 'snapshot-dependencies' | 'application';
  sizeKb: number;
  description: string;
}

export interface FatJarInspection {
  mainClass: string;
  startClass: string;
  loaderClass: string;
  entries: FatJarFileEntry[];
  totalSizeMb: number;
  dockerOptimizationInsight: string;
}

/**
 * Pure inspection helper for Spring Boot Fat JAR & JarLauncher architecture.
 */
export const inspectFatJarLayout = (): FatJarInspection => {
  return {
    mainClass: 'org.springframework.boot.loader.launch.JarLauncher',
    startClass: 'com.example.demo.DemoApplication',
    loaderClass: 'org.springframework.boot.loader.launch.LaunchedURLClassLoader',
    entries: [
      { path: 'META-INF/MANIFEST.MF', layer: 'application', sizeKb: 1, description: 'Directs JVM to JarLauncher + Start-Class' },
      { path: 'org/springframework/boot/loader/launch/JarLauncher.class', layer: 'spring-boot-loader', sizeKb: 28, description: 'Bootstrap class executed by java -jar' },
      { path: 'BOOT-INF/classes/com/example/demo/DemoApplication.class', layer: 'application', sizeKb: 3, description: 'User compiled bytecode (@SpringBootApplication)' },
      { path: 'BOOT-INF/classes/application.properties', layer: 'application', sizeKb: 2, description: 'Configuration profiles & YAML/properties' },
      { path: 'BOOT-INF/lib/spring-boot-3.3.0.jar', layer: 'dependencies', sizeKb: 1450, description: 'Spring Boot Core framework runtime' },
      { path: 'BOOT-INF/lib/tomcat-embed-core-10.1.24.jar', layer: 'dependencies', sizeKb: 3400, description: 'Embedded Tomcat servlet container' },
      { path: 'BOOT-INF/lib/HikariCP-5.1.0.jar', layer: 'dependencies', sizeKb: 160, description: 'High-performance JDBC connection pool' },
      { path: 'BOOT-INF/classpath.idx', layer: 'application', sizeKb: 1, description: 'Deterministic ClassLoader indexing order' },
      { path: 'BOOT-INF/layers.idx', layer: 'application', sizeKb: 1, description: 'Docker OCI image cache layering metadata' }
    ],
    totalSizeMb: 18.5,
    dockerOptimizationInsight:
      'Avec layers.idx, Docker met en cache les 17 Mo de dépendances inchangées et ne reconstruit que les 30 Ko de couche application !'
  };
};

export interface ActuatorHealthComponent {
  name: string;
  status: 'UP' | 'DOWN';
  details: Record<string, string>;
}

export interface ActuatorHealthReport {
  overallStatus: 'UP' | 'DOWN';
  httpStatusCode: 200 | 503;
  components: ActuatorHealthComponent[];
  livenessProbe: 'UP' | 'DOWN';
  readinessProbe: 'UP' | 'DOWN';
}

/**
 * Pure simulator for Spring Boot Actuator health endpoints and K8s readiness/liveness probes.
 */
export const simulateActuatorHealth = (
  dbUp: boolean,
  diskUp: boolean,
  redisUp: boolean
): ActuatorHealthReport => {
  const components: ActuatorHealthComponent[] = [
    {
      name: 'db',
      status: dbUp ? 'UP' : 'DOWN',
      details: { database: 'PostgreSQL 16', validationQuery: 'SELECT 1' }
    },
    {
      name: 'diskSpace',
      status: diskUp ? 'UP' : 'DOWN',
      details: { free: diskUp ? '128 GB' : '12 MB', threshold: '500 MB' }
    },
    {
      name: 'redis',
      status: redisUp ? 'UP' : 'DOWN',
      details: { cluster: 'standalone', latency: redisUp ? '1.2ms' : 'timeout 5000ms' }
    }
  ];

  const hasFailure = !dbUp || !diskUp || !redisUp;
  return {
    overallStatus: hasFailure ? 'DOWN' : 'UP',
    httpStatusCode: hasFailure ? 503 : 200,
    components,
    livenessProbe: diskUp ? 'UP' : 'DOWN',
    readinessProbe: dbUp && redisUp ? 'UP' : 'DOWN'
  };
};

export type ConcurrencyEngineMode = 'tomcat_platform' | 'virtual_threads' | 'webflux_netty';

export interface ConcurrencyMetrics {
  mode: ConcurrencyEngineMode;
  concurrentRequests: number;
  osThreadsUsed: number;
  virtualThreadsAllocated: number;
  memoryStackMb: number;
  throughputRps: number;
  avgLatencyMs: number;
  rejectedRequests: number;
  bottleneck: string;
}

/**
 * Pure simulation of Spring Boot Web Server Concurrency:
 * Classic Tomcat ThreadPool (200 OS threads) vs Java 21 Virtual Threads vs WebFlux EventLoop.
 */
export const simulateSpringBootConcurrency = (
  mode: ConcurrencyEngineMode,
  concurrentRequests: number,
  ioDelayMs: number = 50
): ConcurrencyMetrics => {
  const reqs = Math.max(10, concurrentRequests);
  const delay = Math.max(5, ioDelayMs);

  if (mode === 'tomcat_platform') {
    const maxTomcatThreads = 200;
    const maxQueue = 100;
    const activeThreads = Math.min(reqs, maxTomcatThreads);
    const rejected = Math.max(0, reqs - (maxTomcatThreads + maxQueue));
    const stackMb = activeThreads * 1.0; // ~1MB per OS stack
    const throughput = Math.round((activeThreads / (delay / 1000)) * 10) / 10;
    const latency = delay + (reqs > maxTomcatThreads ? (reqs - maxTomcatThreads) * 4 : 0);

    return {
      mode,
      concurrentRequests: reqs,
      osThreadsUsed: activeThreads,
      virtualThreadsAllocated: 0,
      memoryStackMb: Math.round(stackMb * 10) / 10,
      throughputRps: throughput,
      avgLatencyMs: Math.round(latency),
      rejectedRequests: rejected,
      bottleneck:
        rejected > 0
          ? 'Pool Tomcat saturé (200 threads + 100 queue dépassés) : requêtes HTTP rejetées (503/Timeout) !'
          : 'Threads OS bloqués en attente I/O (1 Mo de RAM consommée par thread).'
    };
  }

  if (mode === 'virtual_threads') {
    const carrierThreads = 16;
    const vThreads = reqs;
    const stackMb = vThreads * 0.002 + carrierThreads * 1.0;
    const throughput = Math.round((reqs / (delay / 1000)) * 10) / 10;

    return {
      mode,
      concurrentRequests: reqs,
      osThreadsUsed: carrierThreads,
      virtualThreadsAllocated: vThreads,
      memoryStackMb: Math.round(stackMb * 10) / 10,
      throughputRps: throughput,
      avgLatencyMs: delay + 1,
      rejectedRequests: 0,
      bottleneck: 'Aucun blocage de thread ! 16 threads porteurs détachent les Virtual Threads pendant les I/O.'
    };
  }

  // WebFlux
  const eventLoopThreads = 8;
  const throughput = Math.round((reqs / (delay / 1000)) * 10) / 10;
  return {
    mode: 'webflux_netty',
    concurrentRequests: reqs,
    osThreadsUsed: eventLoopThreads,
    virtualThreadsAllocated: 0,
    memoryStackMb: 8 * 1.0,
    throughputRps: throughput,
    avgLatencyMs: delay + 2,
    rejectedRequests: 0,
    bottleneck: 'EventLoop 100% réactif. Tout appel JDBC bloquant est strictement interdit sur l’EventLoop.'
  };
};

