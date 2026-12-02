import { describe, expect, it } from "@effect/vitest";
import { ContentProjectionSchema } from "@nakafa/aksara-contracts/projection/spec";
import {
  MAX_PROJECTION_BATCH_BYTES,
  MAX_PUBLICATION_REQUEST_BYTES,
} from "@nakafa/aksara-contracts/transport/limits";
import { encodeJsonText } from "@nakafa/aksara-utilities/text/json";
import {
  Array as Arr,
  Effect,
  Fiber,
  MutableList,
  Option,
  Schema,
} from "effect";
import { HttpClient, HttpClientError, HttpClientResponse } from "effect/http";
import { TestClock } from "effect/testing";
import {
  capturedClient,
  endpoint,
  invokeTarget,
  makeTarget,
  reject,
} from "#test/http";
import {
  transportRelease,
  transportRenderer,
  transportRequests,
} from "#test/transport/spec";

describe("HTTP publication target", () => {
  it.effect(
    "executes every target operation through authenticated strict JSON",
    () =>
      Effect.gen(function* () {
        const captured = capturedClient();
        const target = yield* makeTarget(captured.client);
        yield* Effect.forEach(
          transportRequests,
          (request) => invokeTarget(target, request),
          {
            concurrency: 1,
          }
        );
        expect(MutableList.toArray(captured.requests)).toHaveLength(21);
        for (const request of MutableList.toArray(captured.requests)) {
          expect(request.method).toBe("POST");
          expect(request.url).toBe(endpoint.toString());
          expect(request.headers.authorization).toBe(
            "Bearer test-secret-token"
          );
          expect(request.headers.accept).toBe("application/json");
          expect(request.body._tag).toBe("Uint8Array");
          if (request.body._tag === "Uint8Array") {
            expect(request.body.contentType).toBe("application/json");
          }
        }
      })
  );

  it.effect("rejects oversized batches before network IO", () =>
    Effect.gen(function* () {
      const captured = capturedClient();
      const target = yield* makeTarget(captured.client);
      const projectionRequest = Option.getOrUndefined(
        Arr.findFirst(
          transportRequests,
          (request) => request.operation === "stageProjectionBatch"
        )
      );
      if (projectionRequest?.operation !== "stageProjectionBatch") {
        return yield* Effect.die(
          new Error("Expected the projection batch request fixture.")
        );
      }
      const [projection] = projectionRequest.projections;
      if (projection === undefined) {
        return yield* Effect.die(new Error("Expected one projection fixture."));
      }
      const oversizedProjection = yield* Schema.decodeUnknownEffect(
        ContentProjectionSchema
      )({
        ...projection,
        metadata: {
          ...projection.metadata,
          title: "x".repeat(MAX_PROJECTION_BATCH_BYTES),
        },
      });
      const oversized = yield* reject(
        target.stageProjectionBatch({
          ...projectionRequest,
          projections: [oversizedProjection],
        })
      );
      expect(oversized).toMatchObject({
        _tag: "PublicationTargetRejectedError",
        rejection: { code: "CONTENT_RELEASE_SIZE" },
      });
      expect(MutableList.toArray(captured.requests)).toHaveLength(0);
    })
  );

  it.effect(
    "rejects an oversized singleton request without inventing an identity",
    () =>
      Effect.gen(function* () {
        const captured = capturedClient();
        const target = yield* makeTarget(captured.client);
        yield* Effect.sync(() =>
          vi
            .spyOn(JSON, "stringify")
            .mockImplementationOnce(() =>
              "x".repeat(MAX_PUBLICATION_REQUEST_BYTES + 1)
            )
        );
        yield* Effect.addFinalizer(() => Effect.sync(vi.restoreAllMocks));
        const error = yield* reject(target.current);
        expect(error).toMatchObject({
          _tag: "PublicationTargetRejectedError",
          rejection: {
            code: "CONTENT_RELEASE_SIZE",
            operation: "current",
            releaseId: null,
          },
        });
        expect(MutableList.toArray(captured.requests)).toHaveLength(0);
      })
  );

  it.effect(
    "maps impossible request encoding failure to a permanent protocol error",
    () =>
      Effect.gen(function* () {
        const captured = capturedClient();
        const target = yield* makeTarget(captured.client);
        yield* Effect.sync(() =>
          vi.spyOn(JSON, "stringify").mockImplementationOnce(() => {
            throw new TypeError("Test request encoding failure.");
          })
        );
        yield* Effect.addFinalizer(() => Effect.sync(vi.restoreAllMocks));
        const error = yield* reject(
          target.stageRelease({
            release: transportRelease,
            rendererManifest: transportRenderer,
          })
        );
        expect(error).toMatchObject({
          _tag: "PublicationTargetProtocolError",
          reason: "request-encoding",
          stage: "release",
        });
        expect(MutableList.toArray(captured.requests)).toHaveLength(0);
      })
  );

  it.effect("maps response decoding and client transport failures", () =>
    Effect.gen(function* () {
      let malformedSignal: AbortSignal | undefined;
      const malformed = HttpClient.make((request, _url, signal) => {
        malformedSignal = signal;
        return Effect.succeed(
          HttpClientResponse.fromWeb(
            request,
            new Response("{", { status: 200 })
          )
        );
      });
      const malformedTarget = yield* makeTarget(malformed);
      const malformedError = yield* reject(
        malformedTarget.status({
          manifestHash: transportRelease.manifestHash,
          releaseId: transportRelease.manifest.releaseId,
        })
      );
      expect(malformedError._tag).toBe("PublicationTargetProtocolError");
      expect(malformedSignal?.aborted).toBe(true);

      const failed = HttpClient.make((request) =>
        Effect.fail(
          new HttpClientError.HttpClientError({
            reason: new HttpClientError.TransportError({ request }),
          })
        )
      );
      const failedTarget = yield* makeTarget(failed);
      const failedError = yield* reject(
        failedTarget.stageRelease({
          release: transportRelease,
          rendererManifest: transportRenderer,
        })
      );
      expect(failedError).toMatchObject({
        _tag: "PublicationTargetTransportError",
        detail: { reason: "network" },
        stage: "release",
      });
      expect(encodeJsonText(failedError)).not.toContain("test-secret-token");
    })
  );

  it.effect(
    "short-circuits transient status without reading an untyped body",
    () =>
      Effect.gen(function* () {
        let transientSignal: AbortSignal | undefined;
        const transient = HttpClient.make((request, _url, signal) => {
          transientSignal = signal;
          return Effect.succeed(
            HttpClientResponse.fromWeb(
              request,
              new Response(null, { status: 503 })
            )
          );
        });
        const target = yield* makeTarget(transient);
        const error = yield* reject(
          target.stageRelease({
            release: transportRelease,
            rendererManifest: transportRenderer,
          })
        );
        expect(error).toMatchObject({
          _tag: "PublicationTargetTransportError",
          detail: { reason: "transient-status", status: 503 },
          stage: "release",
        });
        expect(transientSignal?.aborted).toBe(true);
      })
  );

  it.effect("times out a stalled ingress with the exact operation stage", () =>
    Effect.gen(function* () {
      const stalled = HttpClient.make(() => Effect.never);
      const target = yield* makeTarget(stalled, "1 millis");
      const fiber = yield* target
        .verify(transportRelease)
        .pipe(reject, Effect.forkChild);
      yield* TestClock.adjust(1);
      const error = yield* Fiber.join(fiber);
      expect(error).toMatchObject({
        _tag: "PublicationTargetTransportError",
        detail: { reason: "timeout" },
        stage: "verify",
      });
    })
  );
});
