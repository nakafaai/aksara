import { layer as childProcessLayer } from "@effect/platform-node/NodeChildProcessSpawner";
import { layer as fileSystemLayer } from "@effect/platform-node/NodeFileSystem";
import { layer as pathLayer } from "@effect/platform-node/NodePath";
import { runMain } from "@effect/platform-node/NodeRuntime";
import {
  Array as Arr,
  Console,
  Effect,
  FileSystem,
  Layer,
  Match,
  Option,
  Path,
  Predicate,
  Schema,
} from "effect";
import { ChildProcess } from "effect/process";
import type { InfoArgumentsError } from "#cli/about";
import { parseInfoArguments, printCliInfo } from "#cli/about";
import { findAksaraRoot, PreviewCheckoutError } from "#cli/checkout";
import {
  makeLauncherTeardown,
  readSignalTermination,
  setProcessExitCode,
  terminateSelf,
} from "#cli/exit";
import type { CliPackageError } from "#cli/package";
import { readPackageVersion } from "#cli/package";

/** The installed launcher could not execute the checkout-owned CLI source. */
class CliLaunchError extends Schema.TaggedError<
  CliLaunchError,
  { readonly brand: unique symbol }
>()("CliLaunchError", {
  cause: Schema.Unknown,
  path: Schema.String,
  reason: Schema.Literals(["checkout", "missing", "process"]),
}) {}

/** Resolves the exact checkout-owned command without bundling operational code. */
export const makeLaunchCommand = Effect.fn("AksaraCli.makeLaunchCommand")(
  function* (input: {
    readonly args: readonly string[];
    readonly cwd: string;
    readonly executable: string;
  }) {
    const fileSystem = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const root = yield* findAksaraRoot(input.cwd);
    const main = path.join(root, "apps", "cli", "src", "main.ts");
    if (!(yield* fileSystem.exists(main))) {
      return yield* new CliLaunchError({
        cause: undefined,
        path: main,
        reason: "missing",
      });
    }
    return ChildProcess.make(
      input.executable,
      ["--conditions=aksara-source", main, ...input.args],
      {
        cwd: input.cwd,
        stderr: "inherit",
        stdin: "inherit",
        stdout: "inherit",
      }
    );
  }
);

/** Runs the exact source in the active Aksara checkout and returns its status. */
export const runLauncher = Effect.fn("AksaraCli.runLauncher")(
  (input: {
    readonly args: readonly string[];
    readonly cwd: string;
    readonly executable: string;
  }) =>
    makeLaunchCommand(input).pipe(
      Effect.flatMap((command) =>
        Effect.scoped(
          command.pipe(
            Effect.flatMap((handle) => handle.exitCode),
            Effect.catch((cause) =>
              Effect.fromOption(readSignalTermination(cause), () => cause)
            )
          )
        )
      ),
      Effect.mapError((cause) =>
        Schema.is(CliLaunchError)(cause)
          ? cause
          : new CliLaunchError({
              cause,
              path: input.cwd,
              reason: Schema.is(PreviewCheckoutError)(cause)
                ? "checkout"
                : "process",
            })
      ),
      Effect.map((termination) =>
        Predicate.isNumber(termination) ? Number(termination) : termination
      )
    )
);

/** Converts one typed launch failure into safe actionable CLI output. */
const launcherMessage = (error: CliLaunchError) => {
  if (error.reason === "checkout") {
    return "Run this command inside a complete Aksara checkout.";
  }
  if (error.reason === "missing") {
    return `Aksara CLI source is missing at ${error.path}. Reinstall or restore the checkout.`;
  }
  return `Aksara CLI could not start from ${error.path}. Verify the checkout and its Node installation.`;
};

/** Prints one typed outer-boundary failure without exposing its cause. */
const reportLauncherError = (
  error: CliLaunchError | CliPackageError | InfoArgumentsError
) =>
  Match.valueTags(error, {
    CliLaunchError: (launch) => launch.pipe(launcherMessage, Console.error),
    CliPackageError: () =>
      Console.error(
        "The installed Aksara CLI package metadata is unavailable or invalid. Reinstall @nakafa/aksara-cli."
      ),
    InfoArgumentsError: () =>
      Console.error(
        "The --help and --version options do not accept additional arguments."
      ),
  });

/** Builds the delegated checkout program for the Node runtime boundary. */
export const makeLauncherProgram = Effect.fn("AksaraCli.makeLauncherProgram")(
  (input: {
    readonly args: readonly string[];
    readonly cwd: string;
    readonly executable: string;
    readonly packageUrl: URL;
  }) =>
    Effect.gen(function* () {
      const info = yield* parseInfoArguments(input.args);
      if (Option.isSome(info)) {
        const version = yield* readPackageVersion(input.packageUrl);
        yield* printCliInfo(info.value, version);
        return 0;
      }
      return yield* runLauncher(input);
    }).pipe(
      Effect.catchTags({
        CliLaunchError: (error) =>
          reportLauncherError(error).pipe(Effect.as(1)),
        CliPackageError: (error) =>
          reportLauncherError(error).pipe(Effect.as(1)),
        InfoArgumentsError: (error) =>
          reportLauncherError(error).pipe(Effect.as(1)),
      })
    )
);

const launcherLayer = Layer.provideMerge(
  childProcessLayer,
  Layer.mergeAll(fileSystemLayer, pathLayer)
);

runMain(
  makeLauncherProgram({
    args: Arr.drop(process.argv, 2),
    cwd: process.cwd(),
    executable: process.execPath,
    packageUrl: new URL("../package.json", import.meta.url),
  }).pipe(Effect.provide(launcherLayer)),
  {
    disableErrorReporting: true,
    teardown: makeLauncherTeardown({
      setExitCode: setProcessExitCode,
      terminate: terminateSelf,
    }),
  }
);
