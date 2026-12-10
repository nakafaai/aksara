import { NodeServices } from "@effect/platform-node";
import { expect, layer } from "@effect/vitest";
import {
  Array as Arr,
  Effect,
  FileSystem,
  HashMap,
  HashSet,
  Option,
  Path,
  PlatformError,
} from "effect";

import { decodeMaterialRegistry } from "#corpus/material/registry";
import {
  decodeMaterialSources,
  readMaterialDocument,
} from "#corpus/material/source";
import { CHECKOUT_ROOT } from "#corpus/test/root";

/** Resolves the corpus root through the platform-neutral path service. */
const resolveCorpusRoot = Effect.map(Path.Path, (path) =>
  path.resolve(import.meta.dirname, "..", "..", "..")
);

/** Loads checked-in material fixtures through the Node Effect services. */
const loadMaterialFixtures = Effect.fn(
  "AksaraCorpus.test.loadMaterialFixtures"
)(function* () {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const corpusRoot = yield* resolveCorpusRoot;
  const entries = yield* decodeMaterialRegistry({
    checkoutRoot: CHECKOUT_ROOT,
  });
  const sources = yield* Effect.forEach(entries, (entry) =>
    Effect.gen(function* () {
      const absolutePath = path.resolve(corpusRoot, entry.sourcePath);
      const source = yield* fileSystem.readFileString(absolutePath);
      return [absolutePath, source] as const;
    })
  );

  return { entries, sourceByPath: HashMap.fromIterable(sources) } as const;
});

/** Provides deterministic file reads for every checked-in material body. */
function fileLayer(sources: HashMap.HashMap<string, string>) {
  return FileSystem.layerNoop({
    readFileString: (path) => {
      const source = sources.pipe(HashMap.get(path), Option.getOrUndefined);
      if (source !== undefined) {
        return Effect.succeed(source);
      }
      return Effect.fail(
        PlatformError.systemError({
          _tag: "NotFound",
          method: "readFileString",
          module: "FileSystem",
          pathOrDescriptor: path,
        })
      );
    },
  });
}

/** Reads every material through the production Effect Platform seam. */
function readSources(
  entries: Effect.Success<ReturnType<typeof decodeMaterialRegistry>>,
  sources: HashMap.HashMap<string, string>
) {
  return Effect.gen(function* () {
    const corpusRoot = yield* resolveCorpusRoot;
    return yield* Effect.forEach(entries, (entry) =>
      readMaterialDocument(corpusRoot, entry)
    );
  }).pipe(Effect.provide([fileLayer(sources), Path.layer]));
}

layer(NodeServices.layer)("material source", (it) => {
  it.effect(
    "composes every real lesson source without hiding section bodies",
    () =>
      Effect.gen(function* () {
        const sources = yield* decodeMaterialSources({
          checkoutRoot: CHECKOUT_ROOT,
        });

        expect(Arr.every(sources, ({ sections }) => sections.length > 0)).toBe(
          true
        );
        expect(
          HashSet.size(HashSet.fromIterable(Arr.map(sources, ({ key }) => key)))
        ).toBe(sources.length);
        expect(
          HashSet.size(
            HashSet.fromIterable(Arr.map(sources, ({ assetRoot }) => assetRoot))
          )
        ).toBe(sources.length);

        const sectionsWithEvidence = Arr.flatMap(sources, ({ sections }) =>
          Arr.filter(sections, ({ evidenceUrls }) => evidenceUrls !== undefined)
        );
        const catalogEvidenceUrls = Arr.flatMap(
          sectionsWithEvidence,
          ({ evidenceUrls }) => evidenceUrls ?? []
        );
        expect(sectionsWithEvidence.length).toBeGreaterThan(0);
        expect(catalogEvidenceUrls.length).toBeGreaterThanOrEqual(
          sectionsWithEvidence.length
        );
        expect(
          Arr.every(
            sectionsWithEvidence,
            ({ evidenceUrls }) =>
              evidenceUrls !== undefined &&
              HashSet.size(HashSet.fromIterable(evidenceUrls)) ===
                evidenceUrls.length
          )
        ).toBe(true);

        const evidenceByContentKey = HashMap.fromIterable(
          Arr.flatMap(sources, ({ assetRoot, sections }) =>
            Arr.map(
              sections,
              ({
                evidenceUrls,
                slug,
              }): readonly [string, readonly string[] | undefined] => [
                `${assetRoot}/${slug}`,
                evidenceUrls,
              ]
            )
          )
        );
        const entries = yield* decodeMaterialRegistry({
          checkoutRoot: CHECKOUT_ROOT,
        });
        expect(Arr.some(entries, (entry) => "evidenceUrls" in entry)).toBe(
          false
        );
        const citedEntries = Arr.filter(
          entries,
          ({ route }) => route.evidenceUrls !== undefined
        );
        const uncitedEntries = Arr.filter(
          entries,
          ({ route }) => !("evidenceUrls" in route)
        );
        expect(citedEntries.length).toBeGreaterThan(0);
        expect(uncitedEntries.length).toBeGreaterThan(0);
        expect(citedEntries.length + uncitedEntries.length).toBe(
          entries.length
        );
        expect(
          Arr.every(entries, ({ route }) => {
            const expected = evidenceByContentKey.pipe(
              HashMap.get(route.contentKey),
              Option.getOrUndefined
            );
            return expected === undefined
              ? !("evidenceUrls" in route)
              : Arr.every(
                  expected,
                  (url, index) => route.evidenceUrls?.[index] === url
                ) && route.evidenceUrls?.length === expected.length;
          })
        ).toBe(true);
      })
  );

  it.effect("maps an invalid injected catalog to one typed failure", () =>
    Effect.gen(function* () {
      const error = yield* decodeMaterialSources({ sources: null }).pipe(
        Effect.flip
      );

      expect(error._tag).toBe("MaterialCatalogError");
    })
  );

  it.effect(
    "reads every locale body byte-exactly from its signed source path",
    () =>
      Effect.gen(function* () {
        const path = yield* Path.Path;
        const corpusRoot = yield* resolveCorpusRoot;
        const { entries, sourceByPath } = yield* loadMaterialFixtures();
        const documents = yield* readSources(entries, sourceByPath);

        expect(Arr.map(documents, ({ sourcePath }) => sourcePath)).toEqual(
          Arr.map(entries, ({ sourcePath }) => sourcePath)
        );
        expect(
          Arr.every(
            documents,
            ({ rawMdx, sourcePath }) =>
              rawMdx ===
              sourceByPath.pipe(
                HashMap.get(path.resolve(corpusRoot, sourcePath)),
                Option.getOrUndefined
              )
          )
        ).toBe(true);
        expect(Arr.every(documents, ({ rawMdx }) => rawMdx.length > 0)).toBe(
          true
        );
      })
  );

  it.effect("maps one missing reviewed source file to a typed failure", () =>
    Effect.gen(function* () {
      const corpusRoot = yield* resolveCorpusRoot;
      const { entries } = yield* loadMaterialFixtures();
      const [entry] = entries;
      expect(entry).toBeDefined();
      if (entry === undefined) {
        return;
      }

      const error = yield* readMaterialDocument(corpusRoot, entry).pipe(
        Effect.provide([
          fileLayer(HashMap.empty<string, string>()),
          Path.layer,
        ]),
        Effect.flip
      );

      expect(error).toMatchObject({
        _tag: "MaterialReadError",
        sourcePath: entry.sourcePath,
      });
    })
  );
});
