import { NodeServices } from "@effect/platform-node";
import { expect, layer } from "@effect/vitest";
import { AppLocaleSchema } from "@nakafa/aksara-contracts/locale";
import { Effect, Schema } from "effect";
import {
  decodeMaterialDomains,
  requireMaterialDomain,
} from "#corpus/material/domain";
import { requireSuccessors, retiredPaths } from "#corpus/material/retired";
import { LessonMaterialSourceSchema } from "#corpus/material/schema";
import { lessonMaterialSource } from "#corpus/test/material";

/** The representative lesson with two retired sections that moved into its one live section. */
function retiringSource(successor = "function-concept") {
  return Schema.decodeSync(LessonMaterialSourceSchema)({
    ...lessonMaterialSource(),
    retired: [
      {
        routeSlugs: {
          de: "alter-begriff",
          en: "old-concept",
          id: "konsep-lama",
        },
        slug: "old-concept",
        successor,
      },
      { routeSlugs: { en: "early-concept" }, slug: "early", successor },
    ],
  });
}

layer(NodeServices.layer)("retired material sections", (it) => {
  it.effect(
    "lists the old paths that move to a section, in code-unit order, only in the locales each retired section had",
    () =>
      Effect.gen(function* () {
        const source = retiringSource();
        const descriptor = yield* requireMaterialDomain(
          yield* decodeMaterialDomains(),
          source.domain,
          source.key
        );
        const [section] = source.sections;
        const paths = (locale: "de" | "en" | "id") =>
          retiredPaths(
            source,
            descriptor,
            section,
            AppLocaleSchema.make(locale)
          );

        expect(yield* paths("en")).toEqual([
          "subjects/mathematics/function-composition-inverse-function/early-concept",
          "subjects/mathematics/function-composition-inverse-function/old-concept",
        ]);
        expect(yield* paths("id")).toEqual([
          "materi/matematika/fungsi-komposisi-dan-fungsi-invers/konsep-lama",
        ]);
        expect(
          yield* retiredPaths(
            lessonMaterialSource(),
            descriptor,
            section,
            AppLocaleSchema.make("en")
          )
        ).toEqual([]);
      })
  );

  it.effect(
    "accepts successors that are live sections and refuses any other",
    () =>
      Effect.gen(function* () {
        yield* requireSuccessors(retiringSource());
        yield* requireSuccessors(lessonMaterialSource());
        const refused = yield* Effect.flip(
          requireSuccessors(retiringSource("deleted-section"))
        );
        expect(refused).toMatchObject({
          _tag: "MaterialSuccessorError",
          materialKey:
            "lesson.mathematics.function-composition-inverse-function",
          retired: "old-concept",
          successor: "deleted-section",
        });
      })
  );
});
