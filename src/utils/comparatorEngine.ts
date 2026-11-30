/**
 * Pure functional engine for Java Comparator & Sorting API:
 * 1. Comparator chaining (comparing, thenComparing, reversed, nullsFirst, nullsLast)
 * 2. Primitive key extractors (comparingInt, comparingLong, comparingDouble) preventing boxing
 * 3. Natural ordering (Comparable<T>) vs custom Comparators
 * 4. Deterministic sorting execution trace on sample domain datasets
 */

export interface EmployeeRecord {
  id: string;
  name: string;
  department: string;
  age: number;
  salary: number | null; // supports null salary testing
}

export interface ComparatorChainConfig {
  primaryField: 'name' | 'age' | 'salary' | 'department';
  primaryAscending: boolean;
  secondaryField: 'name' | 'age' | 'salary' | 'department' | 'none';
  secondaryAscending: boolean;
  nullStrategy: 'nullsFirst' | 'nullsLast' | 'natural';
}

export interface ComparatorSimulationResult {
  sortedEmployees: EmployeeRecord[];
  javaCodeExpression: string;
  comparisonTrace: Array<{
    comparison: string;
    result: number;
    explanation: string;
  }>;
}

export const SAMPLE_EMPLOYEES: ReadonlyArray<EmployeeRecord> = [
  { id: 'E1', name: 'Alice', department: 'Engineering', age: 34, salary: 4500 },
  { id: 'E2', name: 'Bob', department: 'HR', age: 28, salary: 3200 },
  { id: 'E3', name: 'Alice', department: 'Engineering', age: 29, salary: 4100 },
  { id: 'E4', name: 'Claire', department: 'Finance', age: 42, salary: null },
  { id: 'E5', name: 'Dan', department: 'Engineering', age: 34, salary: 4800 }
];

/**
 * Pure simulation of Java Comparator sorting chains with null handling and tie-breaking.
 */
export const evaluateComparatorChain = (
  employees: ReadonlyArray<EmployeeRecord>,
  config: ComparatorChainConfig
): ComparatorSimulationResult => {
  const list = [...employees];
  const trace: Array<{ comparison: string; result: number; explanation: string }> = [];

  const compareValues = (aVal: any, bVal: any, isAscending: boolean): number => {
    if (aVal === bVal) return 0;
    if (aVal === null || aVal === undefined) {
      return config.nullStrategy === 'nullsFirst' ? -1 : 1;
    }
    if (bVal === null || bVal === undefined) {
      return config.nullStrategy === 'nullsFirst' ? 1 : -1;
    }

    let cmp = 0;
    if (typeof aVal === 'number' && typeof bVal === 'number') {
      cmp = aVal - bVal;
    } else {
      cmp = String(aVal).localeCompare(String(bVal));
    }
    return isAscending ? cmp : -cmp;
  };

  list.sort((e1, e2) => {
    // Primary compare
    const v1 = e1[config.primaryField];
    const v2 = e2[config.primaryField];
    const primaryCmp = compareValues(v1, v2, config.primaryAscending);

    if (primaryCmp !== 0) {
      trace.push({
        comparison: `${e1.name} (${config.primaryField}=${v1}) vs ${e2.name} (${config.primaryField}=${v2})`,
        result: primaryCmp,
        explanation: `Tri primaire sur '${config.primaryField}' : ${primaryCmp < 0 ? e1.name + ' précède ' + e2.name : e2.name + ' précède ' + e1.name}`
      });
      return primaryCmp;
    }

    // Secondary tie-breaker
    if (config.secondaryField !== 'none') {
      const s1 = e1[config.secondaryField];
      const s2 = e2[config.secondaryField];
      const secondaryCmp = compareValues(s1, s2, config.secondaryAscending);
      if (secondaryCmp !== 0) {
        trace.push({
          comparison: `Égalité sur '${config.primaryField}' -> Tie-breaker sur '${config.secondaryField}' (${e1.name}: ${s1} vs ${e2.name}: ${s2})`,
          result: secondaryCmp,
          explanation: `Tie-breaker thenComparing(${config.secondaryField}) départage les deux employés.`
        });
        return secondaryCmp;
      }
    }

    return 0;
  });

  const nullStrExpr =
    config.nullStrategy === 'nullsFirst'
      ? '.nullsFirst()'
      : config.nullStrategy === 'nullsLast'
      ? '.nullsLast()'
      : '';

  const primaryExpr = `Comparator.comparing${
    config.primaryField === 'age' || config.primaryField === 'salary' ? 'Int' : ''
  }(Employee::get${config.primaryField.charAt(0).toUpperCase() + config.primaryField.slice(1)})${
    !config.primaryAscending ? '.reversed()' : ''
  }${config.primaryField === 'salary' ? nullStrExpr : ''}`;

  const secondaryExpr =
    config.secondaryField !== 'none'
      ? `\n    .thenComparing${
          config.secondaryField === 'age' || config.secondaryField === 'salary' ? 'Int' : ''
        }(Employee::get${config.secondaryField.charAt(0).toUpperCase() + config.secondaryField.slice(1)})${
          !config.secondaryAscending ? '.reversed()' : ''
        }`
      : '';

  const javaCodeExpression = `List<Employee> sorted = employees.stream()\n    .sorted(${primaryExpr}${secondaryExpr})\n    .toList();`;

  return {
    sortedEmployees: list,
    javaCodeExpression,
    comparisonTrace: trace
  };
};

export interface PrimitiveComparatorProfile {
  methodName: string;
  signature: string;
  autoboxingHeapPerComparison: number;
  explanation: { fr: string; en: string };
}

export const PRIMITIVE_COMPARATOR_PROFILES: ReadonlyArray<PrimitiveComparatorProfile> = [
  {
    methodName: 'Comparator.comparing(Employee::getAge)',
    signature: '<T, U extends Comparable<? super U>> Comparator<T> comparing(Function<? super T, ? extends U> keyExtractor)',
    autoboxingHeapPerComparison: 24, // boxes int -> java.lang.Integer object on Heap
    explanation: {
      fr: 'Boîte chaque primitive int en un objet Integer sur le Tas (Heap) à chaque extraction, provoquant une surcharge GC.',
      en: 'Boxes each primitive int into an Integer object on the Heap per extraction, incurring GC overhead.'
    }
  },
  {
    methodName: 'Comparator.comparingInt(Employee::getAge)',
    signature: '<T> Comparator<T> comparingInt(ToIntFunction<? super T> keyExtractor)',
    autoboxingHeapPerComparison: 0, // zero allocation, primitive int comparison
    explanation: {
      fr: 'Utilise le Functional Interface spécialisé ToIntFunction et compare directement les primitives int sans boxing.',
      en: 'Uses specialized ToIntFunction and compares primitive ints directly without boxing.'
    }
  }
];
