import { NodeServices } from "@effect/platform-node";
import { beforeEach, describe, expect, it } from "@effect/vitest";
import { RendererManifestEnvelopeSchema } from "@nakafa/aksara-contracts/renderer/contract";
import { createRendererManifest } from "@nakafa/aksara-contracts/renderer/manifest";
import { Array as Arr, Effect, Redacted, Schema, Stream } from "effect";
import { HttpClient } from "effect/http";
import { makeProductionActivation } from "#cli/activation";
import { captureClient } from "#test/http";
import { RENDERER_MANIFEST } from "#test/real";
import { gitBundle } from "#test/target";

const ActivationCallsSchema = Schema.Struct({
  endpoint: Schema.mutableKey(Schema.String),
  fetches: Schema.mutableKey(Schema.Finite),
  renderer: RendererManifestEnvelopeSchema.pipe(
    Schema.UndefinedOr,
    Schema.mutableKey
  ),
  token: Schema.mutableKey(Schema.String),
});
type ActivationCalls = typeof ActivationCallsSchema.Type;
const calls = vi.hoisted(
  (): ActivationCalls => ({
    endpoint: "",
    fetches: 0,
    renderer: undefined,
    token: "",
  })
);
vi.mock("#cli/production/renderer", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("#cli/production/renderer")>();
  const { Effect: TestEffect, Redacted: TestRedacted } = await import("effect");
  return {
    ...original,
    fetchProductionRenderer: (
      endpoint: URL,
      token: Redacted.Redacted<string>
    ) => {
      calls.endpoint = endpoint.href;
      calls.fetches += 1;
      calls.token = TestRedacted.value(token);
      return calls.renderer === undefined
        ? TestEffect.die("Missing test renderer.")
        : TestEffect.succeed(calls.renderer);
    },
  };
});

/** Creates one activation service through its captured HTTP boundary. */
const makeActivation = makeProductionActivation({
  endpoint: new URL("https://www.example.test/api/internal/content/renderer"),
  releaseDispatch: {
    output: "/tmp/aksara-step-output",
    surface: "deployed",
  },
  token: Redacted.make("renderer-token"),
}).pipe(
  Effect.provideService(
    HttpClient.HttpClient,
    captureClient(() => Effect.die("Unexpected dispatch request.")).client
  ),
  Effect.provide(NodeServices.layer)
);

/** Creates one activation for a target that deploys no site. */
const makeAbsentActivation = makeProductionActivation({
  endpoint: new URL("https://www.example.test/api/internal/content/renderer"),
  releaseDispatch: { surface: "none" },
  token: Redacted.make("renderer-token"),
}).pipe(
  Effect.provideService(
    HttpClient.HttpClient,
    captureClient(() => Effect.die("Unexpected dispatch request.")).client
  ),
  Effect.provide(NodeServices.layer)
);

/** Creates one compatible additive live renderer for the frozen bundle. */
const additiveRenderer = () =>
  createRendererManifest({
    base: [...RENDERER_MANIFEST.base, "RuntimePairProbe"],
    domains: RENDERER_MANIFEST.domains,
    publishedDomains: RENDERER_MANIFEST.publishedDomains,
  });

beforeEach(() => {
  calls.endpoint = "";
  calls.fetches = 0;
  calls.renderer = RENDERER_MANIFEST;
  calls.token = "";
});

describe("production activation", () => {
  it.effect(
    "fetches and validates the live renderer immediately before commit",
    () =>
      Effect.gen(function* () {
        const BUNDLE = yield* gitBundle("release-next");
        const activation = yield* makeActivation;
        expect(yield* activation.verify(BUNDLE, "exact")).toBeUndefined();
        expect(calls).toMatchObject({
          endpoint: "https://www.example.test/api/internal/content/renderer",
          fetches: 1,
          token: "renderer-token",
        });
      })
  );

  it.effect("dispatches nothing for a target that deploys no site", () =>
    Effect.gen(function* () {
      const BUNDLE = yield* gitBundle("release-next");
      const activation = yield* makeAbsentActivation;
      expect(
        yield* activation.invalidate({
          cacheChanges: Stream.make({ scope: "material" }),
          release: BUNDLE.release,
        })
      ).toBeUndefined();
    })
  );

  it.effect("accepts a compatible additive renderer deployment", () =>
    Effect.gen(function* () {
      const BUNDLE = yield* gitBundle("release-next");
      const activation = yield* makeActivation;
      calls.renderer = yield* additiveRenderer();

      expect(yield* activation.verify(BUNDLE, "compatible")).toBeUndefined();
      expect(calls.fetches).toBe(1);
    })
  );

  it.effect("rejects renderer drift for an exact preflight", () =>
    Effect.gen(function* () {
      const BUNDLE = yield* gitBundle("release-next");
      const activation = yield* makeActivation;
      calls.renderer = yield* additiveRenderer();

      expect(
        yield* Effect.flip(activation.verify(BUNDLE, "exact"))
      ).toMatchObject({
        _tag: "PublicationActivationError",
        phase: "preflight",
        releaseId: "release-next",
      });
      expect(calls.fetches).toBe(1);
    })
  );

  it.effect("fails closed without exposing incompatibility details", () =>
    Effect.gen(function* () {
      const BUNDLE = yield* gitBundle("release-next");
      const activation = yield* makeActivation;
      calls.renderer = yield* createRendererManifest({
        base: Arr.drop(RENDERER_MANIFEST.base, 1),
        domains: RENDERER_MANIFEST.domains,
        publishedDomains: RENDERER_MANIFEST.publishedDomains,
      });

      expect(
        yield* Effect.flip(activation.verify(BUNDLE, "compatible"))
      ).toMatchObject({
        _tag: "PublicationActivationError",
        phase: "preflight",
        releaseId: "release-next",
      });
      expect(calls.fetches).toBe(1);
    })
  );
});
