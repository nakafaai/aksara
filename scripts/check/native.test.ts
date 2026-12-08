import { NodeServices } from "@effect/platform-node";
import { expect, layer } from "@effect/vitest";
import {
  Array as Arr,
  Effect,
  FileSystem,
  Path,
  PlatformError,
  Ref,
  Result,
  Sink,
  Stream,
} from "effect";
import { ChildProcess, ChildProcessSpawner } from "effect/process";
import {
  NAKAFA_COMMIT,
  NativeCheckError,
  verifyNativeSource,
} from "#scripts/check/native";

const REPOSITORY_URL = "https://github.com/nakafaai/nakafa.com.git";
const READY_SENTINEL = ".nakafa-policy-ready";
const INSTALL_ARGUMENTS = ["install", "--frozen-lockfile"];
const COMMIT_PATTERN = /^[0-9a-f]{40}$/u;

/** One command that the fake spawner received, with its executable, arguments, and working directory. */
type Call = readonly [
  string,
  ChildProcess.StandardCommand["args"],
  string | undefined,
];

/** Answers one command with a completed process handle or with a platform failure. */
type Responder = (
  command: ChildProcess.StandardCommand
) => Effect.Effect<
  ChildProcessSpawner.ChildProcessHandle,
  PlatformError.PlatformError
>;

/** Overrides rename behavior in one test to simulate a race or file-system failure. */
type RenameHook = (
  oldPath: string,
  newPath: string,
  seedWinner: (
    marker: string
  ) => Effect.Effect<void, PlatformError.PlatformError>
) => Effect.Effect<void, PlatformError.PlatformError>;

/** Creates one completed process handle with a deterministic exit code and standard error text. */
function completed(exitCode: number, stderr = "") {
  const errorOutput =
    stderr.length === 0
      ? Stream.empty
      : Stream.make(new TextEncoder().encode(stderr));
  const code = ChildProcessSpawner.ExitCode(exitCode);
  return ChildProcessSpawner.makeHandle({
    all: errorOutput,
    exitCode: Effect.succeed(code),
    exitStatus: Effect.succeed({ _tag: "Exited", code }),
    getInputFd: () => Sink.drain,
    getOutputFd: () => Stream.empty,
    isRunning: Effect.succeed(false),
    kill: () => Effect.void,
    pid: ChildProcessSpawner.ProcessId(12_345),
    stderr: errorOutput,
    stdin: Sink.drain,
    stdout: Stream.empty,
    unref: Effect.succeed(Effect.void),
  });
}

/** Answers every command with a successful exit. */
const succeed: Responder = () => Effect.succeed(completed(0));

/** Builds a spawner that answers each command through `respond` and records every command it receives, in order. */
const recordingSpawner = Effect.fn("NativeCheckTest.recordingSpawner")(
  function* (respond: Responder) {
    const calls = yield* Ref.make<readonly Call[]>([]);
    const spawner = ChildProcessSpawner.make(
      Effect.fn("NativeCheckTest.spawn")(function* (command) {
        if (!ChildProcess.isStandardCommand(command)) {
          return yield* Effect.die("Unexpected piped native check command");
        }
        const call: Call = [command.command, command.args, command.options.cwd];
        yield* Ref.update(calls, (list) => Arr.append(list, call));
        return yield* respond(command);
      })
    );
    return { calls: Ref.get(calls), spawner };
  }
);

/**
 * Runs the source check inside an isolated temporary directory with deterministic
 * sibling detection, a fake spawner, and optional rename interception.
 */
const runScenario = Effect.fn("NativeCheckTest.runScenario")(function* (
  respond: Responder,
  hasSibling = false,
  warmCache = false,
  onRename?: RenameHook
) {
  const realFileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const root = yield* realFileSystem.makeTempDirectoryScoped({
    prefix: "aksara-native-test-",
  });
  const cacheDir = path.join(root, `nakafa-policy-${NAKAFA_COMMIT}`);
  const modulesDir = path.join(cacheDir, "node_modules");
  const ready = path.join(modulesDir, READY_SENTINEL);
  /** Writes the ready sentinel inside the cached checkout. */
  const seedCache = (marker: string) =>
    realFileSystem
      .makeDirectory(modulesDir, { recursive: true })
      .pipe(Effect.andThen(realFileSystem.writeFileString(ready, marker)));
  if (warmCache) {
    yield* seedCache(NAKAFA_COMMIT);
  }
  const siblingGit = path.join(path.resolve("..", "nakafa.com"), ".git");
  const isolated = FileSystem.FileSystem.of({
    ...realFileSystem,
    exists: (filePath) =>
      filePath === siblingGit
        ? Effect.succeed(hasSibling)
        : realFileSystem.exists(filePath),
    makeTempDirectory: (options) =>
      realFileSystem.makeTempDirectory({
        ...options,
        directory: options?.directory ?? root,
      }),
    makeTempDirectoryScoped: (options) =>
      realFileSystem.makeTempDirectoryScoped({
        ...options,
        directory: options?.directory ?? root,
      }),
    rename: (oldPath, newPath) =>
      onRename
        ? onRename(oldPath, newPath, seedCache)
        : realFileSystem.rename(oldPath, newPath),
  });
  const fake = yield* recordingSpawner(respond);
  const outcome = yield* Effect.result(
    verifyNativeSource().pipe(
      Effect.provideService(
        ChildProcessSpawner.ChildProcessSpawner,
        fake.spawner
      ),
      Effect.provideService(FileSystem.FileSystem, isolated)
    )
  );
  const calls = yield* fake.calls;
  const staging = calls[0]?.[2] ?? "";
  return {
    cacheDir,
    cacheExists: yield* realFileSystem.exists(cacheDir),
    calls,
    checkCall: [
      "node",
      [path.join(cacheDir, "scripts", "check", "tests.ts")],
      undefined,
    ] satisfies Call,
    outcome,
    ready,
    readyExists: yield* realFileSystem.exists(ready),
    root,
    staging,
    stagingExists:
      staging === "" ? false : yield* realFileSystem.exists(staging),
  };
});

/** The three clone commands, which run in the staging checkout in this order. */
function cloneCalls(
  staging: string,
  remote: string = REPOSITORY_URL
): readonly Call[] {
  return [
    ["git", ["init"], staging],
    ["git", ["fetch", "--depth", "1", remote, NAKAFA_COMMIT], staging],
    ["git", ["checkout", "--detach", "FETCH_HEAD"], staging],
  ];
}

layer(NodeServices.layer)("native source check", (it) => {
  it.effect("pins the nakafa.com commit as forty hexadecimal characters", () =>
    Effect.sync(() => {
      expect(NAKAFA_COMMIT).toMatch(COMMIT_PATTERN);
    })
  );

  it.effect(
    "reuses a warm cached checkout immediately without cloning or installing",
    () =>
      Effect.gen(function* () {
        const run = yield* runScenario(succeed, false, true);

        expect(Result.isSuccess(run.outcome)).toBe(true);
        expect(run.calls).toEqual([run.checkCall]);
      })
  );

  it.effect(
    "clones from GitHub into staging, atomically caches with a sentinel, and runs the check",
    () =>
      Effect.gen(function* () {
        const fileSystem = yield* FileSystem.FileSystem;
        const path = yield* Path.Path;
        const run = yield* runScenario(succeed);

        expect(Result.isSuccess(run.outcome)).toBe(true);
        expect(
          run.staging.startsWith(path.join(run.root, "nakafa-policy-staging-"))
        ).toBe(true);
        expect(run.calls).toEqual([
          ...cloneCalls(run.staging),
          ["bun", INSTALL_ARGUMENTS, run.staging],
          run.checkCall,
        ]);
        expect(run.stagingExists).toBe(false);
        expect(run.readyExists).toBe(true);
        expect(yield* fileSystem.readFileString(run.ready)).toBe(NAKAFA_COMMIT);
      })
  );

  it.effect(
    "fetches from a local sibling nakafa.com checkout when it holds the pinned commit",
    () =>
      Effect.gen(function* () {
        const path = yield* Path.Path;
        const sibling = path.resolve("..", "nakafa.com");
        const run = yield* runScenario(succeed, true);

        expect(Result.isSuccess(run.outcome)).toBe(true);
        expect(run.calls).toEqual([
          ...cloneCalls(run.staging, sibling),
          ["bun", INSTALL_ARGUMENTS, run.staging],
          run.checkCall,
        ]);
        expect(run.stagingExists).toBe(false);
      })
  );

  it.effect(
    "falls back cleanly to GitHub when the local sibling checkout lacks the pinned commit",
    () =>
      Effect.gen(function* () {
        const path = yield* Path.Path;
        const sibling = path.resolve("..", "nakafa.com");
        const run = yield* runScenario(
          (command) =>
            Effect.succeed(
              command.args[0] === "fetch" && command.args[3] === sibling
                ? completed(128, "fatal: not our ref\n")
                : completed(0)
            ),
          true
        );

        expect(Result.isSuccess(run.outcome)).toBe(true);
        expect(run.calls).toEqual([
          ["git", ["init"], run.staging],
          [
            "git",
            ["fetch", "--depth", "1", sibling, NAKAFA_COMMIT],
            run.staging,
          ],
          [
            "git",
            ["fetch", "--depth", "1", REPOSITORY_URL, NAKAFA_COMMIT],
            run.staging,
          ],
          ["git", ["checkout", "--detach", "FETCH_HEAD"], run.staging],
          ["bun", INSTALL_ARGUMENTS, run.staging],
          run.checkCall,
        ]);
        expect(run.stagingExists).toBe(false);
      })
  );

  it.effect(
    "reuses the winning cache and cleans up staging after a concurrent rename race",
    () =>
      Effect.gen(function* () {
        const fileSystem = yield* FileSystem.FileSystem;
        const run = yield* runScenario(
          succeed,
          false,
          false,
          (_oldPath, newPath, seedWinner) =>
            seedWinner("winner").pipe(
              Effect.andThen(
                PlatformError.systemError({
                  _tag: "AlreadyExists",
                  description: "target cache already populated",
                  method: "rename",
                  module: "FileSystem",
                  pathOrDescriptor: newPath,
                })
              )
            )
        );

        expect(Result.isSuccess(run.outcome)).toBe(true);
        expect(run.calls).toEqual([
          ...cloneCalls(run.staging),
          ["bun", INSTALL_ARGUMENTS, run.staging],
          run.checkCall,
        ]);
        expect(run.stagingExists).toBe(false);
        expect(yield* fileSystem.readFileString(run.ready)).toBe("winner");
      })
  );

  it.effect(
    "propagates a rename failure and removes staging when no concurrent cache became ready",
    () =>
      Effect.gen(function* () {
        const denied = PlatformError.systemError({
          _tag: "PermissionDenied",
          description: "cannot rename into cache directory",
          method: "rename",
          module: "FileSystem",
          pathOrDescriptor: "cache",
        });
        const run = yield* runScenario(succeed, false, false, () =>
          Effect.fail(denied)
        );

        expect(run.outcome).toEqual(Result.fail(denied));
        expect(run.calls).toEqual([
          ...cloneCalls(run.staging),
          ["bun", INSTALL_ARGUMENTS, run.staging],
        ]);
        expect(run.stagingExists).toBe(false);
      })
  );

  it.effect("fails with the clone step when a git command cannot start", () =>
    Effect.gen(function* () {
      const run = yield* runScenario((command) =>
        command.args[0] === "init"
          ? Effect.fail(
              PlatformError.systemError({
                _tag: "NotFound",
                description: "spawn git ENOENT",
                method: "spawn",
                module: "ChildProcess",
                pathOrDescriptor: "git",
              })
            )
          : succeed(command)
      );

      expect(run.outcome).toEqual(
        Result.fail(
          new NativeCheckError({
            message:
              "The clone step could not start: NotFound: ChildProcess.spawn (git): spawn git ENOENT",
            step: "clone",
          })
        )
      );
      expect(run.calls).toEqual([["git", ["init"], run.staging]]);
      expect(run.stagingExists).toBe(false);
    })
  );

  it.effect(
    "fails with the clone step, its exit code, and the trimmed standard error when git cannot fetch",
    () =>
      Effect.gen(function* () {
        const run = yield* runScenario((command) =>
          Effect.succeed(
            command.args[0] === "fetch"
              ? completed(128, "fatal: unable to access the repository\n")
              : completed(0)
          )
        );

        expect(run.outcome).toEqual(
          Result.fail(
            new NativeCheckError({
              exitCode: 128,
              message:
                "The clone step exited with code 128: fatal: unable to access the repository",
              step: "clone",
            })
          )
        );
        expect(run.calls).toEqual(Arr.take(cloneCalls(run.staging), 2));
        expect(run.stagingExists).toBe(false);
      })
  );

  it.effect(
    "fails with the install step and cleans up staging when bun install exits unsuccessfully",
    () =>
      Effect.gen(function* () {
        const run = yield* runScenario((command) =>
          Effect.succeed(
            command.command === "bun"
              ? completed(
                  1,
                  "error: lockfile had changes, but lockfile is frozen\n"
                )
              : completed(0)
          )
        );

        expect(run.outcome).toEqual(
          Result.fail(
            new NativeCheckError({
              exitCode: 1,
              message:
                "The install step exited with code 1: error: lockfile had changes, but lockfile is frozen",
              step: "install",
            })
          )
        );
        expect(run.calls).toEqual([
          ...cloneCalls(run.staging),
          ["bun", INSTALL_ARGUMENTS, run.staging],
        ]);
        expect(run.stagingExists).toBe(false);
        expect(run.cacheExists).toBe(false);
      })
  );

  it.effect(
    "fails with the check step and its exit code when the source check reports findings",
    () =>
      Effect.gen(function* () {
        const run = yield* runScenario((command) =>
          Effect.succeed(
            command.command === "node" ? completed(1) : completed(0)
          )
        );

        expect(run.outcome).toEqual(
          Result.fail(
            new NativeCheckError({
              exitCode: 1,
              message: "The check step exited with code 1.",
              step: "check",
            })
          )
        );
        expect(run.calls).toEqual([
          ...cloneCalls(run.staging),
          ["bun", INSTALL_ARGUMENTS, run.staging],
          run.checkCall,
        ]);
        expect(run.cacheExists).toBe(true);
      })
  );
});
