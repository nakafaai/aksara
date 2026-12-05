import { Array as Arr, Effect, MutableHashMap, Option, Schema } from "effect";

import type { QuestionSet } from "#corpus/question-bank/source";
import { tuDarmstadtEntranceReadiness } from "#corpus/tryout/germany/entrance/readiness/darmstadt";
import { kaiserslauternEntranceReadiness } from "#corpus/tryout/germany/entrance/readiness/kaiserslautern";
import { tuDarmstadtFspReadiness } from "#corpus/tryout/germany/feststellungspruefung/readiness/darmstadt";
import { snbtReadiness } from "#corpus/tryout/indonesia/snbt/readiness";
import { tkaAdvancedMathematicsReadiness } from "#corpus/tryout/indonesia/tka/readiness/advanced";
import { tkaCompulsoryMathematicsReadiness } from "#corpus/tryout/indonesia/tka/readiness/compulsory";
import { tkaEnglishReadiness } from "#corpus/tryout/indonesia/tka/readiness/english";
import { tkaIndonesianReadiness } from "#corpus/tryout/indonesia/tka/readiness/indonesian";
import { spmBiologyReadiness } from "#corpus/tryout/malaysia/spm/readiness/biology";
import { spmChemistryReadiness } from "#corpus/tryout/malaysia/spm/readiness/chemistry";
import { spmPhysicsReadiness } from "#corpus/tryout/malaysia/spm/readiness/physics";
import { validateAssessmentQuestionReadiness } from "#corpus/tryout/readiness/inventory";
import type { AssessmentReadiness } from "#corpus/tryout/readiness/schema";
import type { ExamSource } from "#corpus/tryout/schema";

const readinessPrograms = [
  snbtReadiness,
  tkaCompulsoryMathematicsReadiness,
  tkaIndonesianReadiness,
  tkaEnglishReadiness,
  tkaAdvancedMathematicsReadiness,
  tuDarmstadtEntranceReadiness,
  kaiserslauternEntranceReadiness,
  tuDarmstadtFspReadiness,
  spmPhysicsReadiness,
  spmChemistryReadiness,
  spmBiologyReadiness,
];

/** Returns the country and exam identity owned by one readiness gate. */
function readinessIdentity(
  readiness: Pick<AssessmentReadiness, "countryKey" | "examKey" | "trackKey">
) {
  return `${readiness.countryKey}\0${readiness.examKey}\0${readiness.trackKey}`;
}

/** An active exam lacks one unique source-backed readiness gate. */
export class AssessmentReadinessRegistryError extends Schema.TaggedError<
  AssessmentReadinessRegistryError,
  { readonly brand: unique symbol }
>()("AssessmentReadinessRegistryError", {
  count: Schema.Int.pipe(Schema.check(Schema.isGreaterThanOrEqualTo(0))),
  identity: Schema.String,
}) {}

/** Indexes one unique readiness owner for every declared assessment. */
const indexAssessmentReadiness = Effect.fn(
  "AksaraCorpus.indexAssessmentReadiness"
)(function* (readiness: readonly AssessmentReadiness[]) {
  const indexed = MutableHashMap.empty<string, AssessmentReadiness>();
  for (const entry of readiness) {
    const identity = readinessIdentity(entry);
    if (MutableHashMap.has(indexed, identity)) {
      return yield* new AssessmentReadinessRegistryError({
        count: 2,
        identity,
      });
    }
    MutableHashMap.set(indexed, identity, entry);
  }
  return indexed;
});

/** Validates explicit readiness entries against active source and item facts. */
export const validateAssessmentReadinessEntries = Effect.fn(
  "AksaraCorpus.validateAssessmentReadinessEntries"
)(function* (
  readiness: readonly AssessmentReadiness[],
  sources: readonly ExamSource[],
  sets: readonly QuestionSet[]
) {
  const available = yield* indexAssessmentReadiness(readiness);
  for (const source of sources) {
    for (const track of source.tracks) {
      const identity = readinessIdentity({ ...source, trackKey: track.key });
      const selected = available.pipe(
        MutableHashMap.get(identity),
        Option.getOrUndefined
      );
      if (selected === undefined) {
        return yield* new AssessmentReadinessRegistryError({
          count: 0,
          identity,
        });
      }
      yield* validateAssessmentQuestionReadiness(source, selected, sets);
      MutableHashMap.remove(available, identity);
    }
  }
  const orphan = available.pipe(
    MutableHashMap.values,
    Arr.fromIterable,
    Arr.head,
    Option.getOrUndefined
  );
  if (orphan !== undefined) {
    return yield* new AssessmentReadinessRegistryError({
      count: 0,
      identity: readinessIdentity(orphan),
    });
  }
  return readiness satisfies readonly AssessmentReadiness[];
});

/** Validates every active exam and item inventory against one readiness gate. */
export const validateAssessmentReadinessRegistry = Effect.fn(
  "AksaraCorpus.validateAssessmentReadinessRegistry"
)(function* (sources: readonly ExamSource[], sets: readonly QuestionSet[]) {
  const readiness = yield* Effect.all(readinessPrograms);
  return yield* validateAssessmentReadinessEntries(readiness, sources, sets);
});
