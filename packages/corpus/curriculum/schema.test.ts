import { describe, expect, it } from "@effect/vitest";
import { Array as Arr, Effect, Exit, Schema } from "effect";

import { cambridgeInternationalCurriculum } from "#corpus/curriculum/cambridge-international/source";
import { merdekaCurriculum } from "#corpus/curriculum/merdeka/source";
import {
  CurriculumSourceSchema,
  classNode,
  courseNode,
  defineCurriculum,
  materialNode,
  stageNode,
  subjectNode,
  unitNode,
} from "#corpus/curriculum/schema";
import { singaporeMoeCurriculum } from "#corpus/curriculum/singapore-moe/source";
import { unitedStatesCurriculum } from "#corpus/curriculum/united-states/source";
import {
  citedOutcomes,
  hubCurriculumWithDescription,
  INVALID_HUB_DESCRIPTIONS,
  curriculumTranslations as translations,
} from "#corpus/test/curriculum";

describe("curriculum schema", () => {
  it.effect("defines every structure level and a nested material leaf", () =>
    Effect.gen(function* () {
      const leaf = materialNode({
        key: "function-concept",
        level: "lesson",
        materialKeys: ["lesson.mathematics.function-concept"],
        order: 1,
        outcomes: citedOutcomes,
      });
      const nodes = [
        ...Arr.map(
          [
            [classNode, "class"],
            [subjectNode, "subject"],
            [courseNode, "course"],
            [stageNode, "stage"],
          ] as const,
          ([make, name], index) =>
            make({
              key: `${name}-node`,
              order: index + 1,
              translations: translations(name),
            })
        ),
        unitNode({
          children: [leaf],
          key: "unit-node",
          levelBand: "upper-secondary",
          order: 5,
          translations: translations("unit"),
        }),
      ];
      const curriculum = yield* defineCurriculum({
        programKey: "merdeka",
        tree: nodes,
      });

      expect(Arr.map(nodes, ({ level }) => level)).toEqual([
        "class",
        "subject",
        "course",
        "stage",
        "unit",
      ]);
      expect(curriculum.tree[4]).toMatchObject({
        children: [{ key: "function-concept" }],
        key: "unit-node",
      });
    })
  );

  it.effect("rejects malformed keys and empty material references", () =>
    Effect.gen(function* () {
      const invalidKey = yield* defineCurriculum({
        programKey: "merdeka",
        tree: [
          unitNode({
            key: "Invalid Node",
            order: 1,
            translations: translations("invalid"),
          }),
        ],
      }).pipe(Effect.flip);
      const emptyMaterial = Schema.decodeUnknownExit(CurriculumSourceSchema)({
        programKey: "merdeka",
        tree: [
          {
            key: "empty-material",
            level: "lesson",
            materialKeys: [],
            order: 1,
            outcomes: citedOutcomes,
          },
        ],
      });

      expect(invalidKey).toMatchObject({ _tag: "CurriculumDecodeError" });
      expect(String(invalidKey.cause)).toContain(
        "Invalid curriculum node key."
      );
      expect(Exit.isFailure(emptyMaterial)).toBe(true);
    })
  );

  it.effect("rejects a mapping without an official citation", () =>
    Effect.sync(() => {
      const mapping = {
        key: "uncited-material",
        level: "lesson",
        materialKeys: ["lesson.mathematics.matrix"],
        order: 1,
      };
      /** Decodes a tree holding only the given mapping. */
      const decode = (node: object) =>
        Schema.decodeUnknownExit(CurriculumSourceSchema)({
          programKey: "merdeka",
          tree: [node],
        });

      expect(Exit.isFailure(decode(mapping))).toBe(true);
      expect(Exit.isFailure(decode({ ...mapping, outcomes: [] }))).toBe(true);
      expect(
        Arr.every(
          ["matriks.pdf", "http://buku.example.id/matriks.pdf"],
          (url) =>
            Exit.isFailure(
              decode({
                ...mapping,
                outcomes: [{ citation: "Buku Matematika", code: "Bab 1", url }],
              })
            )
        )
      ).toBe(true);
      expect(
        Exit.isSuccess(decode({ ...mapping, outcomes: citedOutcomes }))
      ).toBe(true);
    })
  );

  it.effect("requires every material inside exactly one level band", () =>
    Effect.gen(function* () {
      const leaf = materialNode({
        key: "banded-material",
        level: "lesson",
        materialKeys: ["lesson.mathematics.matrix"],
        order: 1,
        outcomes: citedOutcomes,
      });
      const [unbanded, nested] = yield* Effect.all([
        defineCurriculum({
          programKey: "merdeka",
          tree: [
            unitNode({
              children: [leaf],
              key: "unbanded-unit",
              order: 1,
              translations: translations("unbanded"),
            }),
          ],
        }).pipe(Effect.flip),
        defineCurriculum({
          programKey: "merdeka",
          tree: [
            classNode({
              children: [
                unitNode({
                  children: [leaf],
                  key: "nested-unit",
                  levelBand: "lower-secondary",
                  order: 1,
                  translations: translations("nested"),
                }),
              ],
              key: "banded-class",
              levelBand: "upper-secondary",
              order: 1,
              translations: translations("banded"),
            }),
          ],
        }).pipe(Effect.flip),
      ]);

      expect(unbanded).toMatchObject({
        _tag: "CurriculumLevelBandError",
        nodeKey: "banded-material",
        reason: "missing",
      });
      expect(nested).toMatchObject({
        _tag: "CurriculumLevelBandError",
        nodeKey: "nested-unit",
        reason: "nested",
      });
    })
  );

  it.effect("reports duplicate identities anywhere in a recursive tree", () =>
    Effect.gen(function* () {
      const error = yield* defineCurriculum({
        programKey: "merdeka",
        tree: [
          unitNode({
            children: [
              unitNode({
                key: "duplicate-node",
                order: 1,
                translations: translations("child"),
              }),
            ],
            key: "duplicate-node",
            order: 1,
            translations: translations("parent"),
          }),
        ],
      }).pipe(Effect.flip);

      expect(error).toMatchObject({
        _tag: "CurriculumDuplicateError",
        nodeKey: "duplicate-node",
        programKey: "merdeka",
      });
    })
  );

  it.effect("validates every authored curriculum source", () =>
    Effect.gen(function* () {
      const curricula = yield* Effect.all([
        cambridgeInternationalCurriculum,
        merdekaCurriculum,
        singaporeMoeCurriculum,
        unitedStatesCurriculum,
      ]);

      expect(Arr.map(curricula, ({ programKey }) => programKey)).toEqual([
        "cambridge-international",
        "merdeka",
        "singapore-moe",
        "united-states",
      ]);
    })
  );

  it.effect(
    "accepts optional hub descriptions and rejects empty, overlong, or multiline values",
    () =>
      Effect.gen(function* () {
        const description =
          "Core mathematics topics for Class 10 under Kurikulum Merdeka.";
        const base = translations("math");
        const curriculum = yield* defineCurriculum({
          programKey: "merdeka",
          tree: [
            subjectNode({
              key: "class-10-math",
              order: 1,
              translations: {
                en: { ...base.en, description },
                id: { ...base.id, description: "x".repeat(220) },
              },
            }),
            subjectNode({
              key: "class-10-physics",
              order: 2,
              translations: translations("physics"),
            }),
          ],
        });
        const [described, plain] = curriculum.tree;
        expect(
          described && "translations" in described
            ? described.translations.en?.description
            : undefined
        ).toBe(description);
        expect(
          plain && "translations" in plain
            ? "description" in (plain.translations.en ?? {})
            : true
        ).toBe(false);

        const decode = Schema.decodeUnknownExit(CurriculumSourceSchema);
        expect(
          Arr.every(INVALID_HUB_DESCRIPTIONS, (value) =>
            Exit.isFailure(decode(hubCurriculumWithDescription(value)))
          )
        ).toBe(true);
      })
  );
});
