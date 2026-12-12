import { NodeServices } from "@effect/platform-node";
import { expect, layer } from "@effect/vitest";
import { CorpusSourcePathSchema } from "@nakafa/aksara-contracts/ids";
import {
  ACTIVE_APP_LOCALES,
  ActiveAppLocaleListSchema,
  ActiveAppLocaleSchema,
  APP_LOCALE_CODES,
} from "@nakafa/aksara-contracts/locale";
import { Array as Arr, Effect, FileSystem, HashSet, Order } from "effect";

import {
  decodeMaterialDomains,
  MaterialDomainMissingError,
} from "#corpus/material/domain";
import { decodeMaterialPreviewEntry } from "#corpus/material/preview";
import { decodeMaterialRegistry } from "#corpus/material/registry";
import {
  earthScienceMaterialSource,
  lessonMaterialEntries,
  lessonMaterialSource,
  REPRESENTATIVE_MATERIAL_KEYS,
  REPRESENTATIVE_MATERIAL_PATHS,
} from "#corpus/test/material";
import { CHECKOUT_ROOT } from "#corpus/test/root";

const englishIndonesianLocales = ActiveAppLocaleListSchema.make([
  ActiveAppLocaleSchema.make("en"),
  ActiveAppLocaleSchema.make("id"),
]);

/** Decodes injected sources for one explicit publication locale subset. */
function decodeEmbeddedRegistry(input: unknown) {
  return decodeMaterialRegistry(
    { sources: input },
    undefined,
    englishIndonesianLocales
  );
}

/** Returns one typed registry failure for native Effect test composition. */
function rejectRegistry(input: unknown) {
  return decodeEmbeddedRegistry(input).pipe(Effect.flip);
}

layer(NodeServices.layer)("material registry", (it) => {
  it.effect(
    "projects every authored body onto its source path and every lesson into every locale",
    () =>
      Effect.gen(function* () {
        const fileSystem = yield* FileSystem.FileSystem;
        const entries = yield* decodeMaterialRegistry({
          checkoutRoot: CHECKOUT_ROOT,
        });
        const lessonPaths = yield* fileSystem.glob(
          "packages/corpus/material/lesson/**/*.mdx",
          { root: CHECKOUT_ROOT }
        );
        const authoredPaths = Arr.sort(
          Arr.filter(lessonPaths, (sourcePath) =>
            Arr.some(APP_LOCALE_CODES, (locale) =>
              sourcePath.endsWith(`/${locale}.mdx`)
            )
          ),
          Order.String
        );
        const projectedPaths = Arr.sort(
          Arr.map(entries, ({ sourcePath }) => sourcePath),
          Order.String
        );

        const lessonCount = HashSet.size(
          HashSet.fromIterable(
            Arr.map(entries, ({ route }) => route.contentKey)
          )
        );
        for (const locale of ACTIVE_APP_LOCALES) {
          expect(
            Arr.filter(entries, ({ route }) => route.appLocale === locale)
          ).toHaveLength(lessonCount);
        }
        expect(projectedPaths).toEqual(authoredPaths);

        const representativeKeys = HashSet.fromIterable<string>(
          REPRESENTATIVE_MATERIAL_KEYS
        );
        expect(
          Arr.map(
            Arr.filter(entries, ({ route }) =>
              HashSet.has(representativeKeys, route.contentKey)
            ),
            ({ route }) => route.publicPath
          )
        ).toEqual(REPRESENTATIVE_MATERIAL_PATHS);
      })
  );

  it.effect(
    "derives exact localized routes and projects optional section evidence URLs",
    () =>
      Effect.gen(function* () {
        const base = lessonMaterialSource();
        expect(yield* decodeEmbeddedRegistry([base])).toEqual(
          lessonMaterialEntries()
        );
        const evidenceUrls = [
          "https://example.edu/source-a",
          "https://example.edu/source-b",
        ] as const;
        const [first] = base.sections;
        const entries = yield* decodeEmbeddedRegistry([
          {
            ...base,
            sections: [
              { ...first, evidenceUrls },
              {
                routeSlugs: { de: "werte", en: "values", id: "nilai" },
                slug: "values",
              },
            ],
          },
        ]);
        const cited = Arr.filter(
          entries,
          ({ route }) => route.sectionKey === "function-concept"
        );
        const uncited = Arr.filter(
          entries,
          ({ route }) => route.sectionKey === "values"
        );
        expect([cited.length, uncited.length]).toEqual([2, 2]);
        expect(Arr.map(cited, ({ route }) => route.evidenceUrls)).toEqual([
          evidenceUrls,
          evidenceUrls,
        ]);
        expect(
          Arr.every(uncited, ({ route }) => !("evidenceUrls" in route))
        ).toBe(true);
      })
  );

  it.effect(
    "projects German metadata from the same source-owned locale maps",
    () =>
      Effect.gen(function* () {
        const entries = yield* decodeMaterialRegistry(
          { sources: [lessonMaterialSource()] },
          yield* decodeMaterialDomains(),
          ActiveAppLocaleListSchema.make([ActiveAppLocaleSchema.make("de")])
        );
        expect(entries).toHaveLength(1);
        expect(entries[0]?.route).toMatchObject({
          appLocale: "de",
          publicPath:
            "faecher/mathematik/funktionskomposition-und-umkehrfunktion/funktionsbegriff",
        });
      })
  );

  it.effect("expands a generic domain through one corpus descriptor", () =>
    Effect.gen(function* () {
      const domains = yield* decodeMaterialDomains([
        {
          key: "earth-science",
          rendererDomain: "physics",
          routeSlugs: { en: "earth-science", id: "ilmu-bumi" },
        },
      ]);
      const entries = yield* decodeMaterialRegistry(
        { sources: [earthScienceMaterialSource()] },
        domains,
        englishIndonesianLocales
      );

      expect(entries).toHaveLength(2);
      expect(Arr.map(entries, ({ route }) => route.publicPath)).toEqual([
        "subjects/earth-science/geology/rocks",
        "materi/ilmu-bumi/geologi/batuan",
      ]);
    })
  );

  it.effect("rejects a source whose domain has no reviewed descriptor", () =>
    Effect.gen(function* () {
      const error = yield* decodeMaterialRegistry(
        { sources: [lessonMaterialSource()] },
        [],
        englishIndonesianLocales
      ).pipe(Effect.flip);

      expect(error).toBeInstanceOf(MaterialDomainMissingError);
      expect(error).toMatchObject({
        key: "mathematics",
        owner: "lesson.mathematics.function-composition-inverse-function",
      });
    })
  );

  it.effect(
    "maps malformed catalogs and invalid projections to typed failures",
    () =>
      Effect.gen(function* () {
        const malformed = yield* rejectRegistry(null);
        const invalidSource = {
          ...lessonMaterialSource(),
          assetRoot: `material/lesson/mathematics/${"a".repeat(490)}`,
        };
        const [overlong, preview] = yield* Effect.all([
          rejectRegistry([invalidSource]),
          decodeMaterialPreviewEntry(
            CorpusSourcePathSchema.make(
              `packages/corpus/${invalidSource.assetRoot}/function-concept/en.mdx`
            ),
            { sources: [invalidSource] }
          ).pipe(Effect.flip),
        ]);

        expect(malformed._tag).toBe("MaterialCatalogError");
        expect(overlong._tag).toBe("MaterialRegistryError");
        expect(preview._tag).toBe("MaterialRegistryError");
      })
  );

  it.effect("rejects duplicate material keys and asset roots", () =>
    Effect.gen(function* () {
      const base = lessonMaterialSource();
      const [duplicateKey, duplicateRoot] = yield* Effect.all([
        rejectRegistry([
          base,
          {
            ...base,
            assetRoot: "material/lesson/mathematics/alternate-functions",
            slug: "alternate-functions",
          },
        ]),
        rejectRegistry([
          base,
          {
            ...base,
            key: "lesson.mathematics.alternate-functions",
            slug: "alternate-functions",
          },
        ]),
      ]);
      expect(duplicateKey).toMatchObject({
        _tag: "MaterialKeyError",
        materialKey: base.key,
      });
      expect(duplicateRoot).toMatchObject({
        _tag: "MaterialRootError",
        assetRoot: base.assetRoot,
      });
    })
  );

  it.effect("rejects duplicate locale heads and public routes", () =>
    Effect.gen(function* () {
      const source = lessonMaterialSource();
      const [section] = source.sections;
      const [duplicateHead, duplicateRoute] = yield* Effect.all([
        rejectRegistry([{ ...source, sections: [section, section] }]),
        rejectRegistry([
          source,
          {
            ...source,
            assetRoot: "material/lesson/mathematics/alternate-functions",
            key: "lesson.mathematics.alternate-functions",
            sections: [{ ...section, slug: "alternate-section" }],
            slug: "alternate-functions",
          },
        ]),
      ]);
      expect(duplicateHead).toMatchObject({
        _tag: "MaterialIdentityError",
        artifactLocale: "en",
      });
      expect(duplicateRoute).toMatchObject({
        _tag: "MaterialRouteError",
        appLocale: "en",
        publicPath:
          "subjects/mathematics/function-composition-inverse-function/function-concept",
      });
    })
  );

  it.effect(
    "moves each retired section's old routes onto its successor and refuses one that collides or has no successor",
    () =>
      Effect.gen(function* () {
        const source = lessonMaterialSource();
        const retired = {
          routeSlugs: { en: "old-concept", id: "konsep-lama" },
          slug: "old-concept",
          successor: "function-concept",
        };
        const entries = yield* decodeEmbeddedRegistry([
          { ...source, retired: [retired] },
        ]);
        expect(
          Arr.map(entries, ({ route }) => [route.appLocale, route.formerPaths])
        ).toEqual([
          [
            "en",
            [
              "subjects/mathematics/function-composition-inverse-function/old-concept",
            ],
          ],
          [
            "id",
            [
              "materi/matematika/fungsi-komposisi-dan-fungsi-invers/konsep-lama",
            ],
          ],
        ]);

        const values = {
          routeSlugs: { de: "werte", en: "values", id: "nilai" },
          slug: "values",
        };
        const [self, collision, orphan] = yield* Effect.all([
          rejectRegistry([
            {
              ...source,
              retired: [{ ...retired, routeSlugs: { en: "function-concept" } }],
            },
          ]),
          rejectRegistry([
            {
              ...source,
              retired: [{ ...retired, routeSlugs: { en: "values" } }],
              sections: [...source.sections, values],
            },
          ]),
          rejectRegistry([
            { ...source, retired: [{ ...retired, successor: "missing" }] },
          ]),
        ]);
        expect(self).toMatchObject({ _tag: "MaterialRegistryError" });
        expect(collision).toMatchObject({
          _tag: "MaterialRouteError",
          appLocale: "en",
          publicPath:
            "subjects/mathematics/function-composition-inverse-function/values",
        });
        expect(orphan).toMatchObject({
          _tag: "MaterialSuccessorError",
          retired: "old-concept",
          successor: "missing",
        });
      })
  );

  it.effect("allows an empty source catalog without inventing entries", () =>
    Effect.gen(function* () {
      expect(yield* decodeEmbeddedRegistry([])).toEqual([]);
    })
  );
});
