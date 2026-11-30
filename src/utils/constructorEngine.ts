export type ConstructorModelId =
  | 'classic_java'
  | 'flexible_jep513'
  | 'record_compact'
  | 'c_abi_frame';

export type ConstructorPhaseKind = 'ALLOC' | 'PROLOGUE' | 'BODY' | 'EPILOGUE';

export interface ConstructorPhaseStep {
  phase: ConstructorPhaseKind;
  title: { fr: string; en: string };
  detail: { fr: string; en: string };
  memorySnapshot: string;
  bytecodeOrAsm: string;
  status: 'ok' | 'blocked' | 'warning';
}

export interface ConstructorLifecycleSimulation {
  modelId: ConstructorModelId;
  title: { fr: string; en: string };
  codeSnippet: string;
  accepted: boolean;
  failurePhase: ConstructorPhaseKind | null;
  failureMessage: { fr: string; en: string } | null;
  steps: ConstructorPhaseStep[];
  jmmBarrier: { fr: string; en: string };
}

export interface PolymorphicTrapSimulation {
  callOverrideInSuper: boolean;
  observedChildFieldInSuper: string;
  finalChildFieldAfterInit: string;
  executionOrder: Array<{
    step: number;
    actor: string;
    action: { fr: string; en: string };
    fieldValue: string;
  }>;
  explanation: { fr: string; en: string };
}

export interface JmmFreezeEvaluation {
  safePublication: boolean;
  barrierActive: boolean;
  riskLevel: 'SAFE' | 'RACE_CONDITION';
  verdict: { fr: string; en: string };
  hardwareEffect: { fr: string; en: string };
}

/**
 * Pure simulation of Constructor Prologue, Body, and Epilogue across Java, JEP 513, Records, and C/x86-64 ABI.
 */
export const simulateConstructorLifecycle = (
  modelId: ConstructorModelId,
  validInput: boolean
): ConstructorLifecycleSimulation => {
  switch (modelId) {
    case 'classic_java':
      return {
        modelId,
        title: {
          fr: 'Java Classique (<init> pré-Java 22)',
          en: 'Classic Java (<init> pre-Java 22)'
        },
        codeSnippet: `class Account extends BaseEntity {
    private final int initialLimit = 100; // injecté après super()
    private final String iban;

    public Account(String iban) {
        super(iban); // Obligatoire en ligne 1 (Prologue parent)
        if (iban == null || iban.isBlank()) throw new IllegalArgumentException();
        this.iban = iban;
    }
}`,
        accepted: validInput,
        failurePhase: validInput ? null : 'BODY',
        failureMessage: validInput
          ? null
          : {
              fr: 'Exception levée dans le CORPS après super() : BaseEntity.<init>() a déjà été exécuté inutilement !',
              en: 'Exception thrown in BODY after super(): BaseEntity.<init>() already ran unnecessarily!'
            },
        jmmBarrier: {
          fr: 'Épilogue <init> : barrière StoreStore (Freeze des champs final avant retour).',
          en: '<init> Epilogue: JMM StoreStore Freeze barrier on final fields before return.'
        },
        steps: [
          {
            phase: 'ALLOC',
            title: { fr: '1. Allocation & Zero-fill (appelant)', en: '1. Heap Allocation & Zero-fill' },
            detail: {
              fr: "L'instruction `new` alloue l'objet sur le Tas et met tous les champs à zéro (0 / null) avant d'entrer dans <init>.",
              en: 'The `new` opcode allocates Heap memory and zero-fills all fields prior to invoking <init>.'
            },
            memorySnapshot: 'Heap @0x4A10 { initialLimit=0, iban=null }',
            bytecodeOrAsm: 'new #2 <Account> ; dup',
            status: 'ok'
          },
          {
            phase: 'PROLOGUE',
            title: { fr: '2. Prologue : super() + Champs inline', en: '2. Prologue: super() + Inline Fields' },
            detail: {
              fr: 'javac impose super(iban) en premier, puis injecte automatiquement les initialiseurs inline (`initialLimit = 100`) et blocs `{ ... }`.',
              en: 'javac enforces super(iban) first, then injects inline field initializers (`initialLimit = 100`) and `{ ... }` blocks.'
            },
            memorySnapshot: validInput
              ? 'Parent initialisé -> initialLimit = 100'
              : 'Parent BaseEntity initialisé inutilement malgré iban invalide !',
            bytecodeOrAsm: 'aload_0 ; aload_1 ; invokespecial BaseEntity.<init>',
            status: validInput ? 'ok' : 'warning'
          },
          {
            phase: 'BODY',
            title: { fr: '3. Corps du constructeur', en: '3. Constructor Body' },
            detail: {
              fr: validInput
                ? 'Validation de iban réussie et écriture de `this.iban` via `putfield`.'
                : 'La validation échoue tardivement : IllegalArgumentException interrompt <init> après le travail du parent.',
              en: validInput
                ? 'IBAN check passes and writes `this.iban` via `putfield`.'
                : 'Late validation throws IllegalArgumentException after parent initialization already completed.'
            },
            memorySnapshot: validInput ? 'this.iban = "FR76..." (putfield)' : 'ATHROW IllegalArgumentException',
            bytecodeOrAsm: validInput ? 'putfield Account.iban' : 'athrow',
            status: validInput ? 'ok' : 'blocked'
          },
          {
            phase: 'EPILOGUE',
            title: { fr: '4. Épilogue : Freeze final + return', en: '4. Epilogue: final Freeze + return' },
            detail: {
              fr: validInput
                ? 'La JVM insère une barrière mémoire StoreStore garantissant la visibilité des champs `final` aux autres threads, puis exécute `return`.'
                : 'Épilogue non atteint (cadre dépilé par exception, instance livrée au GC).',
              en: validInput
                ? 'JVM emits StoreStore freeze barrier ensuring thread-safe visibility of `final` fields, then returns.'
                : 'Epilogue skipped due to exception unwind; partial Heap object becomes GC garbage.'
            },
            memorySnapshot: validInput ? 'JMM Freeze barrier -> Référence publiée' : 'Stack frame unwound',
            bytecodeOrAsm: validInput ? '[StoreStore] ; return' : 'unwind',
            status: validInput ? 'ok' : 'blocked'
          }
        ]
      };

    case 'flexible_jep513':
      return {
        modelId,
        title: {
          fr: 'Prologue pré-super() (Java 22-25 JEP 513)',
          en: 'Flexible Prologue before super() (JEP 513)'
        },
        codeSnippet: `class Account extends BaseEntity {
    private final String normalizedIban;

    public Account(String rawIban) {
        // PROLOGUE pré-super() : validation fail-fast sans accès à 'this'
        if (rawIban == null || rawIban.isBlank()) throw new IllegalArgumentException();
        String clean = rawIban.trim().toUpperCase();
        super(clean); // Appel parent uniquement si prologue valide !
        this.normalizedIban = clean;
    }
}`,
        accepted: validInput,
        failurePhase: validInput ? null : 'PROLOGUE',
        failureMessage: validInput
          ? null
          : {
              fr: 'Fail-fast dans le PROLOGUE : exception levée AVANT super() — BaseEntity.<init>() n’est jamais appelé.',
              en: 'Fail-fast in PROLOGUE: exception thrown BEFORE super() — BaseEntity.<init>() is never invoked.'
            },
        jmmBarrier: {
          fr: 'Épilogue <init> : `clean` passé au parent, `normalizedIban` gelé par barrière final.',
          en: '<init> Epilogue: parent already initialized with normalized arg; `normalizedIban` frozen.'
        },
        steps: [
          {
            phase: 'ALLOC',
            title: { fr: '1. Allocation & Référence larvale', en: '1. Allocation & Larval Reference' },
            detail: {
              fr: 'this existe sur la pile locale 0 en état « non initialisé » (`uninitializedThis`). javac interdit toute lecture de champ ou appel sur this.',
              en: '`this` sits in slot 0 as `uninitializedThis`. javac forbids reading fields or calling methods on `this` yet.'
            },
            memorySnapshot: 'Slot 0 = uninitializedThis (@0x4A10)',
            bytecodeOrAsm: 'new #2 <Account> ; dup',
            status: 'ok'
          },
          {
            phase: 'PROLOGUE',
            title: { fr: '2. Prologue explicite avant super()', en: '2. Explicit Prologue before super()' },
            detail: {
              fr: validInput
                ? 'Validation + normalisation de `rawIban` en `clean` AVANT même d’invoquer le constructeur parent.'
                : 'Validation échoue immédiatement dans le prologue : `super()` est court-circuité !',
              en: validInput
                ? 'Validates and normalizes `rawIban` into `clean` BEFORE calling superclass constructor.'
                : 'Validation fails fast in prologue: `super()` invocation is avoided completely!'
            },
            memorySnapshot: validInput ? 'clean = "FR76..." -> super(clean)' : 'ATHROW avant invokespecial super()',
            bytecodeOrAsm: validInput
              ? 'invokevirtual String.trim ; invokespecial BaseEntity.<init>'
              : 'athrow (before invokespecial)',
            status: validInput ? 'ok' : 'blocked'
          },
          {
            phase: 'BODY',
            title: { fr: '3. Épilogue d’initialisation post-super', en: '3. Post-super Body' },
            detail: {
              fr: validInput
                ? 'this est désormais initialisé ; écriture sûre de `this.normalizedIban = clean`.'
                : 'Non atteint : l’exception a déjà interrompu le prologue.',
              en: validInput
                ? '`this` is now initialized; safely writes `this.normalizedIban = clean`.'
                : 'Skipped: prologue aborted prior to super().'
            },
            memorySnapshot: validInput ? 'this.normalizedIban = clean' : 'Skipped',
            bytecodeOrAsm: validInput ? 'putfield Account.normalizedIban' : 'unreachable',
            status: validInput ? 'ok' : 'blocked'
          },
          {
            phase: 'EPILOGUE',
            title: { fr: '4. Épilogue : Gel JMM & return', en: '4. Epilogue: JMM Freeze & return' },
            detail: {
              fr: validInput
                ? 'Barrière mémoire StoreStore appliquée aux champs final + retour vers l’appelant.'
                : 'Aucun constructeur parent n’a eu à être déroulé ni nettoyé.',
              en: validInput
                ? 'StoreStore memory fence applied to final fields + return to caller.'
                : 'No parent constructor work wasted or rolled back.'
            },
            memorySnapshot: validInput ? 'JMM Freeze -> Instance complète' : 'Clean early abort',
            bytecodeOrAsm: validInput ? '[StoreStore] ; return' : 'unwind',
            status: validInput ? 'ok' : 'blocked'
          }
        ]
      };

    case 'record_compact':
      return {
        modelId,
        title: {
          fr: 'Record Constructeur Compact (Java 16+)',
          en: 'Java Record Compact Constructor'
        },
        codeSnippet: `public record Money(long cents, String currency) {
    // Constructeur Compact : code utilisateur = PROLOGUE pur
    public Money {
        if (cents < 0) throw new IllegalArgumentException();
        currency = currency.trim().toUpperCase();
        // ÉPILOGUE généré par javac : this.cents = cents; this.currency = currency;
    }
}`,
        accepted: validInput,
        failurePhase: validInput ? null : 'PROLOGUE',
        failureMessage: validInput
          ? null
          : {
              fr: 'Prologue compact rejeté (cents < 0) : aucune affectation de champ ni évasion unsafe possible.',
              en: 'Compact prologue rejected (cents < 0): no field assignment executed.'
            },
        jmmBarrier: {
          fr: 'Spécification Java 16+ : même la désérialisation passe obligatoirement par ce prologue + épilogue.',
          en: 'Java 16+ spec: even deserialization strictly executes this compact prologue + epilogue.'
        },
        steps: [
          {
            phase: 'ALLOC',
            title: { fr: '1. Allocation & super Record.<init>', en: '1. Allocation & Record.<init>' },
            detail: {
              fr: 'javac génère automatiquement `super()` sur java.lang.Record avant le bloc compact.',
              en: 'javac implicitly emits java.lang.Record.<init>() before the compact body.'
            },
            memorySnapshot: 'Params stack: cents, currency',
            bytecodeOrAsm: 'aload_0 ; invokespecial java/lang/Record.<init>',
            status: 'ok'
          },
          {
            phase: 'PROLOGUE',
            title: { fr: '2. Prologue utilisateur (sans this.field)', en: '2. User Prologue (mutates params only)' },
            detail: {
              fr: validInput
                ? 'Validation des invariants et réassignation des paramètres locaux (`currency = ...`) avant écriture dans le Tas.'
                : 'Invariant violé : IllegalArgumentException levée avant toute écriture de champ sur le Tas.',
              en: validInput
                ? 'Validates invariants and normalizes local parameters before any Heap write.'
                : 'Invariant failed: throws IllegalArgumentException prior to any Heap putfield.'
            },
            memorySnapshot: validInput ? 'currency -> "EUR" (local slot)' : 'ATHROW IllegalArgumentException',
            bytecodeOrAsm: validInput ? 'invokevirtual String.toUpperCase ; astore_3' : 'athrow',
            status: validInput ? 'ok' : 'blocked'
          },
          {
            phase: 'BODY',
            title: { fr: '3. Épilogue synthétisé par javac', en: '3. javac-Synthesized Field Assignments' },
            detail: {
              fr: validInput
                ? 'À la toute fin du bloc compact, javac injecte `this.cents = cents; this.currency = currency;` sur les champs `private final`.'
                : 'Non exécuté suite à l’exception du prologue.',
              en: validInput
                ? 'At the end of the compact block, javac injects `this.cents = cents; this.currency = currency;` onto `private final` fields.'
                : 'Skipped due to prologue exception.'
            },
            memorySnapshot: validInput ? 'putfield cents + putfield currency' : 'Unassigned',
            bytecodeOrAsm: validInput ? 'putfield Money.cents ; putfield Money.currency' : 'unreachable',
            status: validInput ? 'ok' : 'blocked'
          },
          {
            phase: 'EPILOGUE',
            title: { fr: '4. Gel JMM final & return', en: '4. JMM Final Freeze & return' },
            detail: {
              fr: validInput
                ? 'Immutabilité structurelle verrouillée (pas de setters, champs final gelés avant retour).'
                : 'Objet rejeté avant publication.',
              en: validInput
                ? 'Structural immutability sealed (all final fields frozen before return).'
                : 'Object aborted prior to publication.'
            },
            memorySnapshot: validInput ? 'Money[cents=500, currency=EUR]' : 'Aborted',
            bytecodeOrAsm: validInput ? '[StoreStore] ; return' : 'unwind',
            status: validInput ? 'ok' : 'blocked'
          }
        ]
      };

    case 'c_abi_frame':
      return {
        modelId,
        title: {
          fr: 'Prologue & Épilogue C / x86-64 ABI',
          en: 'C / x86-64 ABI Stack Frame Prologue & Epilogue'
        },
        codeSnippet: `struct Account* create_account(double amount) {
    // PROLOGUE ABI x86-64 : push rbp ; mov rbp, rsp ; sub rsp, 32
    if (amount < 0) return NULL; // Pas de constructeur automatique
    struct Account* acc = malloc(sizeof(struct Account));
    acc->balance = amount; // Si un champ est oublié = données aléatoires !
    return acc;
    // ÉPILOGUE ABI x86-64 : mov rsp, rbp ; pop rbp ; ret
}`,
        accepted: validInput,
        failurePhase: validInput ? null : 'BODY',
        failureMessage: validInput
          ? null
          : {
              fr: 'Pointeur NULL retourné : l’appelant doit vérifier manuellement `if (!acc)` (aucune exception JVM).',
              en: 'NULL returned: caller must manually check `if (!acc)` (no JVM exception unwind).'
            },
        jmmBarrier: {
          fr: 'Pas de barrière JMM `final` automatique en C : la visibilité multi-cœur exige `_Atomic` ou `pthread_mutex`.',
          en: 'No automatic JMM `final` freeze in C: multi-thread visibility requires atomics or memory fences.'
        },
        steps: [
          {
            phase: 'PROLOGUE',
            title: { fr: '1. Prologue ABI (Cadre Pile CPU)', en: '1. ABI Prologue (CPU Stack Frame)' },
            detail: {
              fr: 'Sauvegarde l’ancien pointeur de base (`push rbp`), fixe `rbp = rsp`, et réserve N octets de variables locales sur la pile.',
              en: 'Saves caller base pointer (`push rbp`), sets `rbp = rsp`, and reserves local stack space (`sub rsp, N`).'
            },
            memorySnapshot: 'RBP sauvegardé ; RSP décrémenté de 32 octets',
            bytecodeOrAsm: 'push rbp ; mov rbp, rsp ; sub rsp, 32',
            status: 'ok'
          },
          {
            phase: 'ALLOC',
            title: { fr: '2. Allocation Tas manuelle (malloc)', en: '2. Manual Heap Allocation (malloc)' },
            detail: {
              fr: validInput
                ? '`malloc` retourne un bloc mémoire NON mis à zéro (valeurs résiduelles possibles sans `calloc`).'
                : 'Condition d’erreur : branche directe vers l’épilogue en retournant `NULL` dans RAX.',
              en: validInput
                ? '`malloc` returns UNINITIALIZED raw memory (unlike JVM zero-fill).'
                : 'Guard fails: jumps directly to function epilogue returning `NULL` in RAX.'
            },
            memorySnapshot: validInput ? 'RAX = ptr brut (non nulled)' : 'RAX = 0x0 (NULL)',
            bytecodeOrAsm: validInput ? 'call malloc@PLT' : 'xor eax, eax ; jmp .epilogue',
            status: validInput ? 'warning' : 'blocked'
          },
          {
            phase: 'BODY',
            title: { fr: '3. Initialisation manuelle des champs', en: '3. Manual Struct Field Writes' },
            detail: {
              fr: validInput
                ? 'Écriture explicite `acc->balance = amount`. Aucun `super()` ni bloc `{}` automatique.'
                : 'Corps ignoré.',
              en: validInput
                ? 'Explicit `acc->balance = amount`. No automatic `super()` or field defaults.'
                : 'Skipped.'
            },
            memorySnapshot: validInput ? '*(RAX + offset) = amount' : 'Skipped',
            bytecodeOrAsm: validInput ? 'movsd [rax], xmm0' : 'nop',
            status: validInput ? 'ok' : 'blocked'
          },
          {
            phase: 'EPILOGUE',
            title: { fr: '4. Épilogue ABI (Restauration RSP/RBP & ret)', en: '4. ABI Epilogue (Restore Stack & ret)' },
            detail: {
              fr: 'Restaure `rsp = rbp`, dépile `rbp`, et revient à l’adresse de retour via `ret` (RAX porte le pointeur ou NULL).',
              en: 'Restores `rsp = rbp`, pops caller `rbp`, and jumps to return address (`ret`).'
            },
            memorySnapshot: 'RSP/RBP restaurés -> RAX retourné',
            bytecodeOrAsm: 'mov rsp, rbp ; pop rbp ; ret',
            status: validInput ? 'ok' : 'warning'
          }
        ]
      };
  }
};

/**
 * Pure simulator illustrating the Polymorphic Dispatch Trap inside a parent constructor prologue.
 */
export const simulatePolymorphicPrologueTrap = (
  callOverrideInSuper: boolean
): PolymorphicTrapSimulation => {
  if (callOverrideInSuper) {
    return {
      callOverrideInSuper: true,
      observedChildFieldInSuper: '0 (NON INITIALISÉ !)',
      finalChildFieldAfterInit: '42',
      executionOrder: [
        {
          step: 1,
          actor: 'JVM new Child()',
          action: {
            fr: 'Allocation Tas et mise à zéro (zero-fill) : limit = 0.',
            en: 'Heap allocation and zero-fill: limit = 0.'
          },
          fieldValue: 'limit = 0'
        },
        {
          step: 2,
          actor: 'Child.<init> [Prologue]',
          action: {
            fr: 'Exécute `invokespecial Parent.<init>()` AVANT d’assigner `limit = 42`.',
            en: 'Executes `invokespecial Parent.<init>()` BEFORE running `limit = 42`.'
          },
          fieldValue: 'limit = 0'
        },
        {
          step: 3,
          actor: 'Parent.<init> -> invokevirtual configure()',
          action: {
            fr: 'La VTable pointe déjà sur Child ! Child.configure() lit `this.limit` qui vaut encore 0 !',
            en: 'VTable already resolves to Child! Child.configure() reads uninitialized `this.limit == 0`!'
          },
          fieldValue: 'Observé = 0 (BUG !)'
        },
        {
          step: 4,
          actor: 'Child.<init> [Post-super]',
          action: {
            fr: 'Trop tard : `putfield Child.limit = 42` s’exécute APRÈS le retour de super().',
            en: 'Too late: `putfield Child.limit = 42` runs AFTER super() returned.'
          },
          fieldValue: 'limit = 42'
        }
      ],
      explanation: {
        fr: "Piège classique : pendant le prologue `super()` d'un enfant, l'en-tête Klass pointe déjà vers `Child`, mais les initialiseurs de `Child` (`limit = 42`) n'ont pas encore été exécutés. N'appelez jamais une méthode non-finale depuis un constructeur !",
        en: 'Classic pitfall: during `super()` in a subclass prologue, the Klass header already points to `Child`, yet `Child` inline field initializers (`limit = 42`) have NOT run yet. Never call overridable methods from a constructor!'
      }
    };
  }

  return {
    callOverrideInSuper: false,
    observedChildFieldInSuper: '42 (via méthode private/final ou param)',
    finalChildFieldAfterInit: '42',
    executionOrder: [
      {
        step: 1,
        actor: 'JVM new Child()',
        action: {
          fr: 'Allocation Tas et mise à zéro.',
          en: 'Heap allocation and zero-fill.'
        },
        fieldValue: 'limit = 0'
      },
      {
        step: 2,
        actor: 'Child.<init> -> super(42)',
        action: {
          fr: 'Passe la configuration explicitement en paramètre à `Parent(int initialLimit)`.',
          en: 'Passes configuration explicitly as a parameter to `Parent(int initialLimit)`.'
        },
        fieldValue: 'param = 42'
      },
      {
        step: 3,
        actor: 'Parent.<init> [invokespecial privateInit()]',
        action: {
          fr: 'Appelle uniquement une méthode `private` ou `final` : aucune redéfinition ne peut lire un état partiel.',
          en: 'Calls only `private` or `final` helpers: subclasses cannot observe partially initialized state.'
        },
        fieldValue: 'Observé = 42 (SÛR)'
      },
      {
        step: 4,
        actor: 'Child.<init> [Épilogue]',
        action: {
          fr: 'Initialisation complétée proprement et gel JMM final.',
          en: 'Initialization completed cleanly with JMM final freeze.'
        },
        fieldValue: 'limit = 42'
      }
    ],
    explanation: {
      fr: 'Bonne pratique : dans un constructeur, n’appelez que des méthodes `private`, `final` ou `static`, ou passez les dépendances calculées dans le prologue JEP 513 directement à `super(...)`.',
      en: 'Best practice: inside constructors, invoke only `private`, `final`, or `static` helpers, or compute arguments in a JEP 513 prologue before `super(...)`.'
    }
  };
};

/**
 * Pure JMM (JLS 17.5) evaluation of the <init> epilogue freeze barrier and `this` escape risk.
 */
export const evaluateJmmFinalFreeze = (
  hasFinalFields: boolean,
  leakedThisInConstructor: boolean
): JmmFreezeEvaluation => {
  if (leakedThisInConstructor) {
    return {
      safePublication: false,
      barrierActive: false,
      riskLevel: 'RACE_CONDITION',
      verdict: {
        fr: 'FUITE DE `this` DÉTECTÉE : un autre thread peut lire l’objet AVANT l’épilogue `<init>` (valeurs par défaut 0 / null observées !).',
        en: '`this` ESCAPE DETECTED: another thread can observe the object BEFORE `<init>` epilogue (default 0 / null visible!).'
      },
      hardwareEffect: {
        fr: 'La barrière JMM `StoreStore` ne protège plus l’objet déjà publié avant la fin du constructeur.',
        en: 'The JMM `StoreStore` freeze barrier cannot protect a reference already leaked prior to constructor return.'
      }
    };
  }

  if (hasFinalFields) {
    return {
      safePublication: true,
      barrierActive: true,
      riskLevel: 'SAFE',
      verdict: {
        fr: 'PUBLICATION SÛRE (JLS §17.5) : l’épilogue de `<init>` garantit que tous les threads verront les champs `final` initialisés.',
        en: 'SAFE PUBLICATION (JLS §17.5): `<init>` epilogue guarantees all threads see properly initialized `final` fields.'
      },
      hardwareEffect: {
        fr: 'Barrière matérielle `StoreStore` / `LoadLoad` émise à la fin de `<init>` avant le retour de référence.',
        en: 'Hardware `StoreStore` freeze fence emitted at `<init>` epilogue prior to returning object reference.'
      }
    };
  }

  return {
    safePublication: false,
    barrierActive: false,
    riskLevel: 'RACE_CONDITION',
    verdict: {
      fr: 'Champs non-`final` : sans `final`, `volatile` ou synchronisation, aucun gel JMM n’est garanti lors de l’épilogue pour une publication racy.',
      en: 'Non-`final` fields: without `final`, `volatile`, or synchronization, `<init>` epilogue omits the JMM freeze guarantee.'
    },
    hardwareEffect: {
      fr: 'Le processeur/JIT peut réordonner les écritures de champs normaux avec la publication de la référence.',
      en: 'CPU/JIT may reorder plain field stores past reference publication across threads.'
    }
  };
};
