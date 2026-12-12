import {
  Array as Arr,
  Effect,
  MutableHashMap,
  MutableHashSet,
  MutableList,
  Option,
  Order,
  Record as Rec,
  Schema,
} from "effect";
import type { TaskSource } from "#corpus/question-bank/item";
import { itemVersions } from "#corpus/question-bank/item";
import type { QuestionPrompt } from "#corpus/question-bank/prompt";
import { readQuestionPrompts } from "#corpus/question-bank/prompt";
import {
  FormulaPairsSchema,
  formulaPairs,
  formulaShapes,
  MATH_ATTRIBUTE_PATTERN,
} from "#corpus/question-bank/similarity/formula";
import { collect, pairs } from "#corpus/question-bank/similarity/group";
import type { Print } from "#corpus/question-bank/similarity/print";
import {
  PrintSchema,
  score,
  shingles,
} from "#corpus/question-bank/similarity/print";
import type { QuestionSet } from "#corpus/question-bank/source";

const TAG_PATTERN = /<[^>]+>/gu;
const PARAGRAPH_PATTERN = /\n\s*\n/u;
const COMMAND_PATTERN = /\\(?<command>[a-z]+)/gu;
const SYMBOL_PATTERN = /[{}()[\]$^_=+\-*/,.;:!?"'`|<>“”„‘’]/gu;
const NUMBER_PATTERN = /\d+/gu;
const SPACE_PATTERN = /\s+/u;
const PASSAGE_WORDS = 25;
const COMMON_SHINGLE = 64;

/** Splits one text into comparable words, optionally masking every number. */
function words(text: string, mask: boolean) {
  const spaced = text
    .toLowerCase()
    .replace(COMMAND_PATTERN, " \\$1 ")
    .replace(SYMBOL_PATTERN, " ");
  const masked = mask ? spaced.replace(NUMBER_PATTERN, "#") : spaced;
  return Arr.filter(masked.split(SPACE_PATTERN), (word) => word.length > 0);
}

/** Prints one text in both comparison forms. */
function print(text: string): Print {
  return {
    exact: shingles(words(text, false)),
    masked: shingles(words(text, true)),
  };
}

/** One pair of questions or passages that read too much alike. */
const SimilarityMatchSchema = Schema.Struct({
  exact: Schema.Finite,
  first: Schema.String,
  masked: Schema.Finite,
  score: Schema.Finite,
  second: Schema.String,
});
export type SimilarityMatch = typeof SimilarityMatchSchema.Type;

/** Every item and passage pair at or above the threshold, highest first. */
const SimilarityReportSchema = Schema.Struct({
  formulas: FormulaPairsSchema,
  items: Schema.Array(SimilarityMatchSchema),
  passages: Schema.Array(SimilarityMatchSchema),
});
type SimilarityReport = typeof SimilarityReportSchema.Type;

/** One prompt with its own wording separated from the passage it shares. */
const UnitSchema = Schema.Struct({
  formulas: Schema.HashSet(Schema.String),
  full: PrintSchema,
  id: Schema.Finite,
  locale: Schema.String,
  own: PrintSchema,
  root: Schema.String,
  set: Schema.String,
  stimulus: Schema.Array(Schema.String),
});
type Unit = typeof UnitSchema.Type;

/** Reads the visible paragraphs of one prompt, math included. */
function paragraphs(rawMdx: string) {
  const text = rawMdx
    .replace(MATH_ATTRIBUTE_PATTERN, " $1 ")
    .replace(TAG_PATTERN, " ");
  const parts = Arr.map(text.split(PARAGRAPH_PATTERN), (part) => part.trim());
  return Arr.filter(parts, (part) => part.length > 0);
}

/**
 * Lists every option, column, and statement a learner reads with the prompt. A
 * numeric entry shows only its unit, which is no wording of its own, and the
 * parts of an item word themselves in the prompt.
 */
function labels(task: TaskSource): readonly string[] {
  if (task.kind === "numericEntry" || task.kind === "parts") {
    return [];
  }
  if (task.kind === "matrix") {
    return [...task.columns, ...Arr.map(task.statements, ({ label }) => label)];
  }
  return Arr.map(task.options, ({ label }) => label);
}

/** Names the set directory that owns one question directory. */
function setOf(root: string) {
  return root.slice(0, root.lastIndexOf("/"));
}

/** Separates each prompt's shared passage from its own question wording. */
function units(prompts: readonly QuestionPrompt[]) {
  const groups = MutableHashMap.empty<string, QuestionPrompt[]>();
  for (const prompt of prompts) {
    const key = `${setOf(prompt.source.sourceRoot)}\n${prompt.language}`;
    MutableHashMap.set(groups, key, [
      ...groups.pipe(
        MutableHashMap.get(key),
        Option.getOrElse(() => [])
      ),
      prompt,
    ]);
  }
  return Arr.flatMap([...MutableHashMap.values(groups)], (members) => {
    const read = Arr.map(members, (prompt) => ({
      list: paragraphs(prompt.rawMdx),
      prompt,
    }));
    const counts = MutableHashMap.empty<string, number>();
    for (const part of Arr.flatMap(read, ({ list }) => Arr.dedupe(list))) {
      MutableHashMap.set(
        counts,
        part,
        counts.pipe(
          MutableHashMap.get(part),
          Option.getOrElse(() => 0)
        ) + 1
      );
    }
    /** A paragraph is shared unless exactly one prompt in the set uses it. */
    const isShared = (part: string) =>
      counts.pipe(MutableHashMap.get(part), Option.getOrUndefined) !== 1;
    return Arr.map(read, ({ list, prompt }): Omit<Unit, "id"> => {
      const answers = Arr.flatMap(
        itemVersions(prompt.source.item.versions),
        ({ task }) => labels(task)
      );
      const own = Arr.filter(list, (part) => !isShared(part));
      return {
        formulas: formulaShapes(prompt.rawMdx, answers),
        full: print(Arr.join([...list, ...answers], " ")),
        locale: prompt.language,
        own: print(Arr.join([...own, ...answers], " ")),
        root: prompt.source.sourceRoot,
        set: setOf(prompt.source.sourceRoot),
        stimulus: Arr.filter(list, isShared),
      };
    });
  });
}

/** Compares siblings by their own wording and other sets by the whole item. */
function itemMatches(
  all: readonly Unit[],
  isTarget: (root: string) => boolean,
  threshold: number
) {
  const sets = MutableHashMap.empty<string, MutableList.MutableList<Unit>>();
  const shared = MutableHashMap.empty<string, MutableList.MutableList<Unit>>();
  for (const unit of all) {
    collect(sets, `${unit.set}\n${unit.locale}`, unit);
    for (const shingle of unit.full.masked) {
      collect(shared, `${unit.locale}\n${shingle}`, unit);
    }
  }
  const siblingGroups = Arr.map(
    [...MutableHashMap.values(sets)],
    MutableList.toArray
  );
  const sharedGroups = Arr.map(
    [...MutableHashMap.values(shared)],
    MutableList.toArray
  );
  const groups = [
    ...siblingGroups,
    ...Arr.filter(sharedGroups, ({ length }) => length <= COMMON_SHINGLE),
  ];
  const seen = MutableHashSet.empty<string>();
  const matches = MutableList.make<SimilarityMatch>();
  for (const group of groups) {
    for (const { left, right } of pairs(group, ({ root }) => isTarget(root))) {
      const key = `${left.id}\n${right.id}`;
      if (MutableHashSet.has(seen, key)) {
        continue;
      }
      MutableHashSet.add(seen, key);
      const sibling = left.set === right.set;
      const match = sibling
        ? score(left.root, left.own, right.root, right.own)
        : score(left.root, left.full, right.root, right.full);
      if (match.score >= threshold) {
        MutableList.append(matches, match);
      }
    }
  }
  return MutableList.toArray(matches);
}

/** One passage shared inside a set, with the questions that share it. */
const PassageSchema = Schema.Struct({
  locale: Schema.String,
  members: Schema.String.pipe(Schema.Array, Schema.mutable),
  print: PrintSchema,
  set: Schema.String,
});
type Passage = typeof PassageSchema.Type;

/** Names one shared passage by its set and the questions that use it. */
function passageName({ members, set }: Passage) {
  return `${set} (${Arr.join(members, ", ")})`;
}

/** Joins the shared paragraphs of one unit into the text that keys its passage. */
function passageText(unit: Unit) {
  return Arr.join(unit.stimulus, " ");
}

/** Groups the units that share one passage text inside one set and locale. */
function sharedPassages(all: readonly Unit[]) {
  const groups = Arr.groupBy(
    Arr.filter(
      all,
      (unit) => words(passageText(unit), false).length >= PASSAGE_WORDS
    ),
    (unit) => `${unit.set}\n${unit.locale}\n${passageText(unit)}`
  );
  return Arr.map(Rec.values(groups), (group): Passage => {
    const [first] = group;
    return {
      locale: first.locale,
      members: Arr.map(group, (unit) => unit.root.slice(unit.set.length + 1)),
      print: print(passageText(first)),
      set: first.set,
    };
  });
}

/** Compares every shared passage with the passages of other sets. */
function passageMatches(
  all: readonly Unit[],
  isTarget: (root: string) => boolean,
  threshold: number
) {
  const candidates = Arr.filter(
    pairs(sharedPassages(all), ({ set }) => isTarget(set)),
    ({ left, right }) => left.set !== right.set && left.locale === right.locale
  );
  const matches = Arr.map(candidates, ({ left, right }) =>
    score(passageName(left), left.print, passageName(right), right.print)
  );
  return Arr.filter(matches, (match) => match.score >= threshold);
}

/** Orders matches from the most similar, then by path. */
const RANKING = Order.combineAll([
  Order.flip(
    Order.mapInput(Order.Number, (match: SimilarityMatch) => match.score)
  ),
  Order.mapInput(Order.String, (match: SimilarityMatch) => match.first),
  Order.mapInput(Order.String, (match: SimilarityMatch) => match.second),
]);

/**
 * Finds questions and passages under a target that read like others in the
 * bank, and questions in any language that repeat another set's formulas.
 */
export const scanQuestionSimilarity = Effect.fn(
  "AksaraCorpus.scanQuestionSimilarity"
)(function* (
  corpusRoot: string,
  sets: readonly QuestionSet[],
  target: string,
  threshold: number
) {
  const prompts = yield* readQuestionPrompts(corpusRoot, sets);
  const all = Arr.map(units(prompts), (unit, id): Unit => ({ ...unit, id }));
  /** Targets the directory itself and everything beneath it. */
  const isTarget = (root: string) =>
    root === target || root.startsWith(`${target}/`);
  return {
    formulas: formulaPairs(all, isTarget, threshold),
    items: Arr.sort(itemMatches(all, isTarget, threshold), RANKING),
    passages: Arr.sort(passageMatches(all, isTarget, threshold), RANKING),
  } satisfies SimilarityReport;
});
