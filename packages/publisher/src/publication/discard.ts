import type { ReleaseId } from "@nakafa/aksara-contracts/ids";
import { Cause, Effect } from "effect";
import { abortContentRelease } from "#publisher/abort";
import type { PublicationRetentionDecision } from "#publisher/publication/spec";
import {
  PublicationRecoveryIdentityError,
  PublicationTarget,
} from "#publisher/publication/spec";

/**
 * Clears one failed candidate and the retained inverse this attempt staged.
 */
export const discardFailedCandidate = Effect.fn(
  "AksaraPublisher.discardFailedCandidate"
)(function* (
  target: typeof PublicationTarget.Service,
  candidateId: ReleaseId,
  retention: PublicationRetentionDecision
) {
  const current = yield* target.current;
  const retainedId = current.recovery?.release.manifest.releaseId ?? null;
  if (retainedId !== null && retainedId !== retention.recoveryId) {
    return yield* new PublicationRecoveryIdentityError({
      conflictingReleaseId: retainedId,
      recoveryId: retention.recoveryId,
      releaseId: candidateId,
    });
  }
  if (retainedId === retention.recoveryId) {
    yield* abortContentRelease({ releaseId: retention.recoveryId }).pipe(
      Effect.provideService(PublicationTarget, target)
    );
  }
  if (current.candidate?.release.manifest.releaseId === candidateId) {
    yield* abortContentRelease({ releaseId: candidateId }).pipe(
      Effect.provideService(PublicationTarget, target)
    );
  }
});

/** Preserves a publication cause while appending any discard failure cause. */
export function discardOnFailure<A, E, R, E2, R2>(
  effect: Effect.Effect<A, E, R>,
  discard: () => Effect.Effect<unknown, E2, R2>
) {
  return effect.pipe(
    Effect.catchCause((publicationCause) =>
      discard().pipe(
        Effect.catchCause((discardCause) =>
          publicationCause.pipe(Cause.combine(discardCause), Effect.failCause)
        ),
        Effect.flatMap(() => Effect.failCause(publicationCause))
      )
    )
  );
}
