import { CorpusSourcePathSchema } from "@nakafa/aksara-contracts/ids";
import type { AppLocale } from "@nakafa/aksara-contracts/locale";
import type { LearningProgram } from "@nakafa/aksara-contracts/program/spec";
import { LearningProgramKeySchema } from "@nakafa/aksara-contracts/program/spec";
import { Array as Arr, Effect, HashMap, Option, Schema } from "effect";

/** Curriculum routes cannot be derived from the supplied source ownership. */
export class CurriculumRouteError extends Schema.TaggedError<
  CurriculumRouteError,
  { readonly brand: unique symbol }
>()("CurriculumRouteError", {
  code: Schema.Literals(["curriculum", "program", "translation"]),
  programKey: LearningProgramKeySchema,
  value: Schema.String,
}) {}

/** Finds a curriculum-tree program or fails with its missing ownership. */
export const requireCurriculumProgram = Effect.fn(
  "AksaraCorpus.requireCurriculumProgram"
)(function* (
  programByKey: HashMap.HashMap<string, LearningProgram>,
  programKey: typeof LearningProgramKeySchema.Type
) {
  const program = programByKey.pipe(
    HashMap.get(programKey),
    Option.getOrUndefined
  );
  if (program?.navigation.model === "curriculum-tree") {
    return program;
  }
  return yield* new CurriculumRouteError({
    code: "program",
    programKey,
    value: program?.navigation.model ?? "missing",
  });
});

/** Resolves one required locale translation from a decoded program row. */
export const requireProgramTranslation = Effect.fn(
  "AksaraCorpus.requireProgramTranslation"
)(function* (program: LearningProgram, appLocale: AppLocale) {
  const translation = Arr.findFirst(
    program.translations,
    (candidate) => candidate.appLocale === appLocale
  );
  if (Option.isSome(translation)) {
    return translation.value;
  }
  return yield* new CurriculumRouteError({
    code: "translation",
    programKey: program.key,
    value: appLocale,
  });
});

/** Derives the reviewed corpus directory owned by one program tree. */
export function curriculumSourcePath(
  programKey: typeof LearningProgramKeySchema.Type
) {
  return CorpusSourcePathSchema.make(
    `packages/corpus/curriculum/${programKey}`
  );
}
