import React, { useState } from 'react';
import { useJavaStore } from '../store/useJavaStore';
import { getCompactMetrics } from '../utils/compactEngine';
import {
  CANONICAL_FUNCTIONAL_INTERFACES,
  StandardFunctionalInterfaceKind,
  simulateFunctionalComposition,
  validateSamRule,
  evaluatePrimitiveSpecialization
} from '../utils/functionalInterfaceEngine';
import {
  Sparkles,
  Cpu,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Terminal,
  GitBranch,
  Filter,
  RotateCcw,
  Zap,
  ArrowRight,
  Layers,
  Code2
} from 'lucide-react';

type FunctionalTab = 'library' | 'composition' | 'sam' | 'primitives';

const SAMPLE_WORDS = ['Java', 'JVM', 'GarbageCollector', 'Stream', 'Lambda', 'Oop', 'Concurrency', 'VirtualThreads'];

export const FunctionalInterfaceView: React.FC = () => {
  const { language, addError, isCompactMode } = useJavaStore();
  const density = getCompactMetrics(isCompactMode);
  const [activeTab, setActiveTab] = useState<FunctionalTab>('library');

  // --- Tab 1: Library State ---
  const [selectedInterfaceKind, setSelectedInterfaceKind] = useState<StandardFunctionalInterfaceKind>('predicate');
  const activeInterface = CANONICAL_FUNCTIONAL_INTERFACES.find((i) => i.kind === selectedInterfaceKind) ?? CANONICAL_FUNCTIONAL_INTERFACES[0];

  // --- Tab 2: Composition State ---
  const [minLength, setMinLength] = useState<number>(4);
  const [requireUpper, setRequireUpper] = useState<boolean>(false);
  const [toUpperCase, setToUpperCase] = useState<boolean>(true);
  const compositionRes = simulateFunctionalComposition(SAMPLE_WORDS, minLength, requireUpper, toUpperCase);

  // --- Tab 3: SAM Rule State ---
  const [samScenario, setSamScenario] = useState<'valid_sam' | 'two_abstracts' | 'zero_abstracts' | 'default_methods_ok'>('valid_sam');
  const samResult = validateSamRule(samScenario);

  // --- Tab 4: Primitives State ---
  const [primType, setPrimType] = useState<'predicate' | 'function' | 'operator'>('predicate');
  const primProfile = evaluatePrimitiveSpecialization(primType);

  const handleSelectSamScenario = (scenario: 'valid_sam' | 'two_abstracts' | 'zero_abstracts' | 'default_methods_ok') => {
    setSamScenario(scenario);
    if (scenario === 'two_abstracts' || scenario === 'zero_abstracts') {
      const msg =
        language === 'fr'
          ? `Erreur javac (@FunctionalInterface) : l'interface ne respecte pas la règle SAM (Single Abstract Method).`
          : `javac error (@FunctionalInterface): interface violates SAM (Single Abstract Method) rule.`;
      addError(msg);
    }
  };

  return (
    <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${density.pageSpacing}`}>
      {/* Header */}
      <section
        className={`bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.sectionPadding} ${
          isCompactMode ? 'space-y-3' : 'space-y-4'
        }`}
      >
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-400">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>java.util.function · SAM Rule · @FunctionalInterface · Composition</span>
          </div>
          <h1
            className={`${
              isCompactMode ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
            } font-extrabold text-white tracking-tight text-balance`}
          >
            {language === 'fr'
              ? 'Interfaces Fonctionnelles & java.util.function'
              : 'Functional Interfaces & java.util.function'}
          </h1>
          {!isCompactMode && (
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {language === 'fr'
                ? "Maîtrisez les contrats fondamentaux de la programmation fonctionnelle en Java : les 5 grandes familles d'interfaces, la composition de prédicats et fonctions, la règle SAM (@FunctionalInterface) et l'optimisation des types primitifs."
                : 'Master core functional programming contracts in Java: the 5 major interface families, predicate/function composition, the SAM rule (@FunctionalInterface), and primitive specializations.'}
            </p>
          )}
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-3 border-t border-slate-800/90 pb-1">
          {[
            {
              id: 'library' as const,
              fr: 'Bibliothèque java.util.function',
              en: 'Standard Library',
              icon: <Layers className="w-3.5 h-3.5 shrink-0" />
            },
            {
              id: 'composition' as const,
              fr: 'Composition & Chainage',
              en: 'Composition & Chaining',
              icon: <GitBranch className="w-3.5 h-3.5 shrink-0" />
            },
            {
              id: 'sam' as const,
              fr: 'Règle SAM & @FunctionalInterface',
              en: 'SAM Rule & Annotation',
              icon: <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            },
            {
              id: 'primitives' as const,
              fr: 'Primitives & Anti-Boxing',
              en: 'Primitive Specializations',
              icon: <Zap className="w-3.5 h-3.5 shrink-0" />
            }
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[44px] sm:min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 border ${
                  active
                    ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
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
      {/* TAB 1: STANDARD LIBRARY & FAMILIES                                  */}
      {/* =================================================================== */}
      {activeTab === 'library' && (
        <div className={`grid grid-cols-1 lg:grid-cols-12 items-start ${density.gridGap}`}>
          <div className={`lg:col-span-5 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-3`}>
            <h2 className="text-sm font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-2">
              <Layers className="w-4 h-4 text-amber-400" />
              <span>{language === 'fr' ? 'Interfaces Standard' : 'Standard Interfaces'}</span>
            </h2>

            <div className="space-y-2">
              {CANONICAL_FUNCTIONAL_INTERFACES.map((item) => (
                <button
                  key={item.kind}
                  onClick={() => setSelectedInterfaceKind(item.kind)}
                  className={`w-full min-h-[48px] p-3 rounded-xl border text-left transition-colors flex items-center justify-between ${
                    selectedInterfaceKind === item.kind
                      ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                      : 'bg-[#090D16] border-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  <span className="font-mono">{item.name}</span>
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded-md ${
                      selectedInterfaceKind === item.kind
                        ? 'bg-slate-950/20 text-slate-950 font-bold'
                        : 'bg-slate-900 text-slate-400'
                    }`}
                  >
                    {item.kind.toUpperCase()}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className={`lg:col-span-7 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-sm font-bold font-mono text-amber-400">{activeInterface.name}</span>
              <span className="text-xs text-slate-400">package java.util.function</span>
            </div>

            <pre className="bg-[#090D16] border border-slate-800 rounded-xl p-3.5 font-mono text-xs text-emerald-300 overflow-x-auto">
              {activeInterface.genericSignature}
            </pre>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
              <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3">
                <div className="text-slate-400 text-[11px]">Méthode Abstraite (SAM)</div>
                <div className="text-sm font-bold text-white mt-0.5">{activeInterface.abstractMethod}</div>
              </div>
              <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3">
                <div className="text-slate-400 text-[11px]">Méthodes Default</div>
                <div className="text-xs font-bold text-sky-400 mt-0.5">
                  {activeInterface.defaultMethods.length > 0
                    ? activeInterface.defaultMethods.join(', ')
                    : 'Aucune'}
                </div>
              </div>
            </div>

            <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3.5 text-xs text-slate-300 leading-relaxed">
              <span className="text-amber-400 font-semibold">Rôle & Usage : </span>
              {activeInterface.description[language]}
            </div>

            <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3.5 font-mono text-xs text-amber-300">
              <div className="text-slate-400 text-[11px] mb-1">Exemple d'instanciation par Lambda :</div>
              {activeInterface.exampleLambda}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2: COMPOSITION & CHAINING                                       */}
      {/* =================================================================== */}
      {activeTab === 'composition' && (
        <div className={`grid grid-cols-1 lg:grid-cols-12 items-start ${density.gridGap}`}>
          <div className={`lg:col-span-5 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <h2 className="text-sm font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-2">
              <GitBranch className="w-4 h-4 text-amber-400" />
              <span>{language === 'fr' ? 'Règles de Composition' : 'Composition Rules'}</span>
            </h2>

            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between text-slate-300 mb-1">
                  <span>Longueur minimale (Predicate.test) :</span>
                  <span className="font-mono text-amber-400 font-bold tabular-nums">{minLength}</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={8}
                  step={1}
                  value={minLength}
                  onChange={(e) => setMinLength(Number(e.target.value))}
                  className="w-full accent-amber-500"
                />
              </div>

              <div className="space-y-2 pt-1">
                <button
                  onClick={() => setRequireUpper(!requireUpper)}
                  className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-left font-mono flex items-center justify-between transition-colors ${
                    requireUpper
                      ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                      : 'bg-[#090D16] border-slate-800 text-slate-300'
                  }`}
                >
                  <span>.and(s -&gt; s.equals(s.toUpperCase()))</span>
                  <span className="font-bold">{requireUpper ? 'ACTIF' : 'INACTIF'}</span>
                </button>

                <button
                  onClick={() => setToUpperCase(!toUpperCase)}
                  className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-left font-mono flex items-center justify-between transition-colors ${
                    toUpperCase
                      ? 'bg-sky-500/15 border-sky-500/50 text-sky-300'
                      : 'bg-[#090D16] border-slate-800 text-slate-300'
                  }`}
                >
                  <span>.andThen(String::toUpperCase)</span>
                  <span className="font-bold">{toUpperCase ? 'ACTIF' : 'INACTIF'}</span>
                </button>
              </div>
            </div>
          </div>

          <div className={`lg:col-span-7 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <div className="border-b border-slate-800 pb-2 flex items-center justify-between">
              <span className="text-sm font-bold text-white">Résultat de la Composition</span>
              <span className="text-xs font-mono text-amber-400">{compositionRes.expressionDescription}</span>
            </div>

            <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-1">
              {compositionRes.stepsTrace.map((st, i) => (
                <div
                  key={i}
                  className={`rounded-xl border px-3.5 py-2.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                    st.evaluated
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : 'bg-rose-950/20 border-rose-900/40 text-rose-300'
                  }`}
                >
                  <div className="flex items-center gap-2 font-mono">
                    <span className="text-white font-bold">"{st.item}"</span>
                    <span className="text-slate-400">&rarr;</span>
                    <span>{st.reason}</span>
                  </div>
                  <span className="font-mono font-bold shrink-0">
                    {st.evaluated ? (toUpperCase ? st.item.toUpperCase() : st.item) : 'REJETÉ'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 3: SAM RULE & ANNOTATION                                        */}
      {/* =================================================================== */}
      {activeTab === 'sam' && (
        <div className={`grid grid-cols-1 lg:grid-cols-12 items-start ${density.gridGap}`}>
          <div className={`lg:col-span-5 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <h2 className="text-sm font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-2">
              <ShieldCheck className="w-4 h-4 text-amber-400" />
              <span>{language === 'fr' ? 'Scénarios de Compilation SAM' : 'SAM Compilation Scenarios'}</span>
            </h2>

            <div className="space-y-2">
              {[
                { id: 'valid_sam' as const, label: '1. Valide : 1 méthode abstraite (SAM)' },
                { id: 'two_abstracts' as const, label: '2. Invalide : 2 méthodes abstraites' },
                { id: 'zero_abstracts' as const, label: '3. Invalide : 0 méthode abstraite' },
                { id: 'default_methods_ok' as const, label: '4. Valide : SAM + méthodes default' }
              ].map((s) => (
                <button
                  key={s.id}
                  onClick={() => handleSelectSamScenario(s.id)}
                  className={`w-full min-h-[44px] p-3 rounded-xl border text-left text-xs font-semibold transition-colors ${
                    samScenario === s.id
                      ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                      : 'bg-[#090D16] border-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className={`lg:col-span-7 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-sm font-bold font-mono text-amber-400">{samResult.interfaceName}</span>
              <span
                className={`text-xs font-mono font-bold flex items-center gap-1.5 ${
                  samResult.compilesCleanly ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {samResult.compilesCleanly ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>VALIDE (@FunctionalInterface)</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-3.5 h-3.5" />
                    <span>ERREUR JAVAC</span>
                  </>
                )}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs font-mono">
              <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3">
                <div className="text-slate-400 text-[11px]">Méthodes Abstraites</div>
                <div className="text-lg font-bold text-white tabular-nums mt-0.5">
                  {samResult.abstractMethodCount}
                </div>
              </div>
              <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3">
                <div className="text-slate-400 text-[11px]">Annotation @FunctionalInterface</div>
                <div className="text-lg font-bold text-amber-400 mt-0.5">
                  {samResult.hasAnnotation ? 'PRÉSENTE' : 'ABSENTE'}
                </div>
              </div>
            </div>

            {samResult.compilerError && (
              <div className="bg-rose-500/15 border border-rose-500/50 rounded-xl p-3.5 text-xs font-mono text-rose-300 flex items-start gap-2">
                <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{samResult.compilerError}</span>
              </div>
            )}

            <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3.5 text-xs text-slate-300 leading-relaxed">
              <span className="text-amber-400 font-semibold">Analyse du compilateur : </span>
              {samResult.explanation}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 4: PRIMITIVE SPECIALIZATIONS & ANTI-BOXING                      */}
      {/* =================================================================== */}
      {activeTab === 'primitives' && (
        <div className={`grid grid-cols-1 lg:grid-cols-12 items-start ${density.gridGap}`}>
          <div className={`lg:col-span-5 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <h2 className="text-sm font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-2">
              <Zap className="w-4 h-4 text-amber-400" />
              <span>{language === 'fr' ? 'Spécialisations Primitives' : 'Primitive Specializations'}</span>
            </h2>

            <div className="space-y-2">
              {[
                { id: 'predicate' as const, label: 'Predicate<Integer> vs IntPredicate' },
                { id: 'function' as const, label: 'Function<Integer, Long> vs IntToLongFunction' },
                { id: 'operator' as const, label: 'BinaryOperator<Integer> vs IntBinaryOperator' }
              ].map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPrimType(p.id)}
                  className={`w-full min-h-[44px] p-3 rounded-xl border text-xs font-semibold font-mono transition-colors ${
                    primType === p.id
                      ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                      : 'bg-[#090D16] border-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className={`lg:col-span-7 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}>
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-sm font-bold text-white">Impact Mémoire Tas (Heap Autoboxing)</span>
              <span className="text-xs font-mono text-emerald-400 font-bold">0 Octet alloué (Primitif)</span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs font-mono">
              <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3">
                <div className="text-slate-400 text-[11px]">Version Boxée</div>
                <div className="text-base font-bold text-rose-400 mt-0.5">{primProfile.boxedInterface}</div>
                <div className="text-[11px] text-slate-500 mt-1">{primProfile.boxedAllocationBytes} octets par appel</div>
              </div>
              <div className="bg-[#090D16] border border-emerald-500/30 rounded-xl p-3">
                <div className="text-slate-400 text-[11px]">Version Primitive</div>
                <div className="text-base font-bold text-emerald-400 mt-0.5">{primProfile.primitiveInterface}</div>
                <div className="text-[11px] text-emerald-300 mt-1">{primProfile.primitiveAllocationBytes} octets (stack/register)</div>
              </div>
            </div>

            <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3.5 font-mono text-xs text-amber-300">
              <div className="text-slate-400 text-[11px] mb-1">Signature JVM :</div>
              {primProfile.jvmSignature}
            </div>

            <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3.5 text-xs text-slate-300 leading-relaxed">
              <span className="text-amber-400 font-semibold">Bilan performance : </span>
              {primProfile.explanation}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
