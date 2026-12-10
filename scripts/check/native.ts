import { Effect, FileSystem, Path, Result, Schema, Stream } from "effect";
import { ChildProcess } from "effect/process";

import { runEntry } from "#scripts/entry";

/** The public nakafa.com repository that owns the Effect-native source check. */
const REPOSITORY_URL = "https://github.com/nakafaai/nakafa.com.git";

/** The marker written inside `node_modules` once a cached checkout finishes installing. */
const READY_SENTINEL = ".nakafa-policy-ready";

/**
 * The nakafa.com commit whose source check runs here. Move this pin on purpose,
 * only after the source check reports zero findings here at that commit. The
 * Effect cohort pins and the compiler rule block move with the pin, in the same
 * change, because `bun run native` compares them with nakafa.com. This pin names
 * the nakafa.com main commit whose `scripts/osv` downloads with the job's token,
 * retries an outage for three minutes, and caches its checksummed scanner
 * (nakafa.com#2351), whose check leaves path names to the repository it judges
 * (nakafa.com#2354), whose compiler is @effect/tsgo 0.76.0 on tsrs
 * 7.1.0-beta.tsrs9 with its rules decided, whose Biome 2.6.10 and Ultracite
 * 8.3.2 write mixed imports as separate type imports, whose Effect cohort is
 * 4.2.0 (nakafa.com#3005), whose check enforces the organization-wide 500
 * non-JSDoc line module limit across every consumer repository
 * (nakafa.com#3007), and whose check separates shared organization policies
 * from nakafa.com web and UI passes (nakafa.com#3008).
 */
export const NAKAFA_COMMIT = "ca1de02f12a5507263129bf8085e7881492eb219";

/** The steps of the native check, in the order they run. */
const NativeStepSchema = Schema.Literals(["clone", "install", "check"]);

/** One step of the native check that failed, or whose command could not start. */
export class NativeCheckError extends Schema.TaggedError<
  NativeCheckError,
  { readonly brand: unique symbol }
>()("NativeCheckError", {
  exitCode: Schema.optionalKey(Schema.Finite),
  message: Schema.String,
  step: NativeStepSchema,
}) {}

/** One step of the native check. */
type NativeStep = typeof NativeStepSchema.Type;

/** Options for a command whose standard output stays out of the way while its standard error is kept for a failure. */
function quietOptions(cwd: string): ChildProcess.CommandOptions {
  return { cwd, stdin: "ignore", stdout: "ignore" };
}

/** Options for the source check, whose standard output and standard error reach the terminal while it runs. */
const CHECK_OPTIONS: ChildProcess.CommandOptions = {
  stderr: "inherit",
  stdin: "ignore",
  stdout: "inherit",
};

/**
 * Runs one command to completion. A command that cannot start, or that exits
 * with a code other than zero, fails with its step. An unsuccessful exit also
 * carries the trimmed text of its standard error.
 */
const runCommand = Effect.fn("AksaraNative.runCommand")(function* (
  step: NativeStep,
  command: ChildProcess.StandardCommand
) {
  const [exitCode, stderr] = yield* Effect.scoped(
    Effect.gen(function* () {
      const handle = yield* command;
      return yield* Effect.all(
        [
          handle.exitCode,
          handle.stderr.pipe(Stream.decodeText(), Stream.mkString),
        ],
        {
          concurrency: 2,
        }
      );
    })
  ).pipe(
    Effect.mapError(
      (cause) =>
        new NativeCheckError({
          message: `The ${step} step could not start: ${cause.message}`,
          step,
        })
    )
  );
  if (exitCode !== 0) {
    const output = stderr.trim();
    return yield* new NativeCheckError({
      exitCode,
      message:
        output === ""
          ? `The ${step} step exited with code ${exitCode}.`
          : `The ${step} step exited with code ${exitCode}: ${output}`,
      step,
    });
  }
});

/** Resolves the host temporary directory through Effect's FileSystem service. */
const tempDirectory = Effect.fn("AksaraNative.tempDirectory")(function* () {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const probe = yield* fileSystem.makeTempDirectoryScoped({
    prefix: "nakafa-policy-probe-",
  });
  return path.dirname(probe);
}, Effect.scoped);

/**
 * Fetches the pinned nakafa.com commit into `staging`, trying a local sibling
 * checkout first when one exists and falling back to GitHub otherwise.
 */
const fetchCommit = Effect.fn("AksaraNative.fetchCommit")(function* (
  staging: string
) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const sibling = path.resolve("..", "nakafa.com");
  if (yield* fileSystem.exists(path.join(sibling, ".git"))) {
    const localFetch = yield* Effect.result(
      runCommand(
        "clone",
        ChildProcess.make(
          "git",
          ["fetch", "--depth", "1", sibling, NAKAFA_COMMIT],
          quietOptions(staging)
        )
      )
    );
    if (Result.isSuccess(localFetch)) {
      return;
    }
  }
  yield* runCommand(
    "clone",
    ChildProcess.make(
      "git",
      ["fetch", "--depth", "1", REPOSITORY_URL, NAKAFA_COMMIT],
      quietOptions(staging)
    )
  );
});

/**
 * Populates a unique staging checkout, writes its ready sentinel, and moves it
 * atomically into `cacheDir`, reusing `cacheDir` when a concurrent process wins
 * the rename race.
 */
const populateCheckout = Effect.fn("AksaraNative.populateCheckout")(function* (
  tmpdir: string,
  cacheDir: string,
  ready: string
) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const staging = yield* Effect.acquireRelease(
    fileSystem.makeTempDirectory({
      directory: tmpdir,
      prefix: "nakafa-policy-staging-",
    }),
    (directory) =>
      fileSystem
        .remove(directory, { force: true, recursive: true })
        .pipe(Effect.ignore)
  );
  yield* runCommand(
    "clone",
    ChildProcess.make("git", ["init"], quietOptions(staging))
  );
  yield* fetchCommit(staging);
  yield* runCommand(
    "clone",
    ChildProcess.make(
      "git",
      ["checkout", "--detach", "FETCH_HEAD"],
      quietOptions(staging)
    )
  );
  yield* runCommand(
    "install",
    ChildProcess.make(
      "bun",
      ["install", "--frozen-lockfile"],
      quietOptions(staging)
    )
  );
  const stagingModules = path.join(staging, "node_modules");
  yield* fileSystem.makeDirectory(stagingModules, { recursive: true });
  yield* fileSystem.writeFileString(
    path.join(stagingModules, READY_SENTINEL),
    NAKAFA_COMMIT
  );
  const renamed = yield* Effect.result(fileSystem.rename(staging, cacheDir));
  if (Result.isFailure(renamed)) {
    if (yield* fileSystem.exists(ready)) {
      return cacheDir;
    }
    return yield* renamed.failure;
  }
  return cacheDir;
}, Effect.scoped);

/**
 * Returns the cached checkout of nakafa.com at the pinned commit, populating
 * it atomically in the temporary directory when its ready sentinel is absent.
 */
const prepareCheckout = Effect.fn("AksaraNative.prepareCheckout")(function* () {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const tmpdir = yield* tempDirectory();
  const cacheDir = path.join(tmpdir, `nakafa-policy-${NAKAFA_COMMIT}`);
  const ready = path.join(cacheDir, "node_modules", READY_SENTINEL);
  if (yield* fileSystem.exists(ready)) {
    return cacheDir;
  }
  return yield* populateCheckout(tmpdir, cacheDir, ready);
});

/**
 * Runs the pinned nakafa.com source check against the repository in the working
 * directory, reusing the cached commit checkout when ready.
 */
export const verifyNativeSource = Effect.fn("AksaraNative.verifySource")(
  function* () {
    const path = yield* Path.Path;
    const checkout = yield* prepareCheckout();
    yield* runCommand(
      "check",
      ChildProcess.make(
        "node",
        [path.join(checkout, "scripts", "check", "tests.ts")],
        CHECK_OPTIONS
      )
    );
  }
);

runEntry(import.meta.main, verifyNativeSource());
