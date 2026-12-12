import { Array as Arr, HashMap, Match, Option, Predicate } from "effect";
import type { Node } from "estree-jsx";

type Operation = (...values: number[]) => number;

/** Numeric `Math` constants that an authored expression may read by name. */
const MATH_CONSTANTS: HashMap.HashMap<string, number> = HashMap.fromIterable<
  string,
  number
>([
  ["E", Math.E],
  ["LN10", Math.LN10],
  ["LN2", Math.LN2],
  ["LOG10E", Math.LOG10E],
  ["LOG2E", Math.LOG2E],
  ["PI", Math.PI],
  ["SQRT1_2", Math.SQRT1_2],
  ["SQRT2", Math.SQRT2],
]);

/**
 * Deterministic `Math` functions that an authored expression may call, the
 * same set the authoring checkers accept in a graph point. `random` is absent
 * because it returns a different number on every call, and a constant must be
 * the same number on every run.
 */
const MATH_FUNCTIONS: HashMap.HashMap<string, Operation> = HashMap.fromIterable<
  string,
  Operation
>([
  ["abs", Math.abs],
  ["acos", Math.acos],
  ["acosh", Math.acosh],
  ["asin", Math.asin],
  ["asinh", Math.asinh],
  ["atan", Math.atan],
  ["atan2", Math.atan2],
  ["atanh", Math.atanh],
  ["cbrt", Math.cbrt],
  ["ceil", Math.ceil],
  ["cos", Math.cos],
  ["cosh", Math.cosh],
  ["exp", Math.exp],
  ["floor", Math.floor],
  ["fround", Math.fround],
  ["hypot", Math.hypot],
  ["log", Math.log],
  ["log10", Math.log10],
  ["log1p", Math.log1p],
  ["log2", Math.log2],
  ["max", Math.max],
  ["min", Math.min],
  ["pow", Math.pow],
  ["round", Math.round],
  ["sign", Math.sign],
  ["sin", Math.sin],
  ["sinh", Math.sinh],
  ["sqrt", Math.sqrt],
  ["tan", Math.tan],
  ["tanh", Math.tanh],
  ["trunc", Math.trunc],
]);

/** Unary operators that keep a number a number, with JavaScript semantics. */
const UNARY_OPERATORS: HashMap.HashMap<string, Operation> =
  HashMap.fromIterable<string, Operation>([
    ["+", (value) => +value],
    ["-", (value) => -value],
  ]);

/** Binary arithmetic operators, with the exact semantics JavaScript gives. */
const BINARY_OPERATORS: HashMap.HashMap<string, Operation> =
  HashMap.fromIterable<string, Operation>([
    ["%", (left, right) => left % right],
    ["*", (left, right) => left * right],
    ["**", (left, right) => left ** right],
    ["+", (left, right) => left + right],
    ["-", (left, right) => left - right],
    ["/", (left, right) => left / right],
  ]);

/** Looks up one plain `Math.name` access in a table, or nothing for any other node. */
function mathMember<Value>(
  node: Node,
  table: HashMap.HashMap<string, Value>
): Value | undefined {
  return node.type === "MemberExpression" &&
    !node.computed &&
    node.object.type === "Identifier" &&
    node.object.name === "Math" &&
    node.property.type === "Identifier"
    ? table.pipe(HashMap.get(node.property.name), Option.getOrUndefined)
    : undefined;
}

/** Applies one operation when it exists and every operand is itself constant. */
function operate(
  operation: Operation | undefined,
  operands: readonly Node[]
): number | undefined {
  const values = Arr.map(operands, evaluate);
  return operation && Arr.every(values, Predicate.isNumber)
    ? operation(...values)
    : undefined;
}

/** Evaluates one node to a number, or to nothing when it is not constant. */
const evaluate: (node: Node) => number | undefined = Match.type<Node>().pipe(
  Match.discriminators("type")({
    BinaryExpression: (node) =>
      operate(
        BINARY_OPERATORS.pipe(
          HashMap.get(node.operator),
          Option.getOrUndefined
        ),
        [node.left, node.right]
      ),
    CallExpression: (node) =>
      operate(mathMember(node.callee, MATH_FUNCTIONS), node.arguments),
    Literal: (node): number | undefined =>
      Predicate.isNumber(node.value) ? node.value : undefined,
    MemberExpression: (node) => mathMember(node, MATH_CONSTANTS),
    UnaryExpression: (node) =>
      operate(
        UNARY_OPERATORS.pipe(HashMap.get(node.operator), Option.getOrUndefined),
        [node.argument]
      ),
  }),
  Match.orElse(() => undefined)
);

/**
 * Folds one constant numeric expression into the finite number it denotes.
 *
 * The expression may hold only numeric literals, the arithmetic operators, and
 * the `Math` constants and functions above, so folding never runs authored
 * code. It applies the same operators and functions that the renderer's
 * JavaScript applies when it evaluates the same source.
 */
export function foldNumber(node: Node): number | undefined {
  const value = evaluate(node);
  return Predicate.isNumber(value) && Number.isFinite(value)
    ? value
    : undefined;
}
