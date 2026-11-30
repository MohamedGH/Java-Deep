import React, { useState } from 'react';
import { useJavaStore } from '../store/useJavaStore';
import { getCompactMetrics } from '../utils/compactEngine';
import {
  SAMPLE_EMPLOYEES,
  evaluateComparatorChain,
  PRIMITIVE_COMPARATOR_PROFILES,
  ComparatorChainConfig
} from '../utils/comparatorEngine';
import {
  ArrowUpDown,
  Sliders,
  Cpu,
  ShieldCheck,
  CheckCircle2,
  Terminal,
  RotateCcw,
  ArrowUpRight,
  Layers,
  Zap
} from 'lucide-react';

type ComparatorTab = 'chain' | 'primitives' | 'comparable' | 'nulls';

export const ComparatorView: React.FC = () => {
  const { language, isCompactMode } = useJavaStore();
  const density = getCompactMetrics(isCompactMode);
  const [activeTab, setActiveTab] = useState<ComparatorTab>('chain');

  // --- Tab 1: Comparator Chain State ---
  const [config, setConfig] = useState<ComparatorChainConfig>({
    primaryField: 'department',
    primaryAscending: true,
    secondaryField: 'name',
    secondaryAscending: true,
    nullStrategy: 'nullsFirst'
  });

  const chainResult = evaluateComparatorChain(SAMPLE_EMPLOYEES, config);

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
            <ArrowUpDown className="w-4 h-4 shrink-0" />
            <span>Comparator · comparing · thenComparing · comparingInt · nullsFirst</span>
          </div>
          <h1
            className={`${
              isCompactMode ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
            } font-extrabold text-white tracking-tight text-balance`}
          >
            {language === 'fr'
              ? 'Java Comparator : Tri Avancé, Chaînage & Anti-Boxing'
              : 'Java Comparator: Advanced Sorting, Chaining & Anti-Boxing'}
          </h1>
          {!isCompactMode && (
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {language === 'fr'
                ? "Maîtrisez le tri d'objets en Java : construction de chaînes de comparateurs multi-critères, gestion des valeurs nulles, et optimisation des performances via comparingInt pour éliminer l'autoboxing."
                : 'Master object sorting in Java: multi-criteria comparator chaining, null handling strategies, and performance optimization via comparingInt to eliminate autoboxing.'}
            </p>
          )}
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-3 border-t border-slate-800/90 pb-1">
          {[
            {
              id: 'chain' as const,
              fr: 'Chaînage Multi-Critères',
              en: 'Multi-Criteria Chain',
              icon: <Sliders className="w-3.5 h-3.5 shrink-0" />
            },
            {
              id: 'primitives' as const,
              fr: 'comparingInt vs comparing',
              en: 'comparingInt vs comparing',
              icon: <Cpu className="w-3.5 h-3.5 shrink-0" />
            },
            {
              id: 'comparable' as const,
              fr: 'Comparable vs Comparator',
              en: 'Comparable vs Comparator',
              icon: <Layers className="w-3.5 h-3.5 shrink-0" />
            },
            {
              id: 'nulls' as const,
              fr: 'Stratégies Nulls (First/Last)',
              en: 'Null Strategies',
              icon: <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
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
      {/* TAB 1: MULTI-CRITERIA COMPARATOR CHAIN                              */}
      {/* =================================================================== */}
      {activeTab === 'chain' && (
        <div className={`grid grid-cols-1 lg:grid-cols-12 items-start ${density.gridGap}`}>
          {/* Controls */}
          <div className={`lg:col-span-5 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-sky-400" />
                <span>{language === 'fr' ? 'Configuration du Tri' : 'Sorting Configuration'}</span>
              </h2>
              <button
                onClick={() =>
                  setConfig({
                    primaryField: 'department',
                    primaryAscending: true,
                    secondaryField: 'name',
                    secondaryAscending: true,
                    nullStrategy: 'nullsFirst'
                  })
                }
                className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-slate-300 flex items-center gap-1 whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{language === 'fr' ? 'Défaut' : 'Reset'}</span>
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1.5 font-medium">1. Tri primaire (.comparing) :</label>
                <div className="grid grid-cols-2 gap-2 font-mono">
                  {(['department', 'name', 'age', 'salary'] as const).map((field) => (
                    <button
                      key={field}
                      onClick={() => setConfig({ ...config, primaryField: field })}
                      className={`min-h-[40px] px-3 py-2 rounded-xl border text-left transition-colors ${
                        config.primaryField === field
                          ? 'bg-sky-500/20 border-sky-500/50 text-sky-300 font-bold'
                          : 'bg-[#090D16] border-slate-800 text-slate-400'
                      }`}
                    >
                      {field}
                    </button>
                  ))}
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <button
                    onClick={() => setConfig({ ...config, primaryAscending: !config.primaryAscending })}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#090D16] border border-slate-800 text-slate-300 font-mono text-xs flex items-center gap-1.5"
                  >
                    <span>Ordre :</span>
                    <span className="text-sky-400 font-bold">{config.primaryAscending ? 'ASC (Croissant)' : 'DESC (.reversed())'}</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1.5 font-medium">2. Tri secondaire (.thenComparing) :</label>
                <div className="grid grid-cols-3 gap-2 font-mono">
                  {(['none', 'name', 'age', 'salary', 'department'] as const).map((field) => (
                    <button
                      key={field}
                      onClick={() => setConfig({ ...config, secondaryField: field })}
                      className={`min-h-[40px] px-2 py-2 rounded-xl border text-center transition-colors truncate ${
                        config.secondaryField === field
                          ? 'bg-sky-500/20 border-sky-500/50 text-sky-300 font-bold'
                          : 'bg-[#090D16] border-slate-800 text-slate-400'
                      }`}
                    >
                      {field}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1.5 font-medium">3. Stratégie pour valeurs nulles (Salaire) :</label>
                <div className="grid grid-cols-3 gap-2 font-mono">
                  {(['nullsFirst', 'nullsLast', 'natural'] as const).map((strat) => (
                    <button
                      key={strat}
                      onClick={() => setConfig({ ...config, nullStrategy: strat })}
                      className={`min-h-[40px] px-2 py-2 rounded-xl border text-center transition-colors truncate ${
                        config.nullStrategy === strat
                          ? 'bg-amber-500/20 border-amber-500/50 text-amber-300 font-bold'
                          : 'bg-[#090D16] border-slate-800 text-slate-400'
                      }`}
                    >
                      {strat}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Results & Code */}
          <div className={`lg:col-span-7 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-sm font-bold text-white flex items-center gap-2">
                <Terminal className="w-4 h-4 text-sky-400" />
                <span>Expression Java & Résultat Trié</span>
              </span>
              <span className="text-xs font-mono text-emerald-400">{chainResult.sortedEmployees.length} employés</span>
            </div>

            <pre className="bg-[#090D16] border border-slate-800 rounded-xl p-3.5 font-mono text-xs text-sky-300 overflow-x-auto leading-relaxed">
              {chainResult.javaCodeExpression}
            </pre>

            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-400">Liste triée finale :</div>
              <div className="space-y-1.5 font-mono text-xs">
                {chainResult.sortedEmployees.map((e, idx) => (
                  <div
                    key={e.id}
                    className="bg-[#090D16] border border-slate-800 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-slate-500 tabular-nums">#{idx + 1}</span>
                      <span className="font-bold text-white truncate">{e.name}</span>
                      <span className="text-slate-500">·</span>
                      <span className="text-sky-400 truncate">{e.department}</span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 text-slate-300">
                      <span>{e.age} ans</span>
                      <span className="text-slate-600">|</span>
                      <span className="text-amber-400 tabular-nums font-bold">
                        {e.salary !== null ? `${e.salary}€` : 'NULL (absent)'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2: COMPARINGINT VS COMPARING (ANTI-BOXING)                      */}
      {/* =================================================================== */}
      {activeTab === 'primitives' && (
        <div className={`grid grid-cols-1 lg:grid-cols-12 items-start ${density.gridGap}`}>
          <div className={`lg:col-span-5 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <h2 className="text-sm font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-2">
              <Cpu className="w-4 h-4 text-sky-400" />
              <span>{language === 'fr' ? 'Comparaison des Méthodes' : 'Method Comparison'}</span>
            </h2>

            <div className="space-y-2 font-mono text-xs">
              {PRIMITIVE_COMPARATOR_PROFILES.map((p, idx) => (
                <div
                  key={idx}
                  className="bg-[#090D16] border border-slate-800 rounded-xl p-3.5 space-y-1.5"
                >
                  <div className="font-bold text-sky-300">{p.methodName}</div>
                  <div className="text-[10px] text-slate-400">{p.signature}</div>
                  <div className="text-[11px] text-emerald-400 font-semibold pt-1">
                    Alloc. Heap / comparaison : {p.autoboxingHeapPerComparison} octets
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={`lg:col-span-7 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <div className="border-b border-slate-800 pb-2">
              <span className="text-sm font-bold text-white">Pourquoi utiliser comparingInt, comparingLong, etc. ?</span>
            </div>

            <div className="bg-[#090D16] border border-slate-800 rounded-xl p-4 text-xs text-slate-300 space-y-3 leading-relaxed">
              <p>
                Lorsque vous triez un grand volume d'objets (ex: 100 000 éléments) avec <code className="font-mono text-amber-300">Comparator.comparing(User::getAge)</code>, l'algorithme de tri (TimSort) effectue des milliers de comparaisons.
              </p>
              <p>
                Chaque extraction de getter extrait un <code className="font-mono text-sky-300">int</code> primitif qui est immédiatement **boxé** en un objet <code className="font-mono text-rose-300">java.lang.Integer</code> alloué sur le Tas (Heap). Cela génère des centaines de milliers d'objets éphémères et surcharge le Garbage Collector.
              </p>
              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-mono text-[11px]">
                En utilisant <code className="font-bold">comparingInt()</code>, la JVM manipule directement des primitives en registre CPU sans aucune allocation Heap !
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 3: COMPARABLE VS COMPARATOR                                     */}
      {/* =================================================================== */}
      {activeTab === 'comparable' && (
        <div className={`grid grid-cols-1 lg:grid-cols-12 items-start ${density.gridGap}`}>
          <div className={`lg:col-span-6 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-3`}>
            <div className="border-b border-slate-800 pb-2">
              <span className="text-sm font-bold text-white font-mono">1. interface Comparable&lt;T&gt;</span>
            </div>
            <pre className="bg-[#090D16] border border-slate-800 rounded-xl p-3.5 font-mono text-xs text-amber-300 overflow-x-auto">
{`public class User implements Comparable<User> {
    private String name;

    @Override
    public int compareTo(User other) {
        return this.name.compareTo(other.name);
    }
}`}
            </pre>
            <div className="text-xs text-slate-300 leading-relaxed">
              <strong>Ordre naturel (Natural Ordering) :</strong> L'entité connaît sa propre règle de tri. Utilisé par défaut par <code className="font-mono text-sky-300">Collections.sort()</code> ou <code className="font-mono text-sky-300">TreeSet</code>.
            </div>
          </div>

          <div className={`lg:col-span-6 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-3`}>
            <div className="border-b border-slate-800 pb-2">
              <span className="text-sm font-bold text-white font-mono">2. interface Comparator&lt;T&gt;</span>
            </div>
            <pre className="bg-[#090D16] border border-slate-800 rounded-xl p-3.5 font-mono text-xs text-sky-300 overflow-x-auto">
{`Comparator<User> byAgeDesc = 
    Comparator.comparingInt(User::getAge)
              .reversed();

list.sort(byAgeDesc);`}
            </pre>
            <div className="text-xs text-slate-300 leading-relaxed">
              <strong>Stratégie externe (External Strategy) :</strong> Permet de définir plusieurs critères de tri indépendants sans modifier la classe métier (principe Open/Closed).
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 4: NULL STRATEGIES                                              */}
      {/* =================================================================== */}
      {activeTab === 'nulls' && (
        <div className={`grid grid-cols-1 lg:grid-cols-12 items-start ${density.gridGap}`}>
          <div className={`lg:col-span-5 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <h2 className="text-sm font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-2">
              <ShieldCheck className="w-4 h-4 text-amber-400" />
              <span>{language === 'fr' ? 'Gestion des Valeurs Nulles' : 'Null Handling'}</span>
            </h2>
            <div className="text-xs text-slate-300 space-y-2 leading-relaxed">
              <p>
                Par défaut en Java, si un getter retourne <code className="font-mono text-rose-300">null</code> (ex: le salaire de Claire), une tentative de comparaison lève une <code className="font-mono text-amber-300">NullPointerException</code>.
              </p>
              <p>
                Les méthodes <code className="font-mono text-emerald-300">Comparator.nullsFirst(comp)</code> et <code className="font-mono text-emerald-300">Comparator.nullsLast(comp)</code> enveloppent proprement le comparateur pour placer les nulls en tête ou en queue.
              </p>
            </div>
          </div>

          <div className={`lg:col-span-7 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <div className="border-b border-slate-800 pb-2">
              <span className="text-sm font-bold text-white font-mono">Exemple d'utilisation avec nullsFirst</span>
            </div>
            <pre className="bg-[#090D16] border border-slate-800 rounded-xl p-3.5 font-mono text-xs text-emerald-300 overflow-x-auto">
{`Comparator<Employee> comp = Comparator.comparing(
    Employee::getSalary,
    Comparator.nullsFirst(Comparator.naturalOrder())
);`}
            </pre>
            <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3.5 text-xs text-slate-300">
              <span className="text-amber-400 font-semibold">Résultat sur notre dataset : </span>
              Claire (salaire <code className="font-mono text-rose-300">null</code>) apparaît en première position du tableau trié.
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
