import { NodeServices } from "@effect/platform-node";
import { ContentKeySchema } from "@nakafa/aksara-contracts/ids";
import { hashContentProjection } from "@nakafa/aksara-contracts/projection/hash";
import type { MaterialHead } from "@nakafa/aksara-contracts/release/head";
import { MaterialHeadSchema } from "@nakafa/aksara-contracts/release/head";
import type { PublicationScope } from "@nakafa/aksara-contracts/release/snapshot/scope";
import { PublicationScopeSchema } from "@nakafa/aksara-contracts/release/snapshot/scope";
import { RendererManifestEnvelopeSchema } from "@nakafa/aksara-contracts/renderer/contract";
import { createRendererManifest } from "@nakafa/aksara-contracts/renderer/manifest";
import {
  Array as Arr,
  Context,
  Effect,
  FileSystem,
  HashMap,
  Layer,
  Path,
  Schema,
  Stream,
} from "effect";
import { prepareMaterialPublication } from "#publisher/material/publication";
import { testFileLayer } from "#test/files";
import { materialSlicePaths } from "#test/material/slice";
import { testRendererDomains } from "#test/renderer";

export const [atomEnglishPath, , englishPath] = materialSlicePaths;
export const functionContentKey = ContentKeySchema.make(
  "material/lesson/mathematics/function-composition-inverse-function/function-concept"
);
export const materialFamilyScope = PublicationScopeSchema.make({
  families: ["material"],
  snapshots: [],
});

const MaterialPublicationInputSchema = Schema.Struct({
  heads: Schema.Array(MaterialHeadSchema),
  renderer: Schema.optionalKey(Schema.Unknown),
  scope: Schema.optional(PublicationScopeSchema),
  sources: Schema.Tuple([Schema.String, Schema.String]).pipe(
    Schema.Array,
    Schema.optionalKey
  ),
});

type MaterialPublicationInput = typeof MaterialPublicationInputSchema.Type;

const MaterialFixtureSourceSchema = Schema.Struct({
  checkoutRoot: Schema.String,
  rendererManifest: RendererManifestEnvelopeSchema,
  sources: Schema.Array(Schema.Tuple([Schema.String, Schema.String])),
});

type MaterialFixtureSource = typeof MaterialFixtureSourceSchema.Type;

/** Creates a valid manifest while varying only the current mathematics component set. */
export const materialManifest = Effect.fn("MaterialTest.manifest")(
  (mathematics: readonly string[] = ["FunctionMachine"]) =>
    createRendererManifest({
      base: [
        "BlockMath",
        "Highlight",
        "InlineMath",
        "MathContainer",
        "MathVisual",
      ],
      domains: testRendererDomains({
        chemistry: [
          "AlkaliWaterLab",
          "AtomShellLab",
          "BohrEmissionLab",
          "IonFormationLab",
          "OrbitalCloudLab",
        ],
        mathematics,
      }),
      publishedDomains: ["chemistry", "mathematics"],
    })
);

/** Collects material transitions with one already loaded source fixture. */
const collectMaterialPublicationFrom = Effect.fn("MaterialTest.collectFrom")(
  (fixture: MaterialFixtureSource, input: MaterialPublicationInput) =>
    Effect.scoped(
      Effect.gen(function* () {
        const publication = yield* prepareMaterialPublication({
          checkoutRoot: fixture.checkoutRoot,
          published: Stream.fromIterable(input.heads),
          rendererManifest: input.renderer ?? fixture.rendererManifest,
          scope: input.scope,
        });
        return yield* publication.records.pipe(
          Stream.runCollect,
          Effect.map((records) => [...records])
        );
      })
    ).pipe(
      Effect.provide([
        testFileLayer(input.sources ?? fixture.sources),
        Path.layer,
      ])
    )
);

/** Collects the complete result catalog with one loaded source fixture. */
const collectMaterialResultFrom = Effect.fn("MaterialTest.collectResultFrom")(
  (
    fixture: MaterialFixtureSource,
    input: {
      readonly heads: readonly MaterialHead[];
      readonly scope: PublicationScope;
      readonly sources?: MaterialPublicationInput["sources"];
    }
  ) =>
    Effect.scoped(
      Effect.gen(function* () {
        const publication = yield* prepareMaterialPublication({
          checkoutRoot: fixture.checkoutRoot,
          published: Stream.fromIterable(input.heads),
          rendererManifest: fixture.rendererManifest,
          scope: input.scope,
        });
        return yield* publication.result.pipe(
          Stream.runCollect,
          Effect.map((heads) => [...heads])
        );
      })
    ).pipe(
      Effect.provide([
        testFileLayer(input.sources ?? fixture.sources),
        Path.layer,
      ])
    )
);

/** Collects canonical routes with one loaded source fixture. */
const collectMaterialRoutesFrom = Effect.fn("MaterialTest.collectRoutesFrom")(
  (fixture: MaterialFixtureSource, input: MaterialPublicationInput) =>
    Effect.scoped(
      Effect.gen(function* () {
        const publication = yield* prepareMaterialPublication({
          checkoutRoot: fixture.checkoutRoot,
          published: Stream.fromIterable(input.heads),
          rendererManifest: input.renderer ?? fixture.rendererManifest,
          scope: input.scope,
        });
        return yield* publication.routes.pipe(
          Stream.runCollect,
          Effect.map((routes) => [...routes])
        );
      })
    ).pipe(
      Effect.provide([
        testFileLayer(input.sources ?? fixture.sources),
        Path.layer,
      ])
    )
);

/** Returns one material planning failure with one loaded source fixture. */
const rejectMaterialPublicationFrom = Effect.fn("MaterialTest.rejectFrom")(
  (
    fixture: MaterialFixtureSource,
    heads: readonly MaterialHead[],
    scope?: PublicationScope | undefined
  ) =>
    Effect.scoped(
      prepareMaterialPublication({
        checkoutRoot: fixture.checkoutRoot,
        published: Stream.fromIterable(heads),
        rendererManifest: fixture.rendererManifest,
        scope,
      })
    ).pipe(
      Effect.provide([testFileLayer(fixture.sources), Path.layer]),
      Effect.flip
    )
);

/** Derives authoritative compact heads from material publication records. */
const deriveMaterialHeads = Effect.fn("MaterialTest.deriveHeads")(function* (
  records: Effect.Success<ReturnType<typeof collectMaterialPublicationFrom>>
) {
  const upserts = Arr.flatMap(records, ({ record }) =>
    "payload" in record ? [record] : []
  );
  return yield* Effect.forEach(upserts, (record) =>
    hashContentProjection(record.projection).pipe(
      Effect.map((projectionHash) =>
        MaterialHeadSchema.make({
          artifactHash: record.change.artifactHash,
          artifactLocale: record.change.artifactLocale,
          compilerConfigHash: record.payload.compilerConfigHash,
          contentKey: record.change.contentKey,
          delivery: record.change.delivery,
          family: "material",
          projectionHash,
          publicPath: record.projection.publicPath,
          rendererDomain: record.change.rendererDomain,
          sourceHash: record.payload.sourceHash,
          sourcePath: record.change.sourcePath,
        })
      )
    )
  );
});

/** Loads the real material slice and memoizes its first publication. */
const makeMaterialTestFixtures = Effect.fn("MaterialTest.makeFixtures")(() =>
  Effect.gen(function* () {
    const fileSystem = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const workingDirectory = yield* Effect.sync(() => process.cwd());
    const checkoutRoot = path.resolve(workingDirectory, "..", "..");
    const sourceRows = yield* Effect.forEach(
      materialSlicePaths,
      (sourcePath) => {
        const absolutePath = path.resolve(checkoutRoot, sourcePath);
        return fileSystem
          .readFileString(absolutePath)
          .pipe(
            Effect.map((source) => [sourcePath, absolutePath, source] as const)
          );
      }
    );
    const absolutePaths = HashMap.fromIterable<string, string>(
      Arr.map(sourceRows, ([sourcePath, absolutePath]) => [
        sourcePath,
        absolutePath,
      ])
    );
    const sources = Arr.map(
      sourceRows,
      ([, absolutePath, source]) => [absolutePath, source] as const
    );
    const rendererManifest = yield* materialManifest();
    const fixture = { checkoutRoot, rendererManifest, sources };
    const initialRecords = yield* Effect.cached(
      collectMaterialPublicationFrom(fixture, { heads: [] })
    );

    return { ...fixture, absolutePaths, initialRecords };
  })
);

/** Shared scoped material fixture for direct Effect Vitest suites. */
export class MaterialTestFixtures extends Context.Service<
  MaterialTestFixtures,
  Effect.Success<ReturnType<typeof makeMaterialTestFixtures>>
>()("@nakafa/aksara-publisher/test/material/spec/MaterialTestFixtures") {}

export const materialTestLayer: Layer.Layer<MaterialTestFixtures> =
  Layer.effect(MaterialTestFixtures, makeMaterialTestFixtures()).pipe(
    Layer.provide(NodeServices.layer),
    Layer.orDie
  );

/** Collects material transitions through exact source and platform layers. */
export const collectMaterialPublication = Effect.fn("MaterialTest.collect")(
  (input: MaterialPublicationInput) =>
    Effect.flatMap(MaterialTestFixtures, (fixture) =>
      collectMaterialPublicationFrom(fixture, input)
    )
);

/** Collects the complete result catalog produced by one material scope. */
export const collectMaterialResult = Effect.fn("MaterialTest.collectResult")(
  (input: {
    readonly heads: readonly MaterialHead[];
    readonly scope: PublicationScope;
    readonly sources?: MaterialPublicationInput["sources"];
  }) =>
    Effect.flatMap(MaterialTestFixtures, (fixture) =>
      collectMaterialResultFrom(fixture, input)
    )
);

/** Collects canonical route transitions from one material publication. */
export const collectMaterialRoutes = Effect.fn("MaterialTest.collectRoutes")(
  (input: MaterialPublicationInput) =>
    Effect.flatMap(MaterialTestFixtures, (fixture) =>
      collectMaterialRoutesFrom(fixture, input)
    )
);

/** Returns one authoritative material planning failure. */
export const rejectMaterialPublication = Effect.fn("MaterialTest.reject")(
  (heads: readonly MaterialHead[], scope?: PublicationScope | undefined) =>
    Effect.flatMap(MaterialTestFixtures, (fixture) =>
      rejectMaterialPublicationFrom(fixture, heads, scope)
    )
);

/** Derives authoritative compact heads from every registered real document. */
export const publishedMaterialHeads = Effect.fn("MaterialTest.publishedHeads")(
  function* () {
    const fixture = yield* MaterialTestFixtures;
    return yield* deriveMaterialHeads(yield* fixture.initialRecords);
  }
);
