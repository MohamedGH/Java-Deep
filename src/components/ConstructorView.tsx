import React, { useState } from 'react';
import { useJavaStore } from '../store/useJavaStore';
import { getCompactMetrics } from '../utils/compactEngine';
import {
  ConstructorModelId,
  simulateConstructorLifecycle,
  simulatePolymorphicPrologueTrap,
  evaluateJmmFinalFreeze
} from '../utils/constructorEngine';
import {
  Layers,
  ShieldCheck,
  AlertTriangle,
  Cpu,
  CheckCircle2,
  XCircle,
  GitBranch,
  Lock
} from 'lucide-react';

type ConstructorTab = 'lifecycle' | 'polytrap' | 'jmm' | 'comparison';

export const ConstructorView: React.FC = () => {
  const { language, addError, isCompactMode } = useJavaStore();
  const density = getCompactMetrics(isCompactMode);

  const [activeTab, setActiveTab] = useState<ConstructorTab>('lifecycle');
  const [modelId, setModelId] = useState<ConstructorModelId>('flexible_jep513');
  const [validInput, setValidInput] = useState<boolean>(true);
  const [callOverrideInSuper, setCallOverrideInSuper] = useState<boolean>(true);
  const [hasFinalFields, setHasFinalFields] = useState<boolean>(true);
  const [leakedThis, setLeakedThis] = useState<boolean>(false);

  const sim = simulateConstructorLifecycle(modelId, validInput);
  const polyTrap = simulatePolymorphicPrologueTrap(callOverrideInSuper);
  const jmmEval = evaluateJmmFinalFreeze(hasFinalFields, leakedThis);

  const handleToggleInput = (nextValid: boolean) => {
    setValidInput(nextValid);
    if (!nextValid) {
      const msg =
        modelId === 'c_abi_frame'
          ? language === 'fr'
            ? 'Prologue ABI C : garde amount < 0 déclenchée, saut vers épilogue avec retour NULL.'
            : 'C ABI Prologue: amount < 0 guard triggered, jumping to epilogue returning NULL.'
          : language === 'fr'
          ? `Échec d'invariant (${sim.failurePhase ?? 'PROLOGUE'}) : IllegalArgumentException levée avant l'épilogue.`
          : 'Invariant violation: IllegalArgumentException thrown before constructor epilogue.';
      addError(msg);
    }
  };

  const handleToggleLeak = (leak: boolean) => {
    setLeakedThis(leak);
    if (leak) {
      addError(
        language === 'fr'
          ? "Fuite de 'this' dans le constructeur : la référence s'échappe avant l'épilogue JMM StoreStore !"
          : "'this' escaped constructor prior to JMM StoreStore epilogue fence!"
      );
    }
  };

  return (
    <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${density.pageSpacing}`}>
      {/* Header */}
      <section
        className={`bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.sectionPadding} ${
          isCompactMode ? 'space-y-3' : 'space-y-5'
        }`}
      >
        <div className="space-y-1.5 max-w-3xl">
          <div className="text-xs font-semibold text-amber-400">
            &lt;init&gt; · JEP 513 · Record Compact · JMM Freeze · x86-64 ABI
          </div>
          <h1
            className={`${
              isCompactMode ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
            } font-extrabold text-white tracking-tight text-balance`}
          >
            {language === 'fr'
              ? 'Constructeur : Prologue, Corps & Épilogue'
              : 'Constructor: Prologue, Body & Epilogue'}
          </h1>
          {!isCompactMode && (
            <p className="text-sm text-slate-300 leading-relaxed">
              {language === 'fr'
                ? 'Explorez ce que javac et la JVM injectent avant (Prologue : super(), initialiseurs inline, pré-super JEP 513) et après le code utilisateur (Épilogue : assignation Record, barrière mémoire final StoreStore et return), en comparaison avec le prologue/épilogue de pile en C.'
                : 'Inspect what javac and the JVM inject before (Prologue: super(), inline initializers, JEP 513 pre-super) and after user code (Epilogue: Record fields, JMM final StoreStore freeze fence, and return) compared against C x86-64 ABI stack frames.'}
            </p>
          )}
        </div>

        {/* Segmented Tab Bar */}
        <div className="flex flex-wrap gap-1.5 pt-3 border-t border-slate-800/90">
          {[
            {
              id: 'lifecycle' as const,
              fr: 'Prologue / Corps / Épilogue',
              en: 'Prologue / Body / Epilogue',
              icon: <Layers className="w-4 h-4 shrink-0" />
            },
            {
              id: 'polytrap' as const,
              fr: 'Piège Polymorphe en Prologue',
              en: 'Polymorphic Prologue Trap',
              icon: <AlertTriangle className="w-4 h-4 shrink-0" />
            },
            {
              id: 'jmm' as const,
              fr: 'Épilogue JMM (final Freeze)',
              en: 'JMM Epilogue (final Freeze)',
              icon: <Lock className="w-4 h-4 shrink-0" />
            },
            {
              id: 'comparison' as const,
              fr: 'Java vs Record vs C ABI',
              en: 'Java vs Record vs C ABI',
              icon: <GitBranch className="w-4 h-4 shrink-0" />
            }
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[44px] sm:min-h-[38px] flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                  active
                    ? 'bg-amber-500 text-slate-950 border-amber-500 font-bold'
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

      {/* TAB 1: Lifecycle Prologue -> Body -> Epilogue */}
      {activeTab === 'lifecycle' && (
        <div className={`grid grid-cols-1 lg:grid-cols-12 items-start ${density.gridGap}`}>
          {/* Left Control & Code Stage */}
          <div
            className={`lg:col-span-5 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}
          >
            <div>
              <div className="text-xs font-semibold text-slate-400 mb-2">
                {language === 'fr' ? '1. Modèle de construction' : '1. Constructor Model'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(
                  [
                    { id: 'classic_java', fr: 'Java Classique (<init>)', en: 'Classic Java (<init>)' },
                    { id: 'flexible_jep513', fr: 'JEP 513 Pré-super()', en: 'JEP 513 Pre-super()' },
                    { id: 'record_compact', fr: 'Record Compact', en: 'Record Compact' },
                    { id: 'c_abi_frame', fr: 'C / x86-64 ABI Frame', en: 'C / x86-64 ABI Frame' }
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setModelId(item.id)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold border transition-colors text-left ${
                      modelId === item.id
                        ? 'bg-amber-500 text-slate-950 border-amber-500 font-bold'
                        : 'bg-[#090D16] text-slate-300 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    {language === 'fr' ? item.fr : item.en}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-400 mb-2">
                {language === 'fr' ? '2. Validation des arguments' : '2. Input Validation Scenario'}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleToggleInput(true)}
                  className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold border transition-colors flex items-center justify-center gap-1.5 ${
                    validInput
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                      : 'bg-[#090D16] border-slate-800 text-slate-400'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{language === 'fr' ? 'Valide' : 'Valid'}</span>
                </button>
                <button
                  onClick={() => handleToggleInput(false)}
                  className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold border transition-colors flex items-center justify-center gap-1.5 ${
                    !validInput
                      ? 'bg-red-500/15 border-red-500/50 text-red-300'
                      : 'bg-[#090D16] border-slate-800 text-slate-400'
                  }`}
                >
                  <XCircle className="w-4 h-4 shrink-0" />
                  <span>{language === 'fr' ? 'Invalide (Fail)' : 'Invalid (Fail)'}</span>
                </button>
              </div>
            </div>

            <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3.5 font-mono text-xs text-slate-200 overflow-x-auto">
              <pre>{sim.codeSnippet}</pre>
            </div>

            <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3.5 text-xs text-slate-300">
              <span className="font-semibold text-amber-400">JMM / ABI : </span>
              {sim.jmmBarrier[language]}
            </div>
          </div>

          {/* Right Phase Stepper Breakdown */}
          <div
            className={`lg:col-span-7 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-3.5`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <h2 className="text-sm sm:text-base font-bold text-white">{sim.title[language]}</h2>
              <span
                className={`text-xs font-semibold flex items-center gap-1.5 ${
                  sim.accepted ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {sim.accepted ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{language === 'fr' ? 'Instance publiée' : 'Instance published'}</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4" />
                    <span>
                      {language === 'fr'
                        ? `Avorté (${sim.failurePhase})`
                        : `Aborted (${sim.failurePhase})`}
                    </span>
                  </>
                )}
              </span>
            </div>

            {sim.failureMessage && (
              <div className="bg-red-500/10 border border-red-500/40 rounded-xl p-3.5 text-xs text-red-200 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>{sim.failureMessage[language]}</span>
              </div>
            )}

            <div className="space-y-2.5">
              {sim.steps.map((step, idx) => {
                const badgeColors =
                  step.status === 'blocked'
                    ? 'border-red-500/40 bg-red-950/20'
                    : step.status === 'warning'
                    ? 'border-amber-500/40 bg-amber-950/15'
                    : 'border-slate-800 bg-[#090D16]';

                return (
                  <div
                    key={idx}
                    className={`rounded-xl border ${
                      isCompactMode ? 'p-3' : 'p-4'
                    } ${badgeColors} space-y-1.5`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-bold text-white">
                        {step.title[language]}
                      </span>
                      <span className="text-[11px] font-mono text-amber-400 font-semibold">
                        {step.phase}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{step.detail[language]}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 font-mono text-[11px]">
                      <div className="bg-[#0F1623] border border-slate-800/80 rounded-lg px-2.5 py-1.5 text-sky-300 truncate">
                        {step.bytecodeOrAsm}
                      </div>
                      <div className="bg-[#0F1623] border border-slate-800/80 rounded-lg px-2.5 py-1.5 text-emerald-300 truncate">
                        {step.memorySnapshot}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Polymorphic Dispatch Trap during Prologue */}
      {activeTab === 'polytrap' && (
        <div className={`grid grid-cols-1 lg:grid-cols-12 items-start ${density.gridGap}`}>
          <div
            className={`lg:col-span-5 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}
          >
            <h2 className="text-sm sm:text-base font-bold text-white">
              {language === 'fr'
                ? 'Pourquoi Parent() voit limit == 0 chez Child ?'
                : 'Why does Parent() see limit == 0 in Child?'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                onClick={() => setCallOverrideInSuper(true)}
                className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  callOverrideInSuper
                    ? 'bg-red-500/20 border-red-500/50 text-red-200 font-bold'
                    : 'bg-[#090D16] border-slate-800 text-slate-400'
                }`}
              >
                {language === 'fr' ? 'Appel polymorphique (Bug)' : 'Overridable call (Bug)'}
              </button>
              <button
                onClick={() => setCallOverrideInSuper(false)}
                className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  !callOverrideInSuper
                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200 font-bold'
                    : 'bg-[#090D16] border-slate-800 text-slate-400'
                }`}
              >
                {language === 'fr' ? 'Paramètre / final (Sûr)' : 'Param / final (Safe)'}
              </button>
            </div>

            <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3.5 font-mono text-xs text-slate-200 overflow-x-auto">
              <pre>{`class Parent {
    Parent() { configure(); } // invokevirtual !
    void configure() {}
}
class Child extends Parent {
    private int limit = 42; // injecté APRÈS super() !
    @Override void configure() {
        System.out.println("limit = " + limit); // 0 !!
    }
}`}</pre>
            </div>

            <div className="bg-[#090D16] border border-slate-800 rounded-xl p-3.5 text-xs text-slate-300 leading-relaxed">
              {polyTrap.explanation[language]}
            </div>
          </div>

          <div
            className={`lg:col-span-7 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <span className="text-sm font-bold text-white">
                {language === 'fr' ? 'Trace d’exécution <init>' : '<init> Execution Trace'}
              </span>
              <span
                className={`text-xs font-mono font-semibold ${
                  callOverrideInSuper ? 'text-red-400' : 'text-emerald-400'
                }`}
              >
                {language === 'fr' ? 'Observé dans super() :' : 'Observed in super():'}{' '}
                {polyTrap.observedChildFieldInSuper}
              </span>
            </div>

            <div className="space-y-2.5">
              {polyTrap.executionOrder.map((row) => (
                <div
                  key={row.step}
                  className="bg-[#090D16] border border-slate-800 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="space-y-0.5">
                    <div className="text-xs font-mono text-amber-400 font-semibold tabular-nums">
                      #{row.step} · {row.actor}
                    </div>
                    <div className="text-xs sm:text-sm text-slate-200">{row.action[language]}</div>
                  </div>
                  <div className="font-mono text-xs text-sky-300 shrink-0 tabular-nums">
                    {row.fieldValue}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: JMM Final Field Freeze Epilogue */}
      {activeTab === 'jmm' && (
        <div className={`grid grid-cols-1 lg:grid-cols-12 items-start ${density.gridGap}`}>
          <div
            className={`lg:col-span-5 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}
          >
            <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                {language === 'fr'
                  ? 'Épilogue JMM & Barrière StoreStore (JLS §17.5)'
                  : 'JMM Epilogue & StoreStore Freeze Barrier'}
              </span>
            </h2>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-400">
                  {language === 'fr' ? 'Champs de la classe' : 'Class fields'}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setHasFinalFields(true)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold border ${
                      hasFinalFields
                        ? 'bg-amber-500 text-slate-950 border-amber-500 font-bold'
                        : 'bg-[#090D16] border-slate-800 text-slate-300'
                    }`}
                  >
                    private final
                  </button>
                  <button
                    onClick={() => setHasFinalFields(false)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold border ${
                      !hasFinalFields
                        ? 'bg-amber-500 text-slate-950 border-amber-500 font-bold'
                        : 'bg-[#090D16] border-slate-800 text-slate-300'
                    }`}
                  >
                    mutable (non-final)
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-400">
                  {language === 'fr' ? 'Publication de la référence' : 'Reference publication'}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleToggleLeak(false)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold border ${
                      !leakedThis
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300 font-bold'
                        : 'bg-[#090D16] border-slate-800 text-slate-300'
                    }`}
                  >
                    {language === 'fr' ? 'Après épilogue' : 'After epilogue'}
                  </button>
                  <button
                    onClick={() => handleToggleLeak(true)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold border ${
                      leakedThis
                        ? 'bg-red-500/15 border-red-500/50 text-red-300 font-bold'
                        : 'bg-[#090D16] border-slate-800 text-slate-300'
                    }`}
                  >
                    {language === 'fr' ? "Fuite de 'this'" : "'this' escape"}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div
            className={`lg:col-span-7 bg-[#0F1623] border border-slate-800/90 rounded-2xl ${density.cardPadding} space-y-4`}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="text-sm font-bold text-white">
                {language === 'fr' ? 'Verdict Java Memory Model' : 'Java Memory Model Verdict'}
              </span>
              <span
                className={`text-xs font-mono font-bold ${
                  jmmEval.safePublication ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {jmmEval.riskLevel}
              </span>
            </div>

            <div
              className={`rounded-xl border p-4 text-xs sm:text-sm leading-relaxed ${
                jmmEval.safePublication
                  ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
                  : 'bg-red-500/10 border-red-500/40 text-red-200'
              }`}
            >
              {jmmEval.verdict[language]}
            </div>

            <div className="bg-[#090D16] border border-slate-800 rounded-xl p-4 space-y-1.5">
              <div className="text-xs font-semibold text-amber-400 flex items-center gap-1.5">
                <Cpu className="w-4 h-4" />
                <span>{language === 'fr' ? 'Effet CPU / JIT' : 'CPU / JIT Effect'}</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300">{jmmEval.hardwareEffect[language]}</p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Matrix comparison Java vs JEP 513 vs Record vs C */}
      {activeTab === 'comparison' && (
        <section className="bg-[#0F1623] border border-slate-800/90 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="bg-[#0B101B] border-b border-slate-800 text-slate-300">
                  <th className="p-4 font-bold">{language === 'fr' ? 'Phase / Mécanisme' : 'Phase / Mechanism'}</th>
                  <th className="p-4 font-bold text-amber-400">Java &lt;init&gt;</th>
                  <th className="p-4 font-bold text-sky-400">Java 25 (JEP 513)</th>
                  <th className="p-4 font-bold text-emerald-400">Record Compact</th>
                  <th className="p-4 font-bold text-slate-300">C / x86-64 ABI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-slate-300">
                <tr>
                  <td className="p-4 font-semibold text-white">Prologue</td>
                  <td className="p-4">super() ou this() obligatoire en ligne 1</td>
                  <td className="p-4">Validation/calcul autorisés AVANT super() (sans this)</td>
                  <td className="p-4">Code utilisateur = prologue pur sur paramètres</td>
                  <td className="p-4 font-mono text-xs">push rbp; mov rbp, rsp; sub rsp, N</td>
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-white">Initialisation mémoire</td>
                  <td className="p-4">Zero-fill automatique + champs inline après super()</td>
                  <td className="p-4">Zero-fill + champs inline juste après super()</td>
                  <td className="p-4">Zero-fill + champs private final</td>
                  <td className="p-4">Manuelle (malloc non nulled / memset)</td>
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-white">Épilogue</td>
                  <td className="p-4">Barrière JMM final StoreStore + return</td>
                  <td className="p-4">Barrière JMM final StoreStore + return</td>
                  <td className="p-4">this.x = x générés par javac + StoreStore + return</td>
                  <td className="p-4 font-mono text-xs">mov rsp, rbp; pop rbp; ret</td>
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-white">Désérialisation</td>
                  <td className="p-4">Contourne &lt;init&gt; (ObjectInputStream)</td>
                  <td className="p-4">Contourne &lt;init&gt; (ObjectInputStream)</td>
                  <td className="p-4">Passe OBLIGATOIREMENT par le constructeur</td>
                  <td className="p-4">Copie binaire brute (memcpy)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
