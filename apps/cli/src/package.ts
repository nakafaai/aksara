import { Effect, FileSystem, Path, Schema } from "effect";

const VERSION_PATTERN = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/u;

const PackageMetadataSchema = Schema.fromJsonString(
  Schema.Struct({
    version: Schema.String.pipe(
      Schema.check(Schema.isPattern(VERSION_PATTERN))
    ),
  })
);

/** Installed npm metadata is missing or does not satisfy the CLI contract. */
export class CliPackageError extends Schema.TaggedError<
  CliPackageError,
  { readonly brand: unique symbol }
>()("CliPackageError", {
  cause: Schema.Unknown,
  reason: Schema.Literals(["invalid", "missing"]),
}) {}

/** Reads and validates the version bundled with the installed CLI package. */
export const readPackageVersion = Effect.fn("AksaraCli.readPackageVersion")(
  function* (packageUrl: URL) {
    const fileSystem = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const source = yield* path.fromFileUrl(packageUrl).pipe(
      Effect.flatMap((file) => fileSystem.readFileString(file)),
      Effect.mapError(
        (cause) => new CliPackageError({ cause, reason: "missing" })
      )
    );
    return yield* Schema.decodeEffect(PackageMetadataSchema)(source).pipe(
      Effect.mapError(
        (cause) => new CliPackageError({ cause, reason: "invalid" })
      ),
      Effect.map(({ version }) => version)
    );
  }
);
