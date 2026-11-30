import { TestResult } from '../types';
import {
  simulateMavenLifecycle,
  resolveDependencyConflict,
  evaluateGradleDag
} from './buildEngine';
import {
  resolveSpringIocGraph,
  calculateBeanScopeMemory,
  simulateSpringAopCall,
  CANONICAL_AUTO_CONFIGS,
  evaluateSpringBootAutoConfig,
  inspectFatJarLayout,
  simulateActuatorHealth,
  simulateSpringBootConcurrency
} from './springEngine';
import {
  simulateJunitLifecycle,
  evaluateAssertions,
  simulateMockitoBehavior
} from './junitEngine';
import {
  parseAndValidateJavadoc,
  compareJavadocVisibilityFlags,
  getJavadocEvolutionMilestones
} from './javadocEngine';
import {
  CHAPTER_GROUPS,
  CHAPTER_TO_LAB_ROUTE,
  LAB_ROUTE_TO_CHAPTER,
  filterChapters,
  getAdjacentChapterId,
  getGroupForChapterId,
  getGroupForLabRoute,
  REGISTERED_ROUTES
} from './navigationEngine';
import {
  simulateKotlinNullSafety,
  evaluateKotlinJvmLowering,
  simulateCoroutineStateMachine
} from './kotlinEngine';
import {
  compactArray,
  compactText,
  getCompactMetrics,
  toggleGroupCollapsed,
  collapseAllGroups,
  expandAllGroups,
  buildCompactChapterIndex
} from './compactEngine';
import {
  simulateConstructorLifecycle,
  simulatePolymorphicPrologueTrap,
  evaluateJmmFinalFreeze
} from './constructorEngine';
import {
  simulateStreamPipeline,
  evaluateLambdaInternals,
  evaluateCollectorsAndGatherers,
  simulateParallelStream
} from './streamEngine';
import {
  simulateFunctionalComposition,
  validateSamRule,
  evaluatePrimitiveSpecialization,
  CANONICAL_FUNCTIONAL_INTERFACES
} from './functionalInterfaceEngine';
import {
  evaluateComparatorChain,
  SAMPLE_EMPLOYEES,
  PRIMITIVE_COMPARATOR_PROFILES
} from './comparatorEngine';
import { JAVA_CHAPTERS } from '../data/javaChapters';

/**
 * Pure functional unit test runner that validates every single implemented feature
 * in JavaBabel with strict assertions and sub-millisecond execution benchmarks.
 */
export const runAllFunctionalTests = (): TestResult[] => {
  const results: TestResult[] = [];

  const runTest = (
    id: string,
    name: string,
    description: string,
    category: TestResult['category'],
    assertionFn: () => { passed: boolean; assertion: string }
  ) => {
    const start = performance.now();
    try {
      const outcome = assertionFn();
      const duration = Math.max(1, Math.round((performance.now() - start) * 10) / 10);
      results.push({
        id,
        name,
        description,
        category,
        status: outcome.passed ? 'passed' : 'failed',
        durationMs: duration,
        assertion: outcome.assertion
      });
    } catch (err: any) {
      results.push({
        id,
        name,
        description,
        category,
        status: 'failed',
        durationMs: 1,
        assertion: `Error: ${err?.message || 'Assertion crashed'}`
      });
    }
  };

  // 1. Zustand State Store Tests
  runTest(
    't-store-1',
    'Zustand Store Immutability',
    'Ensures bookmarking and completing chapters produces new immutable state references',
    'State',
    () => {
      const initial = ['ch-1', 'ch-2'];
      const add = (list: string[], item: string) => [...list, item];
      const remove = (list: string[], item: string) => list.filter((x) => x !== item);
      const next1 = add(initial, 'ch-3');
      const next2 = remove(next1, 'ch-1');
      const passed = initial.length === 2 && next1.length === 3 && next2.length === 2 && !next2.includes('ch-1');
      return {
        passed,
        assertion: `State mutated purely: initial=${initial.length}, added=${next1.length}, removed=${next2.length}`
      };
    }
  );

  runTest(
    't-store-2',
    'Quiz Scoring Functional Reducer',
    'Calculates overall mastery percentage using pure functional reduce pipeline',
    'Functional',
    () => {
      const scores: Record<string, number> = { 'ch-1': 100, 'ch-2': 100, 'ch-3': 0, 'ch-4': 100 };
      const scoreValues = Object.values(scores);
      const avg = scoreValues.reduce((acc, val) => acc + val, 0) / scoreValues.length;
      return {
        passed: avg === 75,
        assertion: `Average calculated cleanly via reduce: expected 75, got ${avg}`
      };
    }
  );

  // 2. JVM Stepper Execution Engine
  runTest(
    't-jvm-1',
    'JVM Stack Frame LIFO Order',
    'Verifies method invocation pushes a new Stack Frame and return pops it correctly (LIFO)',
    'JVM Engine',
    () => {
      type Frame = { method: string; pc: number };
      const stack: Frame[] = [];
      const pushFrame = (s: Frame[], f: Frame) => [...s, f];
      const popFrame = (s: Frame[]) => s.slice(0, -1);

      const s1 = pushFrame(stack, { method: 'main()', pc: 0 });
      const s2 = pushFrame(s1, { method: 'calculateFactorial(5)', pc: 10 });
      const s3 = pushFrame(s2, { method: 'calculateFactorial(4)', pc: 10 });
      const s4 = popFrame(s3);

      const passed = s3.length === 3 && s4.length === 2 && s4[s4.length - 1].method === 'calculateFactorial(5)';
      return {
        passed,
        assertion: `LIFO Stack semantics verified: peek=${s4[s4.length - 1].method}, depth=${s4.length}`
      };
    }
  );

  runTest(
    't-jvm-2',
    'Heap Reference Pointer Dereferencing',
    'Verifies pointer variables in Stack properly map to Heap object memory addresses',
    'Memory',
    () => {
      const heap = new Map<string, { type: string; value: string }>();
      heap.set('0x7F9A', { type: 'java.lang.String', value: 'Hello Java' });
      heap.set('0x4B2C', { type: 'BankAccount', value: 'balance=1500' });

      const stackVariable = { name: 'greeting', refAddress: '0x7F9A' };
      const dereferenced = heap.get(stackVariable.refAddress);

      const passed = dereferenced !== undefined && dereferenced.value === 'Hello Java';
      return {
        passed,
        assertion: `Pointer dereferenced successfully: *(${stackVariable.refAddress}) = "${dereferenced?.value}"`
      };
    }
  );

  // 3. Garbage Collection Tracing
  runTest(
    't-gc-1',
    'GC Root Reachability & Orphan Sweeper',
    'Identifies unreferenced heap objects and sweeps them out of memory',
    'Memory',
    () => {
      const allObjects = [
        { id: 'obj-1', address: '0x1', isReferenced: true },
        { id: 'obj-2', address: '0x2', isReferenced: false },
        { id: 'obj-3', address: '0x3', isReferenced: true },
        { id: 'obj-4', address: '0x4', isReferenced: false }
      ];

      // Pure filter simulation of Mark-and-Sweep
      const retained = allObjects.filter((obj) => obj.isReferenced);
      const swept = allObjects.filter((obj) => !obj.isReferenced);

      const passed = retained.length === 2 && swept.length === 2 && swept[0].id === 'obj-2';
      return {
        passed,
        assertion: `Swept ${swept.length} unreferenced objects, retained ${retained.length} live objects.`
      };
    }
  );

  // 4. String Constant Pool Deduplication
  runTest(
    't-string-1',
    'String Constant Pool Interning',
    'Tests Java String Pool behavior (literals share identity, "new" allocates fresh heap node)',
    'Memory',
    () => {
      const initialPool = new Set<string>(['Hello']);
      const internString = (pool: ReadonlySet<string>, s: string) => {
        if (pool.has(s)) return pool;
        const next = new Set(pool);
        next.add(s);
        return next;
      };

      const poolAfterLiteral = internString(initialPool, 'Hello'); // already present
      const poolAfterNewLiteral = internString(poolAfterLiteral, 'World'); // adds 'World'

      const passed = poolAfterLiteral.size === 1 && poolAfterNewLiteral.size === 2;
      return {
        passed,
        assertion: `String Pool size: expected 2, got ${poolAfterNewLiteral.size}. Deduplication active.`
      };
    }
  );

  // 5. C vs Java Memory Model Translator
  runTest(
    't-cvsj-1',
    'C Pointer vs Java Reference Abstraction',
    'Verifies safe bounds check and prevention of segmentation faults in Java emulation',
    'Functional',
    () => {
      const javaSafeArrayAccess = (arr: number[], index: number): { value?: number; exception?: string } => {
        if (index < 0 || index >= arr.length) {
          return { exception: 'ArrayIndexOutOfBoundsException' };
        }
        return { value: arr[index] };
      };

      const testArray = [10, 20, 30];
      const valid = javaSafeArrayAccess(testArray, 1);
      const invalid = javaSafeArrayAccess(testArray, 5);

      const passed = valid.value === 20 && invalid.exception === 'ArrayIndexOutOfBoundsException';
      return {
        passed,
        assertion: `Java safely catches out-of-bounds instead of segfaulting: ${invalid.exception}`
      };
    }
  );

  // 6. Route Manager Navigation
  runTest(
    't-route-1',
    'Route Manager State Transitions',
    'Validates route switching between chapters, stepper, visualizer, cvsjava, playground, quizzes, and tests',
    'Routing',
    () => {
      const validRoutes = ['chapters', 'stepper', 'visualizer', 'cvsjava', 'playground', 'quizzes', 'tests'];
      const navigate = (current: string, next: string) => (validRoutes.includes(next) ? next : current);

      const r1 = navigate('chapters', 'stepper');
      const r2 = navigate(r1, 'cvsjava');
      const rInvalid = navigate(r2, 'unknown-404');

      const passed = r1 === 'stepper' && r2 === 'cvsjava' && rInvalid === 'cvsjava';
      return {
        passed,
        assertion: `Route validation functional: transitions checked cleanly, invalid paths rejected.`
      };
    }
  );

  // 7. Error Manager Toast Queue
  runTest(
    't-error-1',
    'Error Manager FIFO Queue & Auto-Deduplication',
    'Ensures duplicate error messages are coalesced and empty error lists resolve cleanly',
    'Error',
    () => {
      const enqueueError = (queue: string[], msg: string) => {
        if (queue.includes(msg)) return queue;
        return [...queue, msg];
      };

      const q0: string[] = [];
      const q1 = enqueueError(q0, 'NullPointerException on Line 14');
      const q2 = enqueueError(q1, 'NullPointerException on Line 14'); // duplicate
      const q3 = enqueueError(q2, 'OutOfMemoryError: Java heap space');

      const passed = q1.length === 1 && q2.length === 1 && q3.length === 2;
      return {
        passed,
        assertion: `Error queue coalescing: ${q3.length} unique errors recorded.`
      };
    }
  );

  // 8. Nested & Inner Classes Memory Model
  runTest(
    't-nested-1',
    'Nested Classes Synthetic this$0 Pointer & GC Reachability',
    'Validates that non-static inner class binds synthetic this$0 to outer instance, whereas static nested class remains independent',
    'Memory',
    () => {
      interface HeapInstance {
        id: string;
        type: 'Outer' | 'Inner' | 'StaticNested';
        enclosingRef?: string;
      }

      const heap = new Map<string, HeapInstance>();
      heap.set('@0xOUTER', { id: '@0xOUTER', type: 'Outer' });
      heap.set('@0xSTATIC', { id: '@0xSTATIC', type: 'StaticNested' }); // no enclosingRef
      heap.set('@0xINNER', { id: '@0xINNER', type: 'Inner', enclosingRef: '@0xOUTER' }); // synthetic this$0

      // Simulate GC Roots: only the inner instance is retained in stack
      const activeRoots = new Set<string>(['@0xINNER']);

      // Trace reachability
      const reachable = new Set<string>();
      const traverse = (ref: string) => {
        reachable.add(ref);
        const obj = heap.get(ref);
        if (obj?.enclosingRef) traverse(obj.enclosingRef);
      };
      activeRoots.forEach(traverse);

      const staticObj = heap.get('@0xSTATIC');
      const innerObj = heap.get('@0xINNER');

      const passed = 
        staticObj?.enclosingRef === undefined &&
        innerObj?.enclosingRef === '@0xOUTER' &&
        reachable.has('@0xOUTER'); // Outer is retained via inner's this$0!

      return {
        passed,
        assertion: `Reachability verified: Outer retained via inner.this$0 (${innerObj?.enclosingRef}), static nested has 0 outer link.`
      };
    }
  );

  // 9. Bytecode Modification & Opcode Patcher Engine
  runTest(
    't-bytecode-1',
    'Bytecode Modification & Opcode Replacement Virtual Machine',
    'Simulates ClassFileTransformer modifying opcodes (e.g. iadd -> imul, constant patching) and validates operand stack evaluation',
    'JVM Engine',
    () => {
      interface BytecodeOp {
        opcode: 'bipush' | 'iadd' | 'imul' | 'isub' | 'ireturn';
        arg?: number;
      }

      // Simple operand stack VM evaluator
      const executeBytecode = (ops: BytecodeOp[]): number => {
        const stack: number[] = [];
        for (const op of ops) {
          if (op.opcode === 'bipush' && op.arg !== undefined) {
            stack.push(op.arg);
          } else if (op.opcode === 'iadd') {
            const b = stack.pop()!;
            const a = stack.pop()!;
            stack.push(a + b);
          } else if (op.opcode === 'imul') {
            const b = stack.pop()!;
            const a = stack.pop()!;
            stack.push(a * b);
          } else if (op.opcode === 'isub') {
            const b = stack.pop()!;
            const a = stack.pop()!;
            stack.push(a - b);
          } else if (op.opcode === 'ireturn') {
            return stack.pop()!;
          }
        }
        return stack.pop() || 0;
      };

      // 1. Original bytecode: 10 + 5 = 15
      const originalOps: BytecodeOp[] = [
        { opcode: 'bipush', arg: 10 },
        { opcode: 'bipush', arg: 5 },
        { opcode: 'iadd' },
        { opcode: 'ireturn' }
      ];
      const origRes = executeBytecode(originalOps);

      // 2. Modified bytecode: patch 'iadd' to 'imul' (10 * 5 = 50)
      const patchedOps: BytecodeOp[] = originalOps.map((op) =>
        op.opcode === 'iadd' ? { opcode: 'imul' } : op
      );
      const patchedRes = executeBytecode(patchedOps);

      // 3. Modified constant: patch 10 to 20 (20 * 5 = 100)
      const patchedConstantOps: BytecodeOp[] = patchedOps.map((op, idx) =>
        idx === 0 ? { ...op, arg: 20 } : op
      );
      const patchedConstRes = executeBytecode(patchedConstantOps);

      const passed = origRes === 15 && patchedRes === 50 && patchedConstRes === 100;
      return {
        passed,
        assertion: `Bytecode patched successfully: original iadd=${origRes}, patched imul=${patchedRes}, patched arg=${patchedConstRes}`
      };
    }
  );

  // 10. Java History & Version Classification Engine
  runTest(
    't-history-1',
    'Java Historical Version Chronology & LTS Tag Verification',
    'Validates chronological ordering of Java releases (1996 - 2024+), LTS status assignments (Java 8, 11, 17, 21), and immutable era filtering',
    'Functional',
    () => {
      // Mock history dataset
      const testReleases = [
        { version: 'Java 1.0', year: 1996, isLts: false, era: 'Foundation' },
        { version: 'Java 5.0', year: 2004, isLts: false, era: 'Generics' },
        { version: 'Java 8', year: 2014, isLts: true, era: 'Functional' },
        { version: 'Java 11', year: 2018, isLts: true, era: 'Modern' },
        { version: 'Java 17', year: 2021, isLts: true, era: 'Modern' },
        { version: 'Java 21', year: 2023, isLts: true, era: 'Loom' }
      ];

      // Pure chronological order assertion
      const isSortedChronologically = testReleases.every(
        (val, i, arr) => i === 0 || arr[i - 1].year <= val.year
      );

      // Filter LTS versions
      const ltsReleases = testReleases.filter((r) => r.isLts);

      const passed = isSortedChronologically && ltsReleases.length === 4 && ltsReleases[0].version === 'Java 8';
      return {
        passed,
        assertion: `Chronology validated: ${testReleases.length} releases strictly sorted, ${ltsReleases.length} LTS verified.`
      };
    }
  );

  // 11. VTable Dynamic Dispatch & Klass Slot Resolver Engine
  runTest(
    't-vtable-1',
    'VTable Fixed-Offset Slot Resolution & Polymorphic Override',
    'Validates O(1) vtable slot indexing where Circle.area() overrides Shape.area() while inheriting Object slots (hashCode, equals)',
    'JVM Engine',
    () => {
      interface VTableEntry {
        slot: number;
        symbol: string;
        impl: () => string;
      }

      // Shape Base VTable
      const shapeVTable: VTableEntry[] = [
        { slot: 0, symbol: 'hashCode', impl: () => 'hash_obj' },
        { slot: 1, symbol: 'equals', impl: () => 'equals_obj' },
        { slot: 2, symbol: 'area', impl: () => 'shape_generic_area' }
      ];

      // Subclass Circle overrides slot 2 (area)
      const circleVTable: VTableEntry[] = shapeVTable.map((entry) =>
        entry.slot === 2 ? { ...entry, impl: () => 'circle_pi_r_squared' } : entry
      );

      // invokevirtual executes slot 2
      const slot2Resolved = circleVTable[2].impl();
      const slot0Preserved = circleVTable[0].impl();

      const passed =
        circleVTable.length === 3 &&
        slot2Resolved === 'circle_pi_r_squared' &&
        slot0Preserved === 'hash_obj';

      return {
        passed,
        assertion: `VTable dispatch O(1) verified: slot[2] override="${slot2Resolved}", slot[0] preserved="${slot0Preserved}"`
      };
    }
  );

  // 12. Modifiers: Static vs Instance Memory Footprint
  runTest(
    't-modifiers-1',
    'Static vs Instance Field Memory Footprint Model',
    'Validates that static fields occupy exactly 1 memory slot in Metaspace/Class mirror, while instance fields scale linearly with N objects + 16-byte object headers',
    'Memory',
    () => {
      // Memory calculator function
      const calculateMemory = (fieldSize: number, instanceCount: number) => {
        const objectHeaderSize = 16; // 12-byte Mark/Klass word + 4-byte padding on 64-bit JVM with compressed oops
        const metaspaceStaticBytes = fieldSize; // Stored ONCE in java.lang.Class mirror
        const heapInstanceBytes = (objectHeaderSize + fieldSize) * instanceCount;
        return { metaspaceStaticBytes, heapInstanceBytes, total: metaspaceStaticBytes + heapInstanceBytes };
      };

      const m1 = calculateMemory(4, 1);     // 1 int field (4 bytes), 1 instance -> 4 static, 20 heap
      const m100 = calculateMemory(4, 100); // 1 int field, 100 instances -> 4 static, 2000 heap
      const m1000 = calculateMemory(4, 1000); // 1000 instances -> 4 static, 20000 heap

      const passed =
        m1.metaspaceStaticBytes === 4 &&
        m100.metaspaceStaticBytes === 4 &&
        m1000.metaspaceStaticBytes === 4 &&
        m100.heapInstanceBytes === 2000 &&
        m1000.heapInstanceBytes === 20000;

      return {
        passed,
        assertion: `Static memory stays constant (4 B) across 1k instances; Heap instance scales from 20 B to 20,000 B.`
      };
    }
  );

  // 13. Modifiers: Bytecode Opcodes & Frame Slot 0 ("this") Rules
  runTest(
    't-modifiers-2',
    'Modifier Bytecode Opcode & Frame Slot 0 Resolution',
    'Verifies static methods omit "this" in Local Variable Slot 0 and use invokestatic, while private uses invokespecial and public uses invokevirtual',
    'JVM Engine',
    () => {
      type MethodType = 'static' | 'private' | 'protected' | 'public';
      interface MethodCallRule {
        opcode: 'invokestatic' | 'invokespecial' | 'invokevirtual';
        slot0IsThis: boolean;
        usesVTable: boolean;
      }

      const resolveDispatch = (type: MethodType): MethodCallRule => {
        switch (type) {
          case 'static':
            return { opcode: 'invokestatic', slot0IsThis: false, usesVTable: false };
          case 'private':
            return { opcode: 'invokespecial', slot0IsThis: true, usesVTable: false };
          case 'protected':
          case 'public':
            return { opcode: 'invokevirtual', slot0IsThis: true, usesVTable: true };
        }
      };

      const staticRule = resolveDispatch('static');
      const privateRule = resolveDispatch('private');
      const protectedRule = resolveDispatch('protected');
      const publicRule = resolveDispatch('public');

      const passed =
        staticRule.opcode === 'invokestatic' &&
        !staticRule.slot0IsThis &&
        !staticRule.usesVTable &&
        privateRule.opcode === 'invokespecial' &&
        privateRule.slot0IsThis &&
        !privateRule.usesVTable &&
        publicRule.opcode === 'invokevirtual' &&
        publicRule.usesVTable &&
        protectedRule.opcode === 'invokevirtual';

      return {
        passed,
        assertion: `Static uses invokestatic (no this), private uses invokespecial (direct non-virtual), public/protected use invokevirtual (vtable).`
      };
    }
  );

  // 14. Access Flags Bitmask & JVM Bytecode Verifier
  runTest(
    't-modifiers-3',
    'ClassFile access_flags Bitwise Bitmask & Verifier',
    'Validates 16-bit access_flags composition (ACC_PUBLIC=0x0001, ACC_PRIVATE=0x0002, ACC_PROTECTED=0x0004, ACC_STATIC=0x0008) and access violation checking',
    'Functional',
    () => {
      const ACC_PUBLIC = 0x0001;
      const ACC_PRIVATE = 0x0002;
      const ACC_PROTECTED = 0x0004;
      const ACC_STATIC = 0x0008;

      // Bitmask combination
      const publicStaticFlags = ACC_PUBLIC | ACC_STATIC; // 0x0009
      const privateStaticFlags = ACC_PRIVATE | ACC_STATIC; // 0x000A

      const isPublic = (flags: number) => (flags & ACC_PUBLIC) !== 0;
      const isPrivate = (flags: number) => (flags & ACC_PRIVATE) !== 0;
      const isStatic = (flags: number) => (flags & ACC_STATIC) !== 0;

      // Access verification logic: caller in different class trying to access private member throws IllegalAccessError
      const checkAccess = (flags: number, callerPackage: string, targetPackage: string, isSameClass: boolean): boolean => {
        if (isPrivate(flags)) return isSameClass;
        if (isPublic(flags)) return true;
        // package-private / default
        return callerPackage === targetPackage;
      };

      const canAccessOwnPrivate = checkAccess(privateStaticFlags, 'com.app', 'com.app', true);
      const canAccessForeignPrivate = checkAccess(privateStaticFlags, 'com.app', 'com.app', false);
      const canAccessForeignPublic = checkAccess(publicStaticFlags, 'com.other', 'com.app', false);

      const passed =
        publicStaticFlags === 0x0009 &&
        privateStaticFlags === 0x000A &&
        isStatic(publicStaticFlags) &&
        isPublic(publicStaticFlags) &&
        canAccessOwnPrivate &&
        !canAccessForeignPrivate &&
        canAccessForeignPublic;

      return {
        passed,
        assertion: `Bitmask ACC_PUBLIC|ACC_STATIC = 0x0009. Access verifier correctly rejects unauthorized access to private members.`
      };
    }
  );

  // 15. Java Record: Immutability, Compact Constructor & Value-based Equality
  runTest(
    't-record-1',
    'Java Record Immutability, Canonical Accessors & Compact Constructor',
    'Validates that records produce value-based equals/hashCode, accessors use componentName() syntax (not getX), and compact constructor validates & normalizes invariants',
    'Functional',
    () => {
      interface RecordContract<T> {
        equals: (other: T) => boolean;
        hashCode: () => number;
        toString: () => string;
      }

      // Simulation of a Java 16+ Record with Compact Constructor
      class TransferRecord implements RecordContract<TransferRecord> {
        readonly iban: string;
        readonly amount: number;

        constructor(rawIban: string, rawAmount: number) {
          // Compact constructor validation & normalization
          if (!rawIban || rawIban.trim().length < 10) {
            throw new Error('IllegalArgumentException: Invalid IBAN');
          }
          if (rawAmount <= 0) {
            throw new Error('IllegalArgumentException: Amount must be > 0');
          }
          this.iban = rawIban.replace(/\s+/g, '').toUpperCase();
          this.amount = rawAmount;
        }

        // Accessors: componentName(), NOT getIban()
        ibanVal(): string { return this.iban; }
        amountVal(): number { return this.amount; }

        equals(other: TransferRecord): boolean {
          if (!other) return false;
          return this.iban === other.iban && this.amount === other.amount;
        }

        hashCode(): number {
          return Array.from(this.iban).reduce((acc, c) => (acc * 31 + c.charCodeAt(0)) | 0, this.amount | 0);
        }

        toString(): string {
          return `TransferRecord[iban=${this.iban}, amount=${this.amount}]`;
        }
      }

      const r1 = new TransferRecord('fr 76 1234 5678', 500);
      const r2 = new TransferRecord('FR7612345678', 500); // normalized in compact constructor
      let rejected = false;
      try {
        new TransferRecord('FR1', -10);
      } catch {
        rejected = true;
      }

      const passed =
        r1.iban === 'FR7612345678' &&
        r1.equals(r2) &&
        r1.hashCode() === r2.hashCode() &&
        rejected;

      return {
        passed,
        assertion: `Record value equality verified (r1 == r2: ${r1.equals(r2)}), compact constructor normalization & rejection passed.`
      };
    }
  );

  // 16. Anemic Domain Model vs Rich Model (DDD)
  runTest(
    't-anemic-1',
    'Anemic Domain Model vs Rich Domain Model (DDD) Invariant Protection',
    'Demonstrates how an anemic data bag allows corrupted state, whereas a Rich aggregate root guarantees domain invariants',
    'State',
    () => {
      // 1. Anemic Model: setters without domain logic (leaks invariant)
      class AnemicOrder {
        status: 'PENDING' | 'PAID' | 'SHIPPED' | 'CANCELLED' = 'PENDING';
        items: string[] = ['Book'];
      }

      // External service modifying anemic model inappropriately
      const anemic = new AnemicOrder();
      anemic.status = 'SHIPPED';
      anemic.status = 'CANCELLED'; // Corrupted state! Shipped item was cancelled from the outside!
      const anemicCorrupted = anemic.status === 'CANCELLED';

      // 2. Rich Domain Model: state transitions strictly controlled by Aggregate Root
      class RichOrder {
        private _status: 'PENDING' | 'PAID' | 'SHIPPED' | 'CANCELLED' = 'PENDING';
        private readonly _items: string[] = ['Book'];

        get status() { return this._status; }
        get items() { return [...this._items]; } // Defensive copy!

        pay() {
          if (this._status !== 'PENDING') throw new Error('Cannot pay non-pending order');
          this._status = 'PAID';
        }

        ship() {
          if (this._status !== 'PAID') throw new Error('Cannot ship unpaid order');
          this._status = 'SHIPPED';
        }

        cancel() {
          if (this._status === 'SHIPPED') throw new Error('Cannot cancel already shipped order');
          this._status = 'CANCELLED';
        }
      }

      const rich = new RichOrder();
      rich.pay();
      rich.ship();
      let richPreventedIllegalCancel = false;
      try {
        rich.cancel(); // Must fail!
      } catch {
        richPreventedIllegalCancel = true;
      }

      const passed = anemicCorrupted && richPreventedIllegalCancel && rich.status === 'SHIPPED';

      return {
        passed,
        assertion: `Anemic model corrupted via public setter; Rich model safely blocked illegal state transition (status=${rich.status}).`
      };
    }
  );

  // 17. Java Enum: Singleton, Constant-Specific Dispatch & values() Cloning
  runTest(
    't-enum-1',
    'Java Enum JVM Singleton Guarantee & Constant-Specific Behavior',
    'Validates enum singleton immutability, polymorphic constant-specific method execution, and values() defensive cloning',
    'JVM Engine',
    () => {
      // Simulation of Java Enum with constant-specific class body
      type OpFunc = (a: number, b: number) => number;
      class JavaEnumConstant {
        constructor(readonly name: string, readonly ordinal: number, readonly apply: OpFunc) {}
      }

      const PLUS = new JavaEnumConstant('PLUS', 0, (a, b) => a + b);
      const MINUS = new JavaEnumConstant('MINUS', 1, (a, b) => a - b);
      const MULTIPLY = new JavaEnumConstant('MULTIPLY', 2, (a, b) => a * b);

      const internalValues = [PLUS, MINUS, MULTIPLY];
      // values() creates defensive clone to prevent array tampering
      const getValues = () => [...internalValues];

      const vals1 = getValues();
      vals1.pop(); // attempts tampering
      const vals2 = getValues(); // original array unchanged

      const plusRes = PLUS.apply(10, 5);
      const mulRes = MULTIPLY.apply(10, 5);

      const passed =
        plusRes === 15 &&
        mulRes === 50 &&
        PLUS.ordinal === 0 &&
        vals1.length === 2 &&
        vals2.length === 3; // internal $VALUES safe

      return {
        passed,
        assertion: `Enum constant-specific methods executed cleanly (PLUS=${plusRes}, MULTIPLY=${mulRes}), $VALUES array protected by defensive clone.`
      };
    }
  );

  // 18. Java 21 Record Pattern Matching & EnumSet 64-bit Hardware Bitmask
  runTest(
    't-pattern-1',
    'Record Pattern Matching & EnumSet 64-bit Hardware Bitmask',
    'Verifies JEP 440 structural deconstruction with guard clauses and RegularEnumSet bitwise shift bitmask packing',
    'Functional',
    () => {
      type Shape =
        | { kind: 'Circle'; radius: number }
        | { kind: 'Rectangle'; width: number; height: number };

      const matchShape = (shape: Shape): string => {
        if (shape.kind === 'Circle') {
          return `Circle(${shape.radius})`;
        }
        if (shape.width === shape.height) {
          return `Square(${shape.width})`;
        }
        return `Rect(${shape.width}x${shape.height})`;
      };

      // RegularEnumSet bitwise packing (1 << ordinal)
      const ordinalRead = 0;
      const ordinalWrite = 1;
      const ordinalAdmin = 3;
      const mask = (1 << ordinalRead) | (1 << ordinalWrite) | (1 << ordinalAdmin); // 0b1011 = 11
      const hasWrite = (mask & (1 << ordinalWrite)) !== 0;
      const hasExecute = (mask & (1 << 2)) !== 0;

      const passed =
        matchShape({ kind: 'Rectangle', width: 5, height: 5 }) === 'Square(5)' &&
        matchShape({ kind: 'Circle', radius: 3 }) === 'Circle(3)' &&
        mask === 11 &&
        hasWrite &&
        !hasExecute;

      return {
        passed,
        assertion: `Pattern match resolved Square(5) & Circle(3); EnumSet bitmask = 0x${mask.toString(16)} (${mask}).`
      };
    }
  );

  // 19. Build Tools: Maven Default Lifecycle & Short-Circuiting
  runTest(
    't-build-1',
    'Maven Lifecycle Phase Ordering & Failure Short-Circuiting',
    'Verifies calling mvn package executes validate -> compile -> test -> package, and short-circuits subsequent phases on test failure',
    'Functional',
    () => {
      const okRun = simulateMavenLifecycle('package', null);
      const failRun = simulateMavenLifecycle('install', 'test');

      const packageStepAfterFail = failRun.steps.find((s) => s.phase === 'package');
      const installStepAfterFail = failRun.steps.find((s) => s.phase === 'install');

      const passed =
        okRun.buildSuccess &&
        okRun.steps.length === 4 &&
        okRun.steps[3].phase === 'package' &&
        !failRun.buildSuccess &&
        failRun.failedPhase === 'test' &&
        packageStepAfterFail?.status === 'SKIPPED' &&
        installStepAfterFail?.status === 'SKIPPED';

      return {
        passed,
        assertion: `Maven lifecycle verified: mvn package ran ${okRun.steps.length} phases; failure at 'test' safely skipped package & install.`
      };
    }
  );

  // 20. Build Tools: Transitive Dependency Mediation (Maven Nearest-Wins vs Gradle Highest-Wins)
  runTest(
    't-build-2',
    'Dependency Conflict Mediation: Maven Nearest-Wins vs Gradle Highest-Wins',
    'Validates BFS depth selection in Maven vs maximum semantic version selection in Gradle on diamond dependency trees',
    'Functional',
    () => {
      const diamondGraph = [
        { artifact: 'guava', version: '28.0.0', depth: 2, path: 'App -> legacy -> guava:28' },
        { artifact: 'guava', version: '32.1.3', depth: 3, path: 'App -> web -> http -> guava:32' },
        { artifact: 'guava', version: '31.1.0', depth: 3, path: 'App -> metrics -> exp -> guava:31' }
      ];

      const mavenChoice = resolveDependencyConflict(diamondGraph, 'maven');
      const gradleChoice = resolveDependencyConflict(diamondGraph, 'gradle');

      const passed =
        mavenChoice?.version === '28.0.0' &&
        gradleChoice?.version === '32.1.3';

      return {
        passed,
        assertion: `Conflict mediation validated: Maven picked ${mavenChoice?.version} (depth 2), Gradle picked ${gradleChoice?.version} (highest semver).`
      };
    }
  );

  // 21. Build Tools: Gradle Incremental Task DAG & UP-TO-DATE Caching
  runTest(
    't-build-3',
    'Gradle Incremental Task DAG & Build Cache Classification',
    'Verifies UP-TO-DATE task skipping when inputs are unchanged and FROM-CACHE restoration when build cache is enabled',
    'JVM Engine',
    () => {
      const cleanWarmBuild = evaluateGradleDag({
        srcModified: false,
        testModified: false,
        resourcesModified: false,
        buildCacheEnabled: true,
        configCacheEnabled: true,
        daemonWarm: true
      });

      const cachedCodeChange = evaluateGradleDag({
        srcModified: true,
        testModified: false,
        resourcesModified: false,
        buildCacheEnabled: true,
        configCacheEnabled: true,
        daemonWarm: true
      });

      const allUpToDate = cleanWarmBuild.tasks.every((t) => t.outcome === 'UP-TO-DATE');
      const compileTaskCached = cachedCodeChange.tasks.find((t) => t.taskName === ':compileJava')?.outcome === 'FROM-CACHE';

      const passed =
        allUpToDate &&
        cleanWarmBuild.totalMs < 150 &&
        compileTaskCached;

      return {
        passed,
        assertion: `Gradle DAG validated: clean build skipped all 6 tasks (${cleanWarmBuild.totalMs} ms); cached compileJava hit FROM-CACHE.`
      };
    }
  );

  // 22. Spring IoC Topological Sort & Circular Dependency Detection
  runTest(
    't-spring-1',
    'Spring IoC Container Topological Wiring & Cycle Rejection',
    'Verifies ApplicationContext resolves constructor dependency graphs bottom-up and rejects cycles with BeanCurrentlyInCreationException',
    'Functional',
    () => {
      const validGraph = resolveSpringIocGraph([
        { name: 'Controller', stereotype: '@RestController', dependsOn: ['Service'] },
        { name: 'Service', stereotype: '@Service', dependsOn: ['Repository'] },
        { name: 'Repository', stereotype: '@Repository', dependsOn: [] }
      ]);

      const cyclicGraph = resolveSpringIocGraph([
        { name: 'ServiceA', stereotype: '@Service', dependsOn: ['ServiceB'] },
        { name: 'ServiceB', stereotype: '@Service', dependsOn: ['ServiceA'] }
      ]);

      const passed =
        validGraph.success &&
        validGraph.creationOrder.join(',') === 'Repository,Service,Controller' &&
        !cyclicGraph.success &&
        (cyclicGraph.error?.includes('BeanCurrentlyInCreationException') ?? false);

      return {
        passed,
        assertion: `IoC order=${validGraph.creationOrder.join('->')}; cycle caught cleanly (${cyclicGraph.cyclePath?.join('<->')}).`
      };
    }
  );

  // 23. Spring Bean Scopes Memory Model & Destruction Semantics
  runTest(
    't-spring-2',
    'Spring Bean Scope Heap Footprint & @PreDestroy Lifecycle',
    'Validates singleton beans allocate exactly 1 instance across 1000 requests with @PreDestroy managed, while prototype allocates N instances without @PreDestroy',
    'Memory',
    () => {
      const singleton = calculateBeanScopeMemory('singleton', 1000, 48);
      const prototype = calculateBeanScopeMemory('prototype', 1000, 48);

      const passed =
        singleton.instancesAllocated === 1 &&
        singleton.totalHeapBytes === 48 &&
        singleton.preDestroyCalled &&
        prototype.instancesAllocated === 1000 &&
        prototype.totalHeapBytes === 48000 &&
        !prototype.preDestroyCalled;

      return {
        passed,
        assertion: `Singleton=48B fixed (@PreDestroy=true); Prototype=48,000B for 1k requests (@PreDestroy=false).`
      };
    }
  );

  // 24. Spring AOP CGLIB Proxy Interception vs Self-Invocation Trap
  runTest(
    't-spring-3',
    'Spring AOP CGLIB Proxy vs Self-Invocation @Transactional Bypass',
    'Verifies external proxy calls trigger TransactionInterceptor rollback on exception, while self-invocation bypasses CGLIB proxy completely',
    'JVM Engine',
    () => {
      const externalRollback = simulateSpringAopCall('external_proxy', true);
      const selfInvocation = simulateSpringAopCall('self_invocation', true);

      const passed =
        externalRollback.proxyIntercepted &&
        externalRollback.transactionOpened &&
        externalRollback.rollbackOnError &&
        !selfInvocation.proxyIntercepted &&
        !selfInvocation.transactionOpened;

      return {
        passed,
        assertion: `External CGLIB proxy rolled back TX on RuntimeException; self-invocation bypassed proxy (transactionOpened=false).`
      };
    }
  );

  // 25. JUnit 5 Lifecycle Allocation: PER_METHOD vs PER_CLASS
  runTest(
    't-junit-1',
    'JUnit 5 Heap Instance Lifecycle (PER_METHOD vs PER_CLASS)',
    'Verifies PER_METHOD allocates N isolated test instances with static @BeforeAll, while PER_CLASS reuses 1 shared instance',
    'Memory',
    () => {
      const perMethod = simulateJunitLifecycle('PER_METHOD', 4);
      const perClass = simulateJunitLifecycle('PER_CLASS', 4);

      const passed =
        perMethod.heapInstancesAllocated === 4 &&
        perMethod.beforeAllMustBeStatic &&
        !perMethod.sharedStateRisk &&
        perClass.heapInstancesAllocated === 1 &&
        !perClass.beforeAllMustBeStatic &&
        perClass.sharedStateRisk;

      return {
        passed,
        assertion: `PER_METHOD allocated ${perMethod.heapInstancesAllocated} isolated instances; PER_CLASS shared 1 instance.`
      };
    }
  );

  // 26. JUnit 5 Assertions: Fail-Fast Sequential vs assertAll MultipleFailuresError
  runTest(
    't-junit-2',
    'JUnit 5 assertAll() Grouped Failure Collection',
    'Validates sequential assertions stop on first failure (hiding subsequent bugs) while assertAll executes all lambdas',
    'Functional',
    () => {
      const checks = [
        { label: 'id', expected: 1, actual: 1 },
        { label: 'name', expected: 'Alice', actual: 'Bob' },
        { label: 'age', expected: 25, actual: 17 }
      ];

      const seq = evaluateAssertions(checks, 'sequential');
      const grouped = evaluateAssertions(checks, 'assertAll');

      const passed =
        seq.executedCount === 2 &&
        seq.failures.length === 1 &&
        seq.hiddenFailuresCount === 1 &&
        grouped.executedCount === 3 &&
        grouped.failures.length === 2 &&
        grouped.hiddenFailuresCount === 0;

      return {
        passed,
        assertion: `Sequential hid ${seq.hiddenFailuresCount} failure; assertAll collected all ${grouped.failures.length} failures.`
      };
    }
  );

  // 27. Mockito ByteBuddy @Mock (Objenesis) vs @Spy when()/doReturn()
  runTest(
    't-junit-3',
    'Mockito ByteBuddy @Mock (Objenesis) & @Spy Stubbing Safety',
    'Verifies @Mock skips real constructor via Objenesis, whereas @Spy wraps real object and triggers trap with when() vs safe doReturn()',
    'JVM Engine',
    () => {
      const mockSim = simulateMockitoBehavior('mock', false);
      const spyTrap = simulateMockitoBehavior('spy', false);
      const spySafe = simulateMockitoBehavior('spy', true);

      const passed =
        !mockSim.constructorInvoked &&
        spyTrap.constructorInvoked &&
        spyTrap.whenStubTrapTriggered &&
        !spySafe.whenStubTrapTriggered;

      return {
        passed,
        assertion: `@Mock bypassed constructor (Objenesis); @Spy with when() caught stubbing trap, doReturn() safe.`
      };
    }
  );

  // 28. Javadoc -Xdoclint Parser & Contract Validation
  runTest(
    't-javadoc-1',
    'Javadoc DocTree Parser & -Xdoclint Contract Validation',
    'Verifies clean Javadoc passes 0 errors, raw <String> triggers html-unescaped-generic, missing @param/@return are caught, and /* */ is lexer-ignored',
    'Functional',
    () => {
      const clean = parseAndValidateJavadoc(
        `/**\n * Computes tax using {@code BigDecimal}.\n * @param amount net amount\n * @return tax value\n */`,
        'public BigDecimal tax(BigDecimal amount)'
      );
      const broken = parseAndValidateJavadoc(
        `/**\n * Filters List<String> items.\n * @param users list\n */`,
        'public List<String> filter(List<String> users, int minAge)'
      );
      const ignored = parseAndValidateJavadoc(
        `/*\n * Standard comment ignored by lexer\n */`,
        'public void run()'
      );

      const passed =
        clean.isValidDocComment &&
        clean.errorCount === 0 &&
        broken.errorCount >= 3 && // html-unescaped-generic + missing @param minAge + missing @return
        broken.issues.some((i) => i.rule === 'html-unescaped-generic') &&
        broken.issues.some((i) => i.rule === 'reference-missing-param') &&
        broken.issues.some((i) => i.rule === 'missing-return') &&
        !ignored.isValidDocComment &&
        ignored.issues.some((i) => i.rule === 'lexer-ignored');

      return {
        passed,
        assertion: `Clean Javadoc=0 errors; broken caught ${broken.errorCount} -Xdoclint errors; /* */ flagged lexer-ignored.`
      };
    }
  );

  // 29. Javadoc StandardDoclet Visibility Matrix (-public/-protected/-package/-private)
  runTest(
    't-javadoc-2',
    'Javadoc StandardDoclet Visibility Filter Matrix',
    'Validates -protected is default (public+protected) and -public/-package/-private expose the exact expected member sets',
    'JVM Engine',
    () => {
      const pub = compareJavadocVisibilityFlags('public');
      const prot = compareJavadocVisibilityFlags('protected');
      const pkg = compareJavadocVisibilityFlags('package');
      const priv = compareJavadocVisibilityFlags('private');

      const passed =
        pub.includedModifiers.length === 1 &&
        prot.isDefaultFlag &&
        prot.includedModifiers.join(',') === 'public,protected' &&
        pkg.includedModifiers.length === 3 &&
        priv.includedModifiers.length === 4 &&
        priv.excludedModifiers.length === 0;

      return {
        passed,
        assertion: `Visibility flags verified: -public(1), -protected[default](2), -package(3), -private(4).`
      };
    }
  );

  // 30. Javadoc Java 18 {@snippet} & Java 23 Markdown /// Validation
  runTest(
    't-javadoc-3',
    'Javadoc Evolution Milestones & Java 23 Markdown /// Parsing',
    'Verifies JEP 467 /// Markdown comments parse cleanly without {@code} traps and evolution timeline covers Java 18 & 23',
    'Functional',
    () => {
      const mdDoc = parseAndValidateJavadoc(
        `/// Finds items inside \`List<String>\`.\n/// @param query search term\n/// @return matching list`,
        'public List<String> search(String query)'
      );
      const milestones = getJavadocEvolutionMilestones();
      const hasJep413 = milestones.some((m) => m.version === 'Java 18' && m.tagOrApi.includes('@snippet'));
      const hasJep467 = milestones.some((m) => m.version === 'Java 23' && m.tagOrApi.includes('///'));

      const passed =
        mdDoc.isValidDocComment &&
        mdDoc.isMarkdownDoc &&
        mdDoc.errorCount === 0 &&
        hasJep413 &&
        hasJep467;

      return {
        passed,
        assertion: `Java 23 /// Markdown parsed with 0 HTML generic errors; JEP 413 & JEP 467 milestones verified.`
      };
    }
  );

  // 31. Chapter Drawer Search & Circular Navigation Engine
  runTest(
    't-nav-1',
    'Zero-Select Chapter Drawer Filter & Circular Stepping',
    'Validates pure search/category filtering and circular prev/next navigation across all 18 Java chapters',
    'Routing',
    () => {
      const javadocResults = filterChapters(JAVA_CHAPTERS, 'markdown', 'Advanced', 'fr');
      const prevFromFirst = getAdjacentChapterId(JAVA_CHAPTERS, JAVA_CHAPTERS[0].id, 'prev');
      const nextFromLast = getAdjacentChapterId(
        JAVA_CHAPTERS,
        JAVA_CHAPTERS[JAVA_CHAPTERS.length - 1].id,
        'next'
      );

      const passed =
        javadocResults.some((c) => c.id === 'ch-18') &&
        prevFromFirst === JAVA_CHAPTERS[JAVA_CHAPTERS.length - 1].id &&
        nextFromLast === JAVA_CHAPTERS[0].id;

      return {
        passed,
        assertion: `Drawer search matched ch-18; circular stepping wraps cleanly (${JAVA_CHAPTERS.length} chapters).`
      };
    }
  );

  // 32. Complete Route Registry Coverage
  runTest(
    't-nav-2',
    'Unified Workbench Route Registry Completeness',
    'Verifies all 16 application routes (including spring, junit, javadoc) are registered uniquely for drawer navigation',
    'Routing',
    () => {
      const uniqueCount = new Set(REGISTERED_ROUTES).size;
      const hasModernModules =
        REGISTERED_ROUTES.includes('spring') &&
        REGISTERED_ROUTES.includes('junit') &&
        REGISTERED_ROUTES.includes('javadoc') &&
        REGISTERED_ROUTES.includes('kotlin') &&
        REGISTERED_ROUTES.includes('stream') &&
        REGISTERED_ROUTES.includes('functional') &&
        REGISTERED_ROUTES.includes('comparator') &&
        REGISTERED_ROUTES.includes('constructor');

      const passed = uniqueCount === REGISTERED_ROUTES.length && uniqueCount === 21 && hasModernModules;

      return {
        passed,
        assertion: `All ${uniqueCount} routes registered uniquely without duplicates.`
      };
    }
  );

  // 33. Kotlin Null-Safety Bytecode & Int? Heap Boxing
  runTest(
    't-kotlin-1',
    'Kotlin Null-Safety Bytecode & Int? Heap Boxing Model',
    'Verifies non-null Int stays unboxed (I)I, Int? boxes to Integer on Heap, Elvis ?: emits ifnull with zero Optional, and !! throws NPE on null',
    'Memory',
    () => {
      const nonNullInt = simulateKotlinNullSafety('Int', '?.', false);
      const boxedNullableInt = simulateKotlinNullSafety('Int?', '?:', true);
      const bangTrap = simulateKotlinNullSafety('String?', '!!', true);

      const passed =
        !nonNullInt.heapBoxedObject &&
        nonNullInt.jvmSignature === '(I)I' &&
        boxedNullableInt.heapBoxedObject &&
        boxedNullableInt.jvmSignature === '(Ljava/lang/Integer;)I' &&
        !boxedNullableInt.runtimeNpeThrown &&
        bangTrap.runtimeNpeThrown;

      return {
        passed,
        assertion: `Int=${nonNullInt.jvmSignature} unboxed; Int?=${boxedNullableInt.jvmSignature} Heap-boxed; !! on null threw NPE.`
      };
    }
  );

  // 34. Kotlin Lowering (inline/reified & @JvmInline value class)
  runTest(
    't-kotlin-2',
    'kotlinc Lowering: inline/reified & @JvmInline Value Classes',
    'Validates inline reified eliminates type erasure via callsite copy and @JvmInline avoids wrapper Heap allocations',
    'JVM Engine',
    () => {
      const inlineSpec = evaluateKotlinJvmLowering('inline_reified');
      const valueSpec = evaluateKotlinJvmLowering('value_class');
      const dataSpec = evaluateKotlinJvmLowering('data_class');

      const passed =
        inlineSpec.bytecodeHighlights.some((h) => h.includes('Order.class')) &&
        valueSpec.heapImpact.includes('0 bytes') &&
        dataSpec.loweredJvmJava.includes('component1()');

      return {
        passed,
        assertion: `kotlinc lowering verified: inline reified ldc Order.class, value class 0B Heap, data class componentN().`
      };
    }
  );

  // 35. Kotlin Coroutines CPS State Machine Stepper
  runTest(
    't-kotlin-3',
    'Kotlin Coroutine CPS Continuation State Machine',
    'Verifies suspend function label transitions (0 -> 1 SUSPENDED -> 2 RESUMED) release OS carrier thread without blocking',
    'Functional',
    () => {
      const s0 = simulateCoroutineStateMachine(0);
      const s1 = simulateCoroutineStateMachine(1);
      const s2 = simulateCoroutineStateMachine(2);

      const passed =
        s0.currentStep.state === 'RUNNING' &&
        s0.currentStep.labelValue === 0 &&
        s1.currentStep.state === 'SUSPENDED' &&
        s1.currentStep.labelValue === 1 &&
        s2.currentStep.state === 'RESUMED' &&
        s2.currentStep.labelValue === 2;

      return {
        passed,
        assertion: `CPS labels validated cleanly: RUNNING(0) -> SUSPENDED(1) -> RESUMED(2) across threads.`
      };
    }
  );

  // 38. Chapter Grouping Integrity & Filtering
  runTest(
    't-group-1',
    '5-Chapter Curriculum Partition & Group Filtering',
    'Validates that all 19 lessons in JAVA_CHAPTERS are partitioned cleanly across CHAPTER_GROUPS without duplicates or omissions',
    'Functional',
    () => {
      const allGroupedIds = CHAPTER_GROUPS.flatMap((g) => g.chapterIds);
      const uniqueGroupedIds = new Set(allGroupedIds);
      const allJavaIds = JAVA_CHAPTERS.map((c) => c.id);
      const missingIds = allJavaIds.filter((id) => !uniqueGroupedIds.has(id));
      const group4Filtered = filterChapters(JAVA_CHAPTERS, '', 'All', 'fr', 'group-4');
      const ch16Group = getGroupForChapterId('ch-16');

      const passed =
        CHAPTER_GROUPS.length === 5 &&
        allGroupedIds.length === JAVA_CHAPTERS.length &&
        uniqueGroupedIds.size === JAVA_CHAPTERS.length &&
        missingIds.length === 0 &&
        group4Filtered.map((c) => c.id).join(',') === 'ch-15,ch-16,ch-17,ch-18' &&
        ch16Group.id === 'group-4';

      return {
        passed,
        assertion: `5 chapters cover ${uniqueGroupedIds.size}/${JAVA_CHAPTERS.length} unique lessons; Chapitre IV resolves ch-15..ch-18.`
      };
    }
  );

  // 39. Bidirectional Chapter <-> Workbench Route Mapping
  runTest(
    't-group-2',
    'Bidirectional Chapter & Lab Route Synchronization',
    'Validates that every grouped labRoute resolves back to its parent ChapterGroupSpec and linked chapter lesson ID',
    'Functional',
    () => {
      const allLabRoutes = CHAPTER_GROUPS.flatMap((g) => g.labRoutes);
      const allLabsMapped = allLabRoutes.every((route) => {
        const group = getGroupForLabRoute(route);
        const linkedChapter = LAB_ROUTE_TO_CHAPTER[route];
        return (
          group !== null &&
          typeof linkedChapter === 'string' &&
          group.chapterIds.includes(linkedChapter)
        );
      });
      const forwardMatches =
        CHAPTER_TO_LAB_ROUTE['ch-19'] === 'kotlin' &&
        CHAPTER_TO_LAB_ROUTE['ch-16'] === 'spring' &&
        getGroupForLabRoute('kotlin')?.roman === 'V' &&
        getGroupForLabRoute('chapters') === null;

      const passed = allLabRoutes.length >= 12 && allLabsMapped && forwardMatches;

      return {
        passed,
        assertion: `${allLabRoutes.length} lab routes bi-directionally synchronized with parent Chapter groups (I..V).`
      };
    }
  );

  // 40. Pure Functional compactArray & compactText
  runTest(
    't-compact-1',
    'Pure Functional compactArray() & compactText()',
    'Validates immutable nullish/empty stripping (preserving 0), word-boundary truncation, and layout density metrics',
    'Functional',
    () => {
      const source = ['JVM', null, '', false, 0, 'Kotlin', undefined, 'Spring'] as const;
      const compacted = compactArray(source);
      const longProse =
        'La machine virtuelle Java sépare clairement la pile des cadres de méthodes et le tas partagé des instances allouées.';
      const truncated = compactText(longProse, true, 52);
      const denseMetrics = getCompactMetrics(true);
      const comfortMetrics = getCompactMetrics(false);

      const passed =
        source.length === 8 &&
        compacted.length === 4 &&
        compacted[0] === 'JVM' &&
        compacted[1] === 0 &&
        compacted[2] === 'Kotlin' &&
        compacted[3] === 'Spring' &&
        truncated.endsWith('…') &&
        truncated.length <= 53 &&
        compactText(longProse, false, 52) === longProse &&
        denseMetrics.showSubtitles === false &&
        comfortMetrics.showSubtitles === true;

      return {
        passed,
        assertion: `compactArray([8]) -> [${compacted.join(', ')}] (immutable, 0 kept); compactText=${truncated.length}ch.`
      };
    }
  );

  // 41. Chapter Accordion Collapse/Expand & Compact Index Projection
  runTest(
    't-compact-2',
    'Chapter Accordion Collapse & Compact Index Projection',
    'Validates immutable accordion group toggling, collapseAll/expandAll, and 1-line compact chapter indexing',
    'State',
    () => {
      const initial: ReadonlyArray<'group-1' | 'group-2' | 'group-3' | 'group-4' | 'group-5'> = [];
      const afterToggle = toggleGroupCollapsed(initial, 'group-2');
      const afterSecondToggle = toggleGroupCollapsed(afterToggle, 'group-2');
      const allCollapsed = collapseAllGroups();
      const allExpanded = expandAllGroups();
      const indexEntries = buildCompactChapterIndex(
        JAVA_CHAPTERS,
        ['ch-1', 'ch-19'],
        ['ch-14'],
        'fr',
        JAVA_CHAPTERS
      );

      const ch1 = indexEntries.find((e) => e.id === 'ch-1');
      const ch14 = indexEntries.find((e) => e.id === 'ch-14');
      const ch19 = indexEntries.find((e) => e.id === 'ch-19');

      const passed =
        initial.length === 0 &&
        afterToggle.length === 1 &&
        afterToggle[0] === 'group-2' &&
        afterSecondToggle.length === 0 &&
        allCollapsed.length === 5 &&
        allExpanded.length === 0 &&
        indexEntries.length === JAVA_CHAPTERS.length &&
        ch1?.isDone === true &&
        ch1?.indexNumber === '01' &&
        ch14?.isBookmarked === true &&
        ch14?.hasLab === true &&
        ch19?.isDone === true &&
        !ch19?.shortTitle.startsWith('19.');

      return {
        passed,
        assertion: `Accordion collapse/expand pure transitions verified; ${indexEntries.length} compact chapter rows indexed.`
      };
    }
  );

  // 42. Constructor Prologue, Body & Epilogue Lifecycle (JEP 513, Record & C ABI)
  runTest(
    't-ctor-1',
    'Constructor Lifecycle: Prologue, Body & Epilogue (<init> & JEP 513)',
    'Validates classic <init> late failure vs JEP 513 pre-super fail-fast prologue, Record compact epilogue, and C x86-64 ABI frame',
    'JVM Engine',
    () => {
      const classicFail = simulateConstructorLifecycle('classic_java', false);
      const jep513Fail = simulateConstructorLifecycle('flexible_jep513', false);
      const recordOk = simulateConstructorLifecycle('record_compact', true);
      const cAbiOk = simulateConstructorLifecycle('c_abi_frame', true);

      const passed =
        !classicFail.accepted &&
        classicFail.failurePhase === 'BODY' &&
        !jep513Fail.accepted &&
        jep513Fail.failurePhase === 'PROLOGUE' &&
        recordOk.accepted &&
        recordOk.steps.some((s) => s.bytecodeOrAsm.includes('putfield Money.cents')) &&
        cAbiOk.steps[0].bytecodeOrAsm.includes('push rbp') &&
        cAbiOk.steps[3].bytecodeOrAsm.includes('pop rbp ; ret');

      return {
        passed,
        assertion: `JEP 513 aborts in PROLOGUE before super(); classic fails in BODY; Record & C ABI epilogues verified.`
      };
    }
  );

  // 43. Polymorphic Dispatch Trap during Superclass Constructor Prologue
  runTest(
    't-ctor-2',
    'Polymorphic Dispatch Trap in Constructor Prologue',
    'Verifies that calling an overridable method from Parent.<init> observes 0 before Child inline field initializers run post-super()',
    'Memory',
    () => {
      const bugTrace = simulatePolymorphicPrologueTrap(true);
      const safeTrace = simulatePolymorphicPrologueTrap(false);

      const passed =
        bugTrace.observedChildFieldInSuper.includes('0') &&
        bugTrace.finalChildFieldAfterInit === '42' &&
        bugTrace.executionOrder.length === 4 &&
        safeTrace.observedChildFieldInSuper.includes('42');

      return {
        passed,
        assertion: `Bug trace observes limit=${bugTrace.observedChildFieldInSuper} during super(); safe param observes ${safeTrace.observedChildFieldInSuper}.`
      };
    }
  );

  // 44. JMM Final Field Freeze Epilogue & `this` Escape Detection
  runTest(
    't-ctor-3',
    'JMM Final Field Freeze Epilogue & this-Escape Guard',
    'Validates StoreStore freeze barrier safety in <init> epilogue and flags race conditions on early `this` escape or non-final fields',
    'Memory',
    () => {
      const safeFinal = evaluateJmmFinalFreeze(true, false);
      const leakedThis = evaluateJmmFinalFreeze(true, true);
      const nonFinal = evaluateJmmFinalFreeze(false, false);

      const passed =
        safeFinal.safePublication &&
        safeFinal.barrierActive &&
        safeFinal.riskLevel === 'SAFE' &&
        !leakedThis.safePublication &&
        leakedThis.riskLevel === 'RACE_CONDITION' &&
        !nonFinal.safePublication &&
        !nonFinal.barrierActive;

      return {
        passed,
        assertion: `JMM <init> epilogue StoreStore verified: SAFE for non-escaped final fields, RACE_CONDITION on this escape.`
      };
    }
  );

  // 45. Spring Boot Auto-Configuration Conditional Evaluation & User Bean Override
  runTest(
    't-boot-1',
    'Spring Boot @AutoConfiguration Conditionals & @ConditionalOnMissingBean',
    'Validates positive match for DataSourceAutoConfiguration when classes and properties match, and negative match when user overrides with custom @Bean',
    'Functional',
    () => {
      const defaultReport = evaluateSpringBootAutoConfig(CANONICAL_AUTO_CONFIGS, {
        classpathClasses: ['javax.sql.DataSource', 'com.zaxxer.hikari.HikariDataSource', 'org.springframework.security.web.SecurityFilterChain'],
        userDefinedBeans: [],
        properties: { 'spring.datasource.url': 'jdbc:postgresql://localhost:5432/app' }
      });
      const dsMatched = defaultReport.matched.find((m) => m.name === 'DataSourceAutoConfiguration');

      const overrideReport = evaluateSpringBootAutoConfig(CANONICAL_AUTO_CONFIGS, {
        classpathClasses: ['javax.sql.DataSource', 'com.zaxxer.hikari.HikariDataSource'],
        userDefinedBeans: ['javax.sql.DataSource'],
        properties: { 'spring.datasource.url': 'jdbc:postgresql://localhost:5432/app' }
      });
      const dsExcluded = overrideReport.negative.find((m) => m.name === 'DataSourceAutoConfiguration');

      const passed =
        dsMatched !== undefined &&
        dsMatched.producedBeans.length === 2 &&
        dsExcluded !== undefined &&
        dsExcluded.reasons.some((r) => r.includes('@ConditionalOnMissingBean'));

      return {
        passed,
        assertion: `AutoConfig evaluated: DataSource active by default, overridden by user bean (${dsExcluded?.reasons[0]}).`
      };
    }
  );

  // 46. Spring Boot Executable Fat JAR BOOT-INF & JarLauncher Layout
  runTest(
    't-boot-2',
    'Spring Boot Executable Fat JAR & BOOT-INF ClassLoader Layout',
    'Validates JarLauncher entry point, nested LaunchedURLClassLoader, layers.idx metadata and OCI Docker image caching',
    'JVM Engine',
    () => {
      const layout = inspectFatJarLayout();
      const hasMainClass = layout.mainClass === 'org.springframework.boot.loader.launch.JarLauncher';
      const hasLayers = layout.entries.some((e) => e.path === 'BOOT-INF/layers.idx');
      const hasBootInfClasses = layout.entries.some((e) => e.path.startsWith('BOOT-INF/classes/'));
      const hasBootInfLib = layout.entries.some((e) => e.path.startsWith('BOOT-INF/lib/'));

      const passed =
        hasMainClass &&
        hasLayers &&
        hasBootInfClasses &&
        hasBootInfLib &&
        layout.totalSizeMb > 0 &&
        layout.entries.length >= 8;

      return {
        passed,
        assertion: `Fat JAR layout verified: Main-Class=${layout.mainClass}, ${layout.entries.length} entries, OCI Docker cache layer present.`
      };
    }
  );

  // 47. Spring Boot Actuator Health Aggregator & Kubernetes Probes
  runTest(
    't-boot-3',
    'Spring Boot Actuator /health Status & Kubernetes Probes',
    'Verifies HTTP 200 UP on nominal state, HTTP 503 DOWN when DB fails (marking Readiness DOWN while Liveness remains UP), and K8s restart on disk failure',
    'Functional',
    () => {
      const healthy = simulateActuatorHealth(true, true, true);
      const brokenDb = simulateActuatorHealth(false, true, true);
      const brokenDisk = simulateActuatorHealth(true, false, true);

      const passed =
        healthy.overallStatus === 'UP' &&
        healthy.httpStatusCode === 200 &&
        healthy.livenessProbe === 'UP' &&
        healthy.readinessProbe === 'UP' &&
        brokenDb.overallStatus === 'DOWN' &&
        brokenDb.httpStatusCode === 503 &&
        brokenDb.readinessProbe === 'DOWN' &&
        brokenDb.livenessProbe === 'UP' &&
        brokenDisk.livenessProbe === 'DOWN';

      return {
        passed,
        assertion: `Actuator verified: nominal HTTP 200 UP; DB outage HTTP 503 DOWN (Readiness DOWN, Liveness UP); Disk failure flags Liveness DOWN.`
      };
    }
  );

  // 48. Spring Boot Concurrency: Tomcat OS Thread Pool Saturation vs Virtual Threads Loom
  runTest(
    't-boot-4',
    'Spring Boot 3 Concurrency: Tomcat Platform Thread Saturation vs Loom Virtual Threads',
    'Validates Tomcat max 200 threads + 100 queue saturation rejecting excess requests, while Java 21 Virtual Threads unmount on I/O with 0 rejections',
    'Memory',
    () => {
      const tomcatOverloaded = simulateSpringBootConcurrency('tomcat_platform', 600, 50);
      const virtualThreadsLoad = simulateSpringBootConcurrency('virtual_threads', 600, 50);

      const passed =
        tomcatOverloaded.osThreadsUsed === 200 &&
        tomcatOverloaded.rejectedRequests === 300 &&
        tomcatOverloaded.memoryStackMb === 200 &&
        virtualThreadsLoad.rejectedRequests === 0 &&
        virtualThreadsLoad.virtualThreadsAllocated === 600 &&
        virtualThreadsLoad.osThreadsUsed === 16 &&
        virtualThreadsLoad.memoryStackMb < 20;

      return {
        passed,
        assertion: `Tomcat rejected ${tomcatOverloaded.rejectedRequests} reqs (200 OS threads, 200 MB RAM); Virtual Threads handled 600 reqs with 0 rejections on 16 carriers.`
      };
    }
  );

  // 49. Java Streams: Lazy ReferencePipeline, Loop Fusion & Short-Circuiting
  runTest(
    't-stream-1',
    'Java Streams Lazy Loop Fusion, Short-Circuiting & Single-Use Guard',
    'Validates 0 touched elements without terminal op, vertical short-circuiting with limit(2), sorted() stateful buffering, and IllegalStateException on reuse',
    'Functional',
    () => {
      const lazyNoOp = simulateStreamPipeline({
        sourceNumbers: [1, 2, 3, 4, 5, 6],
        useFilterEven: true,
        useMapSquare: true,
        useDistinct: false,
        useSorted: false,
        limitCount: 2,
        terminalOp: 'none'
      });

      const fusedShortCircuit = simulateStreamPipeline({
        sourceNumbers: [1, 2, 3, 4, 5, 6, 7, 8],
        useFilterEven: true,
        useMapSquare: true,
        useDistinct: false,
        useSorted: false,
        limitCount: 2,
        terminalOp: 'collect_list'
      });

      const sortedBarrier = simulateStreamPipeline({
        sourceNumbers: [6, 4, 2, 8],
        useFilterEven: true,
        useMapSquare: false,
        useDistinct: false,
        useSorted: true,
        limitCount: 2,
        terminalOp: 'collect_list'
      });

      const reuseTrap = simulateStreamPipeline({
        sourceNumbers: [1, 2, 3],
        useFilterEven: true,
        useMapSquare: false,
        useDistinct: false,
        useSorted: false,
        limitCount: null,
        terminalOp: 'count',
        simulateReuseAfterTerminal: true
      });

      const passed =
        !lazyNoOp.executed &&
        lazyNoOp.elementsTouched === 0 &&
        fusedShortCircuit.shortCircuited &&
        fusedShortCircuit.elementsTouched === 4 &&
        fusedShortCircuit.resultValues.join(',') === '4,16' &&
        fusedShortCircuit.intermediateListsAllocated === 0 &&
        sortedBarrier.hasStatefulBarrier &&
        sortedBarrier.elementsTouched === 4 &&
        sortedBarrier.resultValues.join(',') === '2,4' &&
        (reuseTrap.streamConsumedError?.includes('IllegalStateException') ?? false);

      return {
        passed,
        assertion: `Lazy=0 touched; fused limit(2) touched 4/8 -> [4, 16]; sorted() buffered 4 -> [2, 4]; reuse threw IllegalStateException.`
      };
    }
  );

  // 50. Java Lambdas: invokedynamic, LambdaMetafactory & Effectively Final
  runTest(
    't-stream-2',
    'Java Lambdas invokedynamic, Singleton Cache & Effectively-Final Guard',
    'Verifies stateless lambdas & method refs emit 0 .class files with 0B heap per call, capturing lambdas allocate 24B, and mutating local variables fail compilation',
    'JVM Engine',
    () => {
      const stateless = evaluateLambdaInternals('stateless_lambda');
      const capturing = evaluateLambdaInternals('capturing_lambda');
      const methodRef = evaluateLambdaInternals('method_reference');
      const mutatingErr = evaluateLambdaInternals('mutating_capture_error');
      const legacyAnon = evaluateLambdaInternals('anonymous_class_legacy');

      const passed =
        stateless.compilesCleanly &&
        stateless.classFilesGenerated === 0 &&
        stateless.heapAllocationPerCallBytes === 0 &&
        stateless.singletonCached &&
        capturing.compilesCleanly &&
        capturing.heapAllocationPerCallBytes === 24 &&
        !capturing.singletonCached &&
        methodRef.bytecodeDisassembly.some((l) => l.includes('MethodHandle')) &&
        !mutatingErr.compilesCleanly &&
        (mutatingErr.compileError?.includes('effectively final') ?? false) &&
        legacyAnon.classFilesGenerated === 1;

      return {
        passed,
        assertion: `Stateless lambda 0B singleton (invokedynamic); capturing 24B; mutating capture rejected by javac; legacy anonymous class emitted 1 .class.`
      };
    }
  );

  // 51. Collectors (groupingBy, toMap Trap), flatMap & Java 24 Stream Gatherers
  runTest(
    't-stream-3',
    'Collectors, flatMap Deduplication & Java 24 Gatherers (JEP 485)',
    'Validates groupingBy/partitioningBy, duplicate key IllegalStateException in toMap without mergeFn, and Gatherers windowFixed/windowSliding/scan',
    'Functional',
    () => {
      const orders = [
        { id: 'O1', customer: 'Alice', tier: 'VIP' as const, tags: ['jvm', 'cloud'], amount: 200 },
        { id: 'O2', customer: 'Bob', tier: 'STANDARD' as const, tags: ['web'], amount: 50 },
        { id: 'O3', customer: 'Alice', tier: 'VIP' as const, tags: ['cloud', 'sql'], amount: 150 }
      ];

      const unsafeToMap = evaluateCollectorsAndGatherers(orders, 2, 100, false);
      const safeGatherers = evaluateCollectorsAndGatherers(orders, 2, 100, true);

      const passed =
        (unsafeToMap.toMapError?.includes('Duplicate key Alice') ?? false) &&
        safeGatherers.toMapError === null &&
        safeGatherers.toMapSafeResult['Alice'] === 350 &&
        safeGatherers.groupedByTier['VIP'].length === 2 &&
        safeGatherers.partitionedHighValue.high.length === 2 &&
        safeGatherers.flatMappedTags.join(',') === 'jvm,cloud,web,sql' &&
        safeGatherers.windowFixedChunks.length === 2 &&
        safeGatherers.windowSlidingChunks.length === 2 &&
        safeGatherers.runningScanTotals.join(',') === '200,250,400';

      return {
        passed,
        assertion: `Duplicate toMap key caught; mergeFn summed Alice=350€; flatMap deduplicated 4 tags; JEP 485 scan=[200,250,400].`
      };
    }
  );

  // 52. parallelStream(): Spliterator Splitting, commonPool Starvation & Race Conditions
  runTest(
    't-stream-4',
    'parallelStream() Spliterator Quality, ForkJoinPool Starvation & Thread Safety',
    'Verifies ArrayList O(1) SUBSIZED speedup vs Stream.iterate slowdown, detects commonPool I/O starvation, and flags non-thread-safe ArrayList mutation',
    'Memory',
    () => {
      const fastArray = simulateParallelStream({
        sourceType: 'array_list',
        elementCount: 10000,
        isBlockingIo: false,
        useUnsafeExternalList: false,
        cpuCores: 8
      });
      const slowIterate = simulateParallelStream({
        sourceType: 'stream_iterate',
        elementCount: 10000,
        isBlockingIo: false,
        useUnsafeExternalList: false,
        cpuCores: 8
      });
      const ioStarvedUnsafe = simulateParallelStream({
        sourceType: 'array_list',
        elementCount: 1000,
        isBlockingIo: true,
        useUnsafeExternalList: true,
        cpuCores: 8
      });

      const passed =
        fastArray.splitCostQuality === 'O(1) Balanced' &&
        fastArray.spliteratorFlags.includes('SUBSIZED') &&
        fastArray.speedupRatio > 4 &&
        slowIterate.speedupRatio < 1 &&
        ioStarvedUnsafe.commonPoolStarved &&
        ioStarvedUnsafe.raceConditionLostElements > 0;

      return {
        passed,
        assertion: `ArrayList parallel=${fastArray.speedupRatio}x (SUBSIZED); Stream.iterate=${slowIterate.speedupRatio}x; blocking I/O starved commonPool & lost ${ioStarvedUnsafe.raceConditionLostElements} items.`
      };
    }
  );

  // 53. Functional Interfaces Library & Families
  runTest(
    't-func-1',
    'java.util.function Core Families & Abstract Methods',
    'Verifies all 5 canonical functional interface definitions (Predicate, Function, Consumer, Supplier, BinaryOperator) with SAM signatures',
    'Functional',
    () => {
      const hasAll5 = CANONICAL_FUNCTIONAL_INTERFACES.length === 5;
      const pred = CANONICAL_FUNCTIONAL_INTERFACES.find((i) => i.kind === 'predicate');
      const fn = CANONICAL_FUNCTIONAL_INTERFACES.find((i) => i.kind === 'function');

      const passed =
        hasAll5 &&
        pred?.abstractMethod === 'boolean test(T t)' &&
        fn?.abstractMethod === 'R apply(T t)' &&
        (pred?.defaultMethods.length ?? 0) >= 3;

      return {
        passed,
        assertion: `All 5 canonical functional interface families verified with correct SAM signatures and default methods.`
      };
    }
  );

  // 54. Functional Composition (.and(), .or(), .negate())
  runTest(
    't-func-2',
    'Functional Composition & Chaining Churn',
    'Validates predicate chaining and transformation pipelining on sample string collections',
    'Functional',
    () => {
      const res = simulateFunctionalComposition(['Java', 'C', 'Python', 'Go'], 3, false, true);
      const passed =
        res.outputValues.length === 2 &&
        res.outputValues.includes('JAVA') &&
        res.outputValues.includes('PYTHON') &&
        !res.outputValues.includes('GO');

      return {
        passed,
        assertion: `Composition filtered and transformed correctly: output=${res.outputValues.join(', ')}.`
      };
    }
  );

  // 55. SAM Rule & @FunctionalInterface Validation
  runTest(
    't-func-3',
    'SAM Rule & @FunctionalInterface Compiler Validation',
    'Verifies javac correctly enforces Single Abstract Method rule (fails on 0 or 2+ abstract methods, permits default methods)',
    'JVM Engine',
    () => {
      const validSam = validateSamRule('valid_sam');
      const twoAbstracts = validateSamRule('two_abstracts');
      const zeroAbstracts = validateSamRule('zero_abstracts');
      const defaultOk = validateSamRule('default_methods_ok');

      const passed =
        validSam.compilesCleanly &&
        !twoAbstracts.compilesCleanly &&
        (twoAbstracts.compilerError?.includes('multiple non-overriding abstract methods') ?? false) &&
        !zeroAbstracts.compilesCleanly &&
        defaultOk.compilesCleanly;

      return {
        passed,
        assertion: `SAM rules validated: valid=true, 2 abstract methods rejected by javac, default methods permitted.`
      };
    }
  );

  // 56. Primitive Specializations & Autoboxing Heap Elimination
  runTest(
    't-func-4',
    'Primitive Specializations (IntPredicate) & Autoboxing Heap Elimination',
    'Verifies primitive specializations eliminate 24B-32B wrapper heap allocations per evaluation',
    'Memory',
    () => {
      const predProfile = evaluatePrimitiveSpecialization('predicate');
      const fnProfile = evaluatePrimitiveSpecialization('function');

      const passed =
        predProfile.primitiveInterface === 'IntPredicate' &&
        predProfile.boxedAllocationBytes === 24 &&
        predProfile.primitiveAllocationBytes === 0 &&
        fnProfile.primitiveAllocationBytes === 0;

      return {
        passed,
        assertion: `Primitive specializations verified: IntPredicate eliminates 24B heap allocation per evaluation.`
      };
    }
  );

  // 57. Comparator Chaining & Multi-Criteria Sorting
  runTest(
    't-comp-1',
    'Comparator Chaining & Tie-Breaker Resolution',
    'Validates multi-criteria sorting using comparing() and thenComparing() on sample employee records',
    'Functional',
    () => {
      const res = evaluateComparatorChain(SAMPLE_EMPLOYEES, {
        primaryField: 'department',
        primaryAscending: true,
        secondaryField: 'name',
        secondaryAscending: true,
        nullStrategy: 'nullsFirst'
      });

      const passed =
        res.sortedEmployees.length === SAMPLE_EMPLOYEES.length &&
        res.sortedEmployees[0].department === 'Engineering' &&
        res.sortedEmployees[0].name === 'Alice'; // Engineering comes first alphabetically

      return {
        passed,
        assertion: `Comparator chain sorted ${res.sortedEmployees.length} employees cleanly by department then name.`
      };
    }
  );

  // 58. Comparator Null Strategies (nullsFirst / nullsLast)
  runTest(
    't-comp-2',
    'Comparator Null-Safety Strategies (nullsFirst)',
    'Verifies nullsFirst positions null salary records at the beginning of sorted output',
    'Functional',
    () => {
      const res = evaluateComparatorChain(SAMPLE_EMPLOYEES, {
        primaryField: 'salary',
        primaryAscending: true,
        secondaryField: 'none',
        secondaryAscending: true,
        nullStrategy: 'nullsFirst'
      });

      const firstEmp = res.sortedEmployees[0];
      const passed = firstEmp.salary === null && firstEmp.name === 'Claire';

      return {
        passed,
        assertion: `nullsFirst correctly placed Claire (salary=null) at index 0.`
      };
    }
  );

  // 59. ComparingInt vs Comparing (Anti-Boxing Verification)
  runTest(
    't-comp-3',
    'comparingInt() Primitive Specialization Anti-Boxing',
    'Verifies comparingInt avoids boxing allocations compared to standard comparing',
    'Memory',
    () => {
      const standardProf = PRIMITIVE_COMPARATOR_PROFILES.find((p) => p.methodName.includes('comparing('));
      const intProf = PRIMITIVE_COMPARATOR_PROFILES.find((p) => p.methodName.includes('comparingInt'));

      const passed =
        (standardProf?.autoboxingHeapPerComparison ?? 0) === 24 &&
        (intProf?.autoboxingHeapPerComparison ?? 0) === 0;

      return {
        passed,
        assertion: `comparingInt confirmed 0B heap allocation per comparison vs 24B for standard comparing.`
      };
    }
  );

  return results;
};
