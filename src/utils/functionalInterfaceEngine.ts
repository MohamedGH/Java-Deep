/**
 * Pure functional engine for Java Functional Interfaces & java.util.function:
 * 1. Standard library core interfaces (Predicate, Function, Consumer, Supplier, BinaryOperator)
 * 2. Method composition semantics (.and(), .or(), .negate(), .andThen(), .compose())
 * 3. SAM (Single Abstract Method) & @FunctionalInterface validation rule checker
 * 4. Primitive specializations (IntPredicate, ToLongFunction, etc.) & autoboxing heap impact
 */

export type StandardFunctionalInterfaceKind =
  | 'predicate'
  | 'function'
  | 'consumer'
  | 'supplier'
  | 'binary_operator';

export interface FunctionalInterfaceDefinition {
  kind: StandardFunctionalInterfaceKind;
  name: string;
  genericSignature: string;
  abstractMethod: string;
  defaultMethods: string[];
  description: { fr: string; en: string };
  exampleLambda: string;
}

export const CANONICAL_FUNCTIONAL_INTERFACES: ReadonlyArray<FunctionalInterfaceDefinition> = [
  {
    kind: 'predicate',
    name: 'Predicate<T>',
    genericSignature: '@FunctionalInterface public interface Predicate<T> { boolean test(T t); }',
    abstractMethod: 'boolean test(T t)',
    defaultMethods: ['and(Predicate)', 'or(Predicate)', 'negate()', 'isEqual(Object)'],
    description: {
      fr: 'Évalue une condition booléenne sur un objet de type T. Idéal pour les filtres (Stream.filter).',
      en: 'Evaluates a boolean condition on an object of type T. Ideal for filtering.'
    },
    exampleLambda: 'Predicate<String> isLong = s -> s.length() > 5;'
  },
  {
    kind: 'function',
    name: 'Function<T, R>',
    genericSignature: '@FunctionalInterface public interface Function<T, R> { R apply(T t); }',
    abstractMethod: 'R apply(T t)',
    defaultMethods: ['andThen(Function)', 'compose(Function)', 'identity()'],
    description: {
      fr: 'Transforme un objet de type T en un objet de type R. Idéal pour les projections (Stream.map).',
      en: 'Transforms an object of type T into type R. Ideal for projections.'
    },
    exampleLambda: 'Function<String, Integer> parser = s -> Integer.parseInt(s);'
  },
  {
    kind: 'consumer',
    name: 'Consumer<T>',
    genericSignature: '@FunctionalInterface public interface Consumer<T> { void accept(T t); }',
    abstractMethod: 'void accept(T t)',
    defaultMethods: ['andThen(Consumer)'],
    description: {
      fr: 'Consomme un objet de type T en effectuant une action de type effet de bord (ex: log, affichage).',
      en: 'Consumes an object of type T performing a side effect (e.g. logging, printing).'
    },
    exampleLambda: 'Consumer<String> printer = s -> System.out.println(s);'
  },
  {
    kind: 'supplier',
    name: 'Supplier<T>',
    genericSignature: '@FunctionalInterface public interface Supplier<T> { T get(); }',
    abstractMethod: 'T get()',
    defaultMethods: [],
    description: {
      fr: 'Fournit un objet de type T à la demande sans argument. Idéal pour la génération paresseuse ou les factories.',
      en: 'Supplies an object of type T on demand without arguments. Ideal for lazy generation or factories.'
    },
    exampleLambda: 'Supplier<UUID> uuidGen = () -> UUID.randomUUID();'
  },
  {
    kind: 'binary_operator',
    name: 'BinaryOperator<T>',
    genericSignature: '@FunctionalInterface public interface BinaryOperator<T> extends BiFunction<T,T,T> { }',
    abstractMethod: 'T apply(T t1, T t2)',
    defaultMethods: ['maxBy(Comparator)', 'minBy(Comparator)'],
    description: {
      fr: 'Combine deux arguments de même type T pour produire un résultat du même type T (ex: Stream.reduce).',
      en: 'Combines two arguments of type T to produce a result of type T (e.g. Stream.reduce).'
    },
    exampleLambda: 'BinaryOperator<Integer> sum = (a, b) -> a + b;'
  }
];

export interface CompositionSimulationResult {
  inputValues: string[];
  outputValues: string[];
  stepsTrace: Array<{ item: string; evaluated: boolean; reason: string }>;
  expressionDescription: string;
}

/**
 * Pure simulation of functional composition (e.g. predicate1.and(predicate2).negate()).
 */
export const simulateFunctionalComposition = (
  items: ReadonlyArray<string>,
  filterMinLength: number,
  requireUppercase: boolean,
  toUpperCaseTransform: boolean
): CompositionSimulationResult => {
  const stepsTrace: Array<{ item: string; evaluated: boolean; reason: string }> = [];
  const outputValues: string[] = [];

  for (const item of items) {
    let keep = true;
    let reason = 'Accepté';

    if (item.length < filterMinLength) {
      keep = false;
      reason = `Rejeté par Predicate.test(): longueur ${item.length} < ${filterMinLength}`;
    } else if (requireUppercase && item !== item.toUpperCase()) {
      keep = false;
      reason = `Rejeté par Predicate.and(isUppercase): contient des minuscules`;
    }

    stepsTrace.push({ item, evaluated: keep, reason });

    if (keep) {
      const transformed = toUpperCaseTransform ? item.toUpperCase() : item;
      outputValues.push(transformed);
    }
  }

  return {
    inputValues: [...items],
    outputValues,
    stepsTrace,
    expressionDescription: `Predicate.length >= ${filterMinLength}${
      requireUppercase ? ' .and(isUppercase)' : ''
    }${toUpperCaseTransform ? ' .map(String::toUpperCase)' : ''}`
  };
};

export interface SamValidationResult {
  interfaceName: string;
  abstractMethodCount: number;
  hasAnnotation: boolean;
  compilesCleanly: boolean;
  compilerError: string | null;
  explanation: string;
}

/**
 * Pure validation of the SAM (Single Abstract Method) rule and @FunctionalInterface annotation.
 */
export const validateSamRule = (scenario: 'valid_sam' | 'two_abstracts' | 'zero_abstracts' | 'default_methods_ok'): SamValidationResult => {
  switch (scenario) {
    case 'valid_sam':
      return {
        interfaceName: 'Validator<T>',
        abstractMethodCount: 1,
        hasAnnotation: true,
        compilesCleanly: true,
        compilerError: null,
        explanation: 'Exactement 1 méthode abstraite validate(T t). L’annotation @FunctionalInterface valide la conformité SAM.'
      };

    case 'two_abstracts':
      return {
        interfaceName: 'InvalidProcessor<T>',
        abstractMethodCount: 2,
        hasAnnotation: true,
        compilesCleanly: false,
        compilerError: 'Unexpected @FunctionalInterface annotation. InvalidProcessor is not a functional interface: multiple non-overriding abstract methods found.',
        explanation: 'Erreur javac : l’interface possède deux méthodes abstraites (process et audit). Impossible de déduire une cible lambda unique.'
      };

    case 'zero_abstracts':
      return {
        interfaceName: 'EmptyMarker',
        abstractMethodCount: 0,
        hasAnnotation: true,
        compilesCleanly: false,
        compilerError: 'Unexpected @FunctionalInterface annotation. EmptyMarker is not a functional interface: no abstract methods found.',
        explanation: 'Erreur javac : aucune méthode abstraite présente. Une interface fonctionnelle requiert exactement 1 méthode SAM.'
      };

    case 'default_methods_ok':
      return {
        interfaceName: 'ModernAction<T>',
        abstractMethodCount: 1,
        hasAnnotation: true,
        compilesCleanly: true,
        compilerError: null,
        explanation: 'Valide ! Les méthodes default et static (ex: logDefault()) n’impactent pas la règle SAM qui ne compte que les méthodes abstraites.'
      };
  }
};

export interface PrimitiveSpecializationProfile {
  boxedInterface: string;
  primitiveInterface: string;
  boxedAllocationBytes: number;
  primitiveAllocationBytes: number;
  jvmSignature: string;
  explanation: string;
}

/**
 * Compares boxed functional interfaces (Predicate<Integer>) vs primitive specializations (IntPredicate).
 */
export const evaluatePrimitiveSpecialization = (type: 'predicate' | 'function' | 'operator'): PrimitiveSpecializationProfile => {
  switch (type) {
    case 'predicate':
      return {
        boxedInterface: 'Predicate<Integer>',
        primitiveInterface: 'IntPredicate',
        boxedAllocationBytes: 24, // Integer object on heap per evaluation
        primitiveAllocationBytes: 0, // unboxed primitive int
        jvmSignature: 'boolean test(int value)',
        explanation: 'IntPredicate évite l’autoboxing de chaque int en java.lang.Integer sur le Tas (Heap), réduisant la pression GC de 100% sur les boucles intensives.'
      };

    case 'function':
      return {
        boxedInterface: 'Function<Integer, Long>',
        primitiveInterface: 'IntToLongFunction',
        boxedAllocationBytes: 32, // Integer + Long wrapper objects
        primitiveAllocationBytes: 0,
        jvmSignature: 'long applyAsLong(int value)',
        explanation: 'Évite la double allocation heap (Integer en entrée et Long en sortie) lors du traitement de flux primitifs.'
      };

    case 'operator':
      return {
        boxedInterface: 'BinaryOperator<Integer>',
        primitiveInterface: 'IntBinaryOperator',
        boxedAllocationBytes: 24,
        primitiveAllocationBytes: 0,
        jvmSignature: 'int applyAsInt(int left, int right)',
        explanation: 'Essentiel pour les réductions Stream (ex: sum(), max()) pour tourner à pleine vitesse CPU sans allocation.'
      };
  }
};
