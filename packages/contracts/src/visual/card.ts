import { Array as Arr, Predicate, Record as Rec, Schema } from "effect";

import type { RichText } from "#contracts/assessment/inline";
import { PlainTextSchema } from "#contracts/assessment/scalar";
import { atMostVisible } from "#contracts/visual/length";

/**
 * The schema of rich text in one document kind. Every kind decodes rich text
 * to the same inline nodes, whatever form it writes them in: an assessment
 * stores them as they are, and a lesson writes them as elements of its tree.
 */
export type RichSlot<Encoded = unknown> = Schema.Codec<RichText, Encoded>;

/**
 * Plain text a component draws as a string: an axis label, a tab, or the name
 * a screen reader announces. It is trimmed and never empty.
 */
export const TextSchema = PlainTextSchema;

/**
 * The words every card shows, each rich text: its title and description above
 * the visual.
 */
export function cardFields<E>(rich: RichSlot<E>) {
  return {
    description: rich,
    title: rich,
  };
}

/**
 * The words of one component for each of its fixed options, such as the
 * samples of a lab: one value for every identifier, and no other key.
 */
export function byIds<
  const Ids extends readonly [string, ...string[]],
  Value extends Schema.Top,
>(ids: Ids, value: Value) {
  return Schema.Record(Schema.Literals(ids), value);
}

/**
 * The words of one component for the options a document picks from a fixed
 * list, such as the items a lab shows: at most one value for each identifier.
 * `namesEach` checks that the picked options and the named ones are the same.
 */
export function byPickedIds<
  const Ids extends readonly [string, ...string[]],
  Value extends Schema.Top,
>(ids: Ids, value: Value) {
  return Schema.Record(Schema.Literals(ids), Schema.optionalKey(value));
}

/**
 * Checks that words written with `byPickedIds` name every picked option and
 * no other one, so no option goes unnamed and no word goes unused.
 */
export function namesEach(
  picked: readonly string[],
  words: Readonly<Record<string, unknown>>
) {
  return (
    Rec.size(words) === Arr.dedupe(picked).length &&
    Arr.every(picked, (id) => Predicate.hasProperty(words, id))
  );
}

/** One fact a lab lists: a plain label and a rich value. */
export function factSchema<E>(rich: RichSlot<E>) {
  return Schema.Struct({ label: TextSchema, value: rich });
}

/** How a kinematics lab writes a decimal number: with a comma or a dot. */
export const DecimalSeparatorSchema = Schema.Literals(["comma", "dot"]);
