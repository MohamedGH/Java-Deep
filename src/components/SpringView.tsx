import React, { useState } from 'react';
import { useJavaStore } from '../store/useJavaStore';
import { getCompactMetrics } from '../utils/compactEngine';
import {
  BeanDefinition,
  resolveSpringIocGraph,
  SpringScope,
  calculateBeanScopeMemory,
  simulateSpringAopCall,
  CANONICAL_AUTO_CONFIGS,
  evaluateSpringBootAutoConfig,
  inspectFatJarLayout,
  simulateActuatorHealth,
  simulateSpringBootConcurrency,
  ConcurrencyEngineMode
} from '../utils/springEngine';
import {
  Leaf,
  GitBranch,
  Layers,
  Cpu,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Terminal,
  Zap,
  RotateCcw,
  Sliders,
  Box,
  Database,
  Server,
  Activity,
  HardDrive,
  FileCode,
  Package
} from 'lucide-react';

type SpringTab =
  | 'autoconfig'
  | 'fatjar'
  | 'actuator'
  | 'threads'
  | 'ioc'
  | 'aop'
  | 'scopes'
  | 'aot';

const BASE_BEAN_GRAPH: BeanDefinition[] = [
  { name: 'OrderController', stereotype: '@RestController', dependsOn: ['OrderService'] },
  { name: 'OrderService', stereotype: '@Service', dependsOn: ['PaymentService', 'OrderRepository'], proxied: true },
  { name: 'PaymentService', stereotype: '@Service', dependsOn: ['StripeClient'] },
  { name: 'OrderRepository', stereotype: '@Repository', dependsOn: ['DataSource'] },
  { name: 'StripeClient', stereotype: '@Bean', dependsOn: [] },
  { name: 'DataSource', stereotype: '@Bean', dependsOn: [] }
];

export const SpringView: React.FC = () => {
  const { language, addError, isCompactMode } = useJavaStore();
  const density = getCompactMetrics(isCompactMode);
  const [activeTab, setActiveTab] = useState<SpringTab>('autoconfig');

  // --- Tab 1: Auto-Configuration Simulator State ---
  const [hasDataSourceClass, setHasDataSourceClass] = useState<boolean>(true);
  const [hasRedisClass, setHasRedisClass] = useState<boolean>(true);
  const [userDefinedDataSource, setUserDefinedDataSource] = useState<boolean>(false);
  const [datasourceUrlConfigured, setDatasourceUrlConfigured] = useState<boolean>(true);
  const [actuatorEnabled, setActuatorEnabled] = useState<boolean>(true);

  // --- Tab 2: Fat JAR State ---
  const [selectedJarLayer, setSelectedJarLayer] = useState<'all' | 'application' | 'dependencies'>('all');
  const fatJarInfo = inspectFatJarLayout();

  // --- Tab 3: Actuator Health State ---
  const [dbHealth, setDbHealth] = useState<boolean>(true);
  const [diskHealth, setDiskHealth] = useState<boolean>(true);
  const [redisHealth, setRedisHealth] = useState<boolean>(true);
  const healthReport = simulateActuatorHealth(dbHealth, diskHealth, redisHealth);

  // --- Tab 4: Concurrency Load Simulator State ---
  const [concurrencyMode, setConcurrencyMode] = useState<ConcurrencyEngineMode>('virtual_threads');
  const [concurrentUsers, setConcurrentUsers] = useState<number>(500);
  const [ioLatencyMs, setIoLatencyMs] = useState<number>(50);
  const concurrencyReport = simulateSpringBootConcurrency(concurrencyMode, concurrentUsers, ioLatencyMs);

  // --- Tab 5: IoC Graph State ---
  const [injectCycle, setInjectCycle] = useState<boolean>(false);

  // --- Tab 6: AOP Proxy Simulator State ---
  const [aopCallType, setAopCallType] = useState<'external_proxy' | 'self_invocation'>('external_proxy');
  const [simulateSqlError, setSimulateSqlError] = useState<boolean>(false);

  // --- Tab 7: Bean Scope Memory State ---
  const [selectedScope, setSelectedScope] = useState<SpringScope>('singleton');
  const [httpRequestsCount, setHttpRequestsCount] = useState<number>(1000);

  // Dynamic evaluations
  const activeClasspath = [
    ...(hasDataSourceClass ? ['javax.sql.DataSource', 'com.zaxxer.hikari.HikariDataSource'] : []),
    ...(hasRedisClass ? ['org.springframework.data.redis.connection.RedisConnectionFactory'] : []),
    'org.springframework.security.web.SecurityFilterChain',
    'jakarta.servlet.Servlet',
    'org.springframework.web.servlet.DispatcherServlet',
    'org.springframework.boot.actuate.health.HealthEndpoint'
  ];

  const activeUserBeans = [
    ...(userDefinedDataSource ? ['javax.sql.DataSource'] : [])
  ];

  const activeProperties: Record<string, string> = {
    ...(datasourceUrlConfigured ? { 'spring.datasource.url': 'jdbc:postgresql://localhost:5432/app' } : {}),
    'management.endpoints.enabled': actuatorEnabled ? 'true' : 'false'
  };

  const autoConfigReport = evaluateSpringBootAutoConfig(CANONICAL_AUTO_CONFIGS, {
    classpathClasses: activeClasspath,
    userDefinedBeans: activeUserBeans,
    properties: activeProperties
  });

  const activeGraph: BeanDefinition[] = injectCycle
    ? [
        ...BASE_BEAN_GRAPH.slice(0, 2),
        { name: 'PaymentService', stereotype: '@Service', dependsOn: ['OrderService'] },
        ...BASE_BEAN_GRAPH.slice(3)
      ]
    : BASE_BEAN_GRAPH;

  const iocResult = resolveSpringIocGraph(activeGraph);
  const aopResult = simulateSpringAopCall(aopCallType, simulateSqlError);
  const scopeMemory = calculateBeanScopeMemory(selectedScope, httpRequestsCount, 48);

  const handleToggleCycle = () => {
    const next = !injectCycle;
    setInjectCycle(next);
    if (next) {
      addError(
        language === 'fr'
          ? '[Spring Boot Startup Failed] BeanCurrentlyInCreationException: Dépendance circulaire détectée entre OrderService <-> PaymentService !'
          : '[Spring Boot Startup Failed] BeanCurrentlyInCreationException: Circular reference detected between OrderService <-> PaymentService!'
      );
    }
  };

  const handleSelectAopCall = (type: 'external_proxy' | 'self_invocation') => {
    setAopCallType(type);
    if (type === 'self_invocation') {
      addError(
        language === 'fr'
          ? 'Piège Self-Invocation : this.method() court-circuite le proxy CGLIB ! @Transactional ignoré !'
          : 'Self-Invocation Trap: this.method() bypasses CGLIB proxy! @Transactional ignored!'
      );
    }
  };

  const handleToggleHealth = (target: 'db' | 'disk' | 'redis') => {
    if (target === 'db') {
      const next = !dbHealth;
      setDbHealth(next);
      if (!next) {
        addError(language === 'fr' ? 'Health Indicator DB en panne -> HTTP 503 SERVICE UNAVAILABLE !' : 'DB health indicator down -> HTTP 503 SERVICE UNAVAILABLE!');
      }
    } else if (target === 'disk') {
      const next = !diskHealth;
      setDiskHealth(next);
      if (!next) {
        addError(language === 'fr' ? 'Espace disque critique (< 500 MB) -> Liveness probe Kubernetes en échec !' : 'Disk space critical (< 500 MB) -> Kubernetes Liveness probe failure!');
      }
    } else if (target === 'redis') {
      const next = !redisHealth;
      setRedisHealth(next);
      if (!next) {
        addError(language === 'fr' ? 'Redis cluster timeout -> Readiness probe en échec !' : 'Redis cluster timeout -> Readiness probe failure!');
      }
    }
  };

  return (
    <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${density.pageSpacing}`}>
      {/* Header */}
      <section className={`bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.sectionPadding} space-y-4`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 mb-2">
              <Leaf className="w-4 h-4 shrink-0" />
              <span>Spring Boot 3.3 · Spring Framework 6 · JVM Internals · GraalVM AOT</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {language === 'fr'
                ? 'Spring Boot : Architecture, Auto-Config & Mécanique JVM'
                : 'Spring Boot: Architecture, Auto-Config & JVM Mechanics'}
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
              {language === 'fr'
                ? "Décortiquez ce qui se passe sous le capot d'une application Spring Boot : l'évaluation conditionnelle des @AutoConfiguration, le ClassLoader spécialisé pour les Fat JARs (JarLauncher), les sondes Actuator K8s, et la révolution des Virtual Threads Java 21 face à Tomcat."
                : 'Explore the JVM internals of Spring Boot: conditional evaluation of @AutoConfiguration, the custom nested Fat JAR ClassLoader (JarLauncher), Actuator K8s probes, and Java 21 Virtual Threads vs traditional Tomcat platform threads.'}
            </p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-3 border-t border-slate-800/90 pb-1">
          {[
            { id: 'autoconfig' as const, fr: 'Auto-Configuration', en: 'Auto-Config', icon: <Sliders className="w-3.5 h-3.5" /> },
            { id: 'fatjar' as const, fr: 'Fat JAR & BOOT-INF', en: 'Fat JAR & BOOT-INF', icon: <Package className="w-3.5 h-3.5" /> },
            { id: 'actuator' as const, fr: 'Actuator & Probes K8s', en: 'Actuator & Probes', icon: <Activity className="w-3.5 h-3.5" /> },
            { id: 'threads' as const, fr: 'Tomcat vs Virtual Threads', en: 'Tomcat vs Loom', icon: <Zap className="w-3.5 h-3.5" /> },
            { id: 'ioc' as const, fr: 'Conteneur IoC & DAG', en: 'IoC Container & DAG', icon: <GitBranch className="w-3.5 h-3.5" /> },
            { id: 'aop' as const, fr: 'Proxies CGLIB & @Transactional', en: 'CGLIB & @Transactional', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
            { id: 'scopes' as const, fr: 'Scopes & Mémoire Tas', en: 'Scopes & Memory', icon: <Cpu className="w-3.5 h-3.5" /> },
            { id: 'aot' as const, fr: 'GraalVM Native (AOT)', en: 'GraalVM Native (AOT)', icon: <Server className="w-3.5 h-3.5" /> }
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[44px] sm:min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 border ${
                  active
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold shadow-md shadow-emerald-500/10'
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

      {/* ========================================================================= */}
      {/* TAB 1: AUTO-CONFIGURATION & CONDITION EVALUATION REPORT                   */}
      {/* ========================================================================= */}
      {activeTab === 'autoconfig' && (
        <div className={`grid grid-cols-1 lg:grid-cols-12 items-start ${density.gridGap}`}>
          {/* Controls */}
          <div className={`lg:col-span-5 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-emerald-400" />
                <span>{language === 'fr' ? 'Environnement & Classpath' : 'Environment & Classpath'}</span>
              </h2>
              <span className="text-xs font-mono text-emerald-400 tabular-nums">
                {autoConfigReport.matched.length} {language === 'fr' ? 'activées' : 'active'}
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1.5 font-medium">1. Dépendances / JARs sur le Classpath :</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setHasDataSourceClass(!hasDataSourceClass)}
                    className={`min-h-[44px] p-2.5 rounded-xl border text-left font-mono transition-colors ${
                      hasDataSourceClass
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                        : 'bg-[#090D16] border-slate-800 text-slate-500'
                    }`}
                  >
                    <div className="font-semibold text-xs">HikariCP + JDBC</div>
                    <div className="text-[10px] text-slate-400 truncate">{hasDataSourceClass ? 'Présent' : 'Absent'}</div>
                  </button>

                  <button
                    onClick={() => setHasRedisClass(!hasRedisClass)}
                    className={`min-h-[44px] p-2.5 rounded-xl border text-left font-mono transition-colors ${
                      hasRedisClass
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                        : 'bg-[#090D16] border-slate-800 text-slate-500'
                    }`}
                  >
                    <div className="font-semibold text-xs">Lettuce Redis</div>
                    <div className="text-[10px] text-slate-400 truncate">{hasRedisClass ? 'Présent' : 'Absent'}</div>
                  </button>
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1.5 font-medium">2. Surcharge développeur (@Bean utilisateur) :</label>
                <button
                  onClick={() => setUserDefinedDataSource(!userDefinedDataSource)}
                  className={`w-full min-h-[44px] p-2.5 rounded-xl border text-left font-mono transition-colors flex items-center justify-between ${
                    userDefinedDataSource
                      ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                      : 'bg-[#090D16] border-slate-800 text-slate-300'
                  }`}
                >
                  <div>
                    <div className="font-semibold">@Bean DataSource customDataSource()</div>
                    <div className="text-[10px] text-slate-400">
                      {userDefinedDataSource ? '@ConditionalOnMissingBean déclenché !' : 'Aucun bean custom défini'}
                    </div>
                  </div>
                  <span className="text-xs font-semibold">{userDefinedDataSource ? 'DÉFINI' : 'ABSENT'}</span>
                </button>
              </div>

              <div>
                <label className="text-slate-400 block mb-1.5 font-medium">3. Propriétés (application.properties) :</label>
                <div className="space-y-2 font-mono text-[11px]">
                  <button
                    onClick={() => setDatasourceUrlConfigured(!datasourceUrlConfigured)}
                    className={`w-full min-h-[40px] px-3 py-2 rounded-xl border text-left flex items-center justify-between transition-colors ${
                      datasourceUrlConfigured
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                        : 'bg-[#090D16] border-slate-800 text-slate-500'
                    }`}
                  >
                    <span>spring.datasource.url</span>
                    <span>{datasourceUrlConfigured ? 'configuré' : 'absent'}</span>
                  </button>

                  <button
                    onClick={() => setActuatorEnabled(!actuatorEnabled)}
                    className={`w-full min-h-[40px] px-3 py-2 rounded-xl border text-left flex items-center justify-between transition-colors ${
                      actuatorEnabled
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                        : 'bg-[#090D16] border-slate-800 text-slate-500'
                    }`}
                  >
                    <span>management.endpoints.enabled</span>
                    <span>{actuatorEnabled ? 'true' : 'false'}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3 text-xs text-slate-300 leading-relaxed">
              <span className="font-semibold text-amber-400">Mécanisme interne : </span>
              Spring Boot lit <code className="text-emerald-400 font-mono">AutoConfiguration.imports</code> dans vos dépendances et évalue chaque condition via ASM sans charger inutilement les classes en mémoire !
            </div>
          </div>

          {/* Condition Evaluation Report Output */}
          <div className={`lg:col-span-7 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-emerald-400" />
                <span className="text-sm font-bold text-white">ConditionEvaluationReport (--debug)</span>
              </div>
              <span className="text-xs text-slate-400">
                {autoConfigReport.matched.length} positives / {autoConfigReport.negative.length} négatives
              </span>
            </div>

            {/* Positive matches */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Positive Matches (Configurations auto-activées)</span>
              </div>
              {autoConfigReport.matched.map((item) => (
                <div key={item.name} className="bg-[#090D16] border border-emerald-500/30 rounded-xl p-3.5 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-emerald-300">{item.name}</span>
                    <span className="text-[11px] text-slate-400">{item.starter}</span>
                  </div>
                  <div className="text-slate-300 text-[11px]">
                    <strong>Beans générés : </strong>
                    <span className="font-mono text-amber-300">{item.producedBeans.join(', ')}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Negative matches */}
            <div className="space-y-2 pt-2">
              <div className="text-xs font-semibold text-rose-400 flex items-center gap-1.5">
                <XCircle className="w-3.5 h-3.5" />
                <span>Negative Matches (Configurations exclues)</span>
              </div>
              {autoConfigReport.negative.map((item) => (
                <div key={item.name} className="bg-[#090D16] border border-slate-800 rounded-xl p-3.5 space-y-1 text-xs">
                  <div className="font-mono font-bold text-slate-300">{item.name}</div>
                  {item.reasons.map((r, i) => (
                    <div key={i} className="text-rose-300 text-[11px]">
                      {r}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: FAT JAR & BOOT-INF CLASSLOADER                                     */}
      {/* ========================================================================= */}
      {activeTab === 'fatjar' && (
        <div className={`grid grid-cols-1 lg:grid-cols-12 items-start ${density.gridGap}`}>
          <div className={`lg:col-span-5 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Package className="w-4 h-4 text-emerald-400" />
                <span>{language === 'fr' ? 'Architecture Fat JAR (JarLauncher)' : 'Fat JAR & JarLauncher'}</span>
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                {language === 'fr'
                  ? "La JVM standard (URLClassLoader) ne sait PAS charger de classes depuis des JARs imbriqués dans un autre JAR ! Spring Boot contourne cette limitation avec un lanceur spécial et la structure BOOT-INF/."
                  : 'Standard JVM cannot load classes from nested JARs inside a JAR. Spring Boot solves this with JarLauncher and BOOT-INF/.'}
              </p>
            </div>

            <div className="bg-[#090D16] p-3.5 rounded-xl border border-slate-800 font-mono text-xs space-y-2">
              <div className="text-slate-400">META-INF/MANIFEST.MF :</div>
              <div className="text-sky-300">Main-Class: {fatJarInfo.mainClass}</div>
              <div className="text-amber-300">Start-Class: {fatJarInfo.startClass}</div>
              <div className="text-slate-400 text-[11px] pt-1">
                ClassLoader: <span className="text-emerald-400">{fatJarInfo.loaderClass}</span>
              </div>
            </div>

            <div className="bg-emerald-500/10 border border-emerald-500/30 p-3.5 rounded-xl text-xs text-emerald-300 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <Server className="w-4 h-4" />
                <span>Optimisation Docker OCI (Layered JAR)</span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                {fatJarInfo.dockerOptimizationInsight}
              </p>
            </div>
          </div>

          <div className={`lg:col-span-7 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-3`}>
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-sm font-bold text-white">Structure interne du .jar exécutable</span>
              <div className="flex items-center gap-1">
                {(['all', 'application', 'dependencies'] as const).map((l) => (
                  <button
                    key={l}
                    onClick={() => setSelectedJarLayer(l)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                      selectedJarLayer === l ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-400'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              {fatJarInfo.entries
                .filter((e) => selectedJarLayer === 'all' || e.layer === selectedJarLayer)
                .map((entry) => (
                  <div key={entry.path} className="bg-[#090D16] border border-slate-800 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div className="space-y-0.5">
                      <div className="font-mono text-emerald-300 font-semibold">{entry.path}</div>
                      <div className="text-slate-400 text-[11px]">{entry.description}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 font-mono text-[11px]">
                      <span className="text-slate-400 tabular-nums">{entry.sizeKb} Ko</span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-amber-400 font-medium">
                        {entry.layer}
                      </span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: ACTUATOR & KUBERNETES PROBES                                       */}
      {/* ========================================================================= */}
      {activeTab === 'actuator' && (
        <div className={`grid grid-cols-1 lg:grid-cols-12 items-start ${density.gridGap}`}>
          <div className={`lg:col-span-5 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-400" />
              <span>Simulateur d'Incidents Actuator</span>
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Basculez l'état des composants pour observer le changement de code HTTP et l'impact sur les sondes Kubernetes.
            </p>

            <div className="space-y-2">
              <button
                onClick={() => handleToggleHealth('db')}
                className={`w-full min-h-[44px] p-3 rounded-xl border flex items-center justify-between text-xs font-mono transition-colors ${
                  dbHealth ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300' : 'bg-rose-950/30 border-rose-500/50 text-rose-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4" />
                  <span>PostgreSQL Database</span>
                </div>
                <span className="font-bold">{dbHealth ? 'UP' : 'DOWN'}</span>
              </button>

              <button
                onClick={() => handleToggleHealth('disk')}
                className={`w-full min-h-[44px] p-3 rounded-xl border flex items-center justify-between text-xs font-mono transition-colors ${
                  diskHealth ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300' : 'bg-rose-950/30 border-rose-500/50 text-rose-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <HardDrive className="w-4 h-4" />
                  <span>DiskSpace Threshold</span>
                </div>
                <span className="font-bold">{diskHealth ? 'UP' : 'DOWN'}</span>
              </button>

              <button
                onClick={() => handleToggleHealth('redis')}
                className={`w-full min-h-[44px] p-3 rounded-xl border flex items-center justify-between text-xs font-mono transition-colors ${
                  redisHealth ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300' : 'bg-rose-950/30 border-rose-500/50 text-rose-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Server className="w-4 h-4" />
                  <span>Redis Cache Cluster</span>
                </div>
                <span className="font-bold">{redisHealth ? 'UP' : 'DOWN'}</span>
              </button>
            </div>
          </div>

          <div className={`lg:col-span-7 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-sm font-bold text-white font-mono">GET /actuator/health</span>
              <span
                className={`font-mono font-bold text-xs px-2.5 py-1 rounded-lg ${
                  healthReport.httpStatusCode === 200
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40'
                    : 'bg-rose-500/15 text-rose-300 border border-rose-500/40'
                }`}
              >
                HTTP {healthReport.httpStatusCode} · {healthReport.overallStatus}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-[#090D16] p-3 rounded-xl border border-slate-800">
                <div className="text-slate-400 text-[11px]">K8s Liveness Probe :</div>
                <div className={`text-base font-bold font-mono ${healthReport.livenessProbe === 'UP' ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {healthReport.livenessProbe}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">Si DOWN: Redémarrage du pod (CrashLoopBackOff)</div>
              </div>

              <div className="bg-[#090D16] p-3 rounded-xl border border-slate-800">
                <div className="text-slate-400 text-[11px]">K8s Readiness Probe :</div>
                <div className={`text-base font-bold font-mono ${healthReport.readinessProbe === 'UP' ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {healthReport.readinessProbe}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">Si DOWN: Retiré du trafic Service / Ingress</div>
              </div>
            </div>

            <div className="bg-[#090D16] p-4 rounded-xl border border-slate-800 font-mono text-xs text-slate-300 space-y-1">
              <pre>{JSON.stringify(
                {
                  status: healthReport.overallStatus,
                  components: Object.fromEntries(healthReport.components.map((c) => [c.name, { status: c.status, ...c.details }]))
                },
                null,
                2
              )}</pre>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: TOMCAT VS VIRTUAL THREADS CONCURRENCY BENCHMARK                   */}
      {/* ========================================================================= */}
      {activeTab === 'threads' && (
        <div className={`grid grid-cols-1 lg:grid-cols-12 items-start ${density.gridGap}`}>
          <div className={`lg:col-span-5 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Zap className="w-4 h-4 text-emerald-400" />
              <span>Paramètres de Charge Web</span>
            </h2>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1.5 font-medium">Modèle de Threads Spring Boot 3 :</label>
                <div className="space-y-2">
                  {[
                    { id: 'tomcat_platform' as const, label: 'Tomcat Standard (Pool de 200 Threads OS)' },
                    { id: 'virtual_threads' as const, label: 'Spring Boot 3.2 + Virtual Threads (Java 21)' },
                    { id: 'webflux_netty' as const, label: 'Spring WebFlux (EventLoop Netty non-bloquant)' }
                  ].map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setConcurrencyMode(m.id)}
                      className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border text-left font-semibold transition-colors ${
                        concurrencyMode === m.id
                          ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold'
                          : 'bg-[#090D16] text-slate-300 border-slate-800 hover:text-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between text-slate-300 mb-1">
                  <span>Requêtes simultanées :</span>
                  <span className="text-amber-400 font-mono font-bold tabular-nums">{concurrentUsers}</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={3000}
                  step={50}
                  value={concurrentUsers}
                  onChange={(e) => setConcurrentUsers(Number(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-slate-300 mb-1">
                  <span>Latence I/O (Requête SQL / HTTP bloquante) :</span>
                  <span className="text-sky-400 font-mono font-bold tabular-nums">{ioLatencyMs} ms</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={200}
                  step={10}
                  value={ioLatencyMs}
                  onChange={(e) => setIoLatencyMs(Number(e.target.value))}
                  className="w-full accent-sky-500"
                />
              </div>
            </div>
          </div>

          <div className={`lg:col-span-7 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <div className="border-b border-slate-800 pb-2">
              <span className="text-sm font-bold text-white">Métriques de Performance & Mémoire JVM</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 font-mono text-xs">
              <div className="bg-[#090D16] p-3 rounded-xl border border-slate-800">
                <div className="text-slate-400 text-[11px]">Threads OS natifs :</div>
                <div className="text-lg font-bold text-amber-400 tabular-nums">{concurrencyReport.osThreadsUsed}</div>
              </div>

              <div className="bg-[#090D16] p-3 rounded-xl border border-slate-800">
                <div className="text-slate-400 text-[11px]">Virtual Threads :</div>
                <div className="text-lg font-bold text-emerald-400 tabular-nums">{concurrencyReport.virtualThreadsAllocated}</div>
              </div>

              <div className="bg-[#090D16] p-3 rounded-xl border border-slate-800">
                <div className="text-slate-400 text-[11px]">Mémoire Piles (RAM) :</div>
                <div className="text-lg font-bold text-sky-400 tabular-nums">{concurrencyReport.memoryStackMb} Mo</div>
              </div>

              <div className="bg-[#090D16] p-3 rounded-xl border border-slate-800">
                <div className="text-slate-400 text-[11px]">Débit (RPS) :</div>
                <div className="text-lg font-bold text-white tabular-nums">{concurrencyReport.throughputRps.toLocaleString()}</div>
              </div>

              <div className="bg-[#090D16] p-3 rounded-xl border border-slate-800">
                <div className="text-slate-400 text-[11px]">Latence moyenne :</div>
                <div className="text-lg font-bold text-slate-200 tabular-nums">{concurrencyReport.avgLatencyMs} ms</div>
              </div>

              <div className="bg-[#090D16] p-3 rounded-xl border border-slate-800">
                <div className="text-slate-400 text-[11px]">Rejets / Timeouts :</div>
                <div className={`text-lg font-bold tabular-nums ${concurrencyReport.rejectedRequests > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                  {concurrencyReport.rejectedRequests}
                </div>
              </div>
            </div>

            <div className="bg-[#090D16] border border-slate-800 p-3.5 rounded-xl text-xs text-slate-300">
              <span className="text-amber-400 font-semibold">Analyse d'engorgement : </span>
              {concurrencyReport.bottleneck}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: IOC CONTAINER & TOPOLOGICAL WIRING                                 */}
      {/* ========================================================================= */}
      {activeTab === 'ioc' && (
        <div className={`grid grid-cols-1 lg:grid-cols-12 items-start ${density.gridGap}`}>
          <div className={`lg:col-span-5 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-emerald-400" />
                <span>Graphe des Dépendances Beans</span>
              </h2>
              <button
                onClick={handleToggleCycle}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  injectCycle
                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:text-white'
                }`}
              >
                {injectCycle ? 'Cycle Injecté (Erreur)' : 'Injecter un cycle'}
              </button>
            </div>

            <div className="space-y-2">
              {activeGraph.map((bean) => (
                <div key={bean.name} className="bg-[#090D16] border border-slate-800 rounded-xl p-3 text-xs flex items-center justify-between">
                  <div>
                    <span className="font-mono font-bold text-white">{bean.name}</span>
                    <span className="text-[11px] text-emerald-400 ml-2 font-mono">{bean.stereotype}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono">
                    {bean.dependsOn.length > 0 ? `-> ${bean.dependsOn.join(', ')}` : '0 dépendance'}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={`lg:col-span-7 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <div className="border-b border-slate-800 pb-2">
              <span className="text-sm font-bold text-white">Résolution du conteneur ApplicationContext</span>
            </div>

            {iocResult.success ? (
              <div className="space-y-3">
                <div className="bg-emerald-500/10 border border-emerald-500/30 p-3.5 rounded-xl text-xs text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Tri topologique réussi : Aucun cycle de dépendance !</span>
                </div>
                <div className="bg-[#090D16] p-4 rounded-xl border border-slate-800 space-y-2 text-xs">
                  <div className="text-slate-400">Ordre d'instanciation des Beans par le constructeur :</div>
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                    {iocResult.creationOrder.map((name, i) => (
                      <React.Fragment key={name}>
                        <span className="bg-slate-900 border border-slate-700 px-2.5 py-1 rounded-md text-emerald-300 font-bold">
                          {i + 1}. {name}
                        </span>
                        {i < iocResult.creationOrder.length - 1 && <span className="text-slate-600">&rarr;</span>}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-rose-500/10 border border-rose-500/40 p-4 rounded-xl text-xs text-rose-300 space-y-2">
                <div className="font-bold flex items-center gap-2 text-rose-400">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>BeanCurrentlyInCreationException</span>
                </div>
                <p className="font-mono text-[11px]">{iocResult.error}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 6: AOP PROXIES & @TRANSACTIONAL                                      */}
      {/* ========================================================================= */}
      {activeTab === 'aop' && (
        <div className={`grid grid-cols-1 lg:grid-cols-12 items-start ${density.gridGap}`}>
          <div className={`lg:col-span-5 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Simulateur d'Invocation AOP</span>
            </h2>

            <div className="space-y-2 text-xs">
              <button
                onClick={() => handleSelectAopCall('external_proxy')}
                className={`w-full min-h-[44px] p-3 rounded-xl border text-left font-semibold transition-colors ${
                  aopCallType === 'external_proxy'
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold'
                    : 'bg-[#090D16] text-slate-300 border-slate-800'
                }`}
              >
                1. Appel externe via Proxy CGLIB (Nominal)
              </button>

              <button
                onClick={() => handleSelectAopCall('self_invocation')}
                className={`w-full min-h-[44px] p-3 rounded-xl border text-left font-semibold transition-colors ${
                  aopCallType === 'self_invocation'
                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/50 font-bold'
                    : 'bg-[#090D16] text-slate-300 border-slate-800'
                }`}
              >
                2. Self-Invocation interne (this.method())
              </button>

              <div className="pt-2">
                <button
                  onClick={() => setSimulateSqlError(!simulateSqlError)}
                  className={`w-full min-h-[40px] px-3 py-2 rounded-xl border text-xs font-mono transition-colors flex items-center justify-between ${
                    simulateSqlError
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                      : 'bg-[#090D16] border-slate-800 text-slate-400'
                  }`}
                >
                  <span>Simuler RuntimeException SQL</span>
                  <span className="font-bold">{simulateSqlError ? 'OUI (Rollback test)' : 'NON (Commit)'}</span>
                </button>
              </div>
            </div>
          </div>

          <div className={`lg:col-span-7 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-3`}>
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-sm font-bold text-white">Trace d'Exécution CGLIB & Transaction</span>
              <span className={`text-xs font-mono font-bold ${aopResult.proxyIntercepted ? 'text-emerald-400' : 'text-rose-400'}`}>
                {aopResult.proxyIntercepted ? 'PROXY ACTIF' : 'PROXY BYPASSÉ'}
              </span>
            </div>

            <div className="space-y-2">
              {aopResult.steps.map((st, i) => (
                <div key={i} className={`p-3 rounded-xl border text-xs flex items-center justify-between ${st.active ? 'bg-[#090D16] border-slate-800 text-slate-200' : 'bg-rose-950/20 border-rose-900/40 text-rose-300'}`}>
                  <span>{st.step}</span>
                  <span className="text-[10px] font-mono text-slate-400 ml-2 shrink-0">{st.actor}</span>
                </div>
              ))}
            </div>

            <div className="bg-[#090D16] p-3.5 rounded-xl border border-slate-800 text-xs text-slate-300">
              <span className="text-amber-400 font-semibold">Bilan : </span>
              {aopResult.summary}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 7: SCOPES & JVM HEAP MEMORY                                           */}
      {/* ========================================================================= */}
      {activeTab === 'scopes' && (
        <div className={`grid grid-cols-1 lg:grid-cols-12 items-start ${density.gridGap}`}>
          <div className={`lg:col-span-5 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-emerald-400" />
              <span>Configuration du Scope</span>
            </h2>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1.5 font-medium">Scope (@Scope) :</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['singleton', 'prototype', 'request'] as SpringScope[]).map((sc) => (
                    <button
                      key={sc}
                      onClick={() => setSelectedScope(sc)}
                      className={`min-h-[44px] p-2 rounded-xl text-xs font-mono font-semibold border ${
                        selectedScope === sc ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold' : 'bg-[#090D16] text-slate-300 border-slate-800'
                      }`}
                    >
                      @{sc}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between text-slate-300 mb-1">
                  <span>Requêtes HTTP concurrentes :</span>
                  <span className="text-amber-400 font-mono font-bold tabular-nums">{httpRequestsCount.toLocaleString()}</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={5000}
                  step={50}
                  value={httpRequestsCount}
                  onChange={(e) => setHttpRequestsCount(Number(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>
            </div>
          </div>

          <div className={`lg:col-span-7 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-3`}>
            <div className="border-b border-slate-800 pb-2">
              <span className="text-sm font-bold text-white">Impact Mémoire & Cycle de Vie</span>
            </div>

            <div className="grid grid-cols-2 gap-3 font-mono text-xs">
              <div className="bg-[#090D16] p-3 rounded-xl border border-slate-800">
                <div className="text-slate-400 text-[11px]">Instances allouées sur le Tas :</div>
                <div className="text-lg font-bold text-emerald-400 tabular-nums">{scopeMemory.instancesAllocated.toLocaleString()}</div>
              </div>

              <div className="bg-[#090D16] p-3 rounded-xl border border-slate-800">
                <div className="text-slate-400 text-[11px]">Mémoire totale consommée :</div>
                <div className="text-lg font-bold text-amber-400 tabular-nums">{scopeMemory.totalHeapBytes.toLocaleString()} octets</div>
              </div>
            </div>

            <div className="bg-[#090D16] p-3.5 rounded-xl border border-slate-800 text-xs space-y-1">
              <div className="font-semibold text-white">Gestion de destruction @PreDestroy :</div>
              <div className={scopeMemory.preDestroyCalled ? 'text-emerald-300' : 'text-rose-300'}>
                {scopeMemory.preDestroyCalled ? 'OUI : le conteneur Spring appelle les méthodes de destruction à l’arrêt.' : 'NON : Spring ne garde aucune trace des beans @Prototype après leur livraison !'}
              </div>
              <div className="text-[11px] text-slate-400 pt-1">{scopeMemory.threadSafeRisk}</div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 8: GRAALVM NATIVE IMAGE (AOT)                                         */}
      {/* ========================================================================= */}
      {activeTab === 'aot' && (
        <section className={`bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.sectionPadding} space-y-4`}>
          <div className="border-b border-slate-800 pb-2">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Server className="w-4 h-4 text-emerald-400" />
              <span>Spring Boot 3 GraalVM AOT (Ahead-of-Time Engine)</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="bg-[#090D16] border border-slate-800 p-4 rounded-xl space-y-2">
              <h3 className="font-bold text-white text-sm">Démarrage JVM Classique (JIT)</h3>
              <p className="text-slate-300 leading-relaxed">
                Au démarrage, la JVM interprète le bytecode, Spring scanne le classpath avec ASM, analyse les annotations par réflexion et compile à la volée avec C1/C2 JIT.
              </p>
              <div className="font-mono text-[11px] text-slate-400 pt-1 space-y-1">
                <div>Démarrage : ~2 à 4 secondes</div>
                <div>Empreinte RAM initiale : ~250 Mo</div>
                <div>Metaspace : chargement dynamique des proxys CGLIB</div>
              </div>
            </div>

            <div className="bg-[#090D16] border border-emerald-500/30 p-4 rounded-xl space-y-2">
              <h3 className="font-bold text-emerald-400 text-sm">Binaire Natif GraalVM (Spring 6 AOT)</h3>
              <p className="text-slate-300 leading-relaxed">
                Le compilateur AOT pré-résout les conditions et génère le code d'instanciation des Beans à la compilation. Tout est compilé en assembleur machine ELF/Mach-O natif sans JVM !
              </p>
              <div className="font-mono text-[11px] text-emerald-300 pt-1 space-y-1">
                <div>Démarrage : ~40 millisecondes (ultra-rapide !)</div>
                <div>Empreinte RAM initiale : ~35 Mo (gain 85%)</div>
                <div>Idéal Serverless (AWS Lambda) & Pods Kubernetes instantanés</div>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
