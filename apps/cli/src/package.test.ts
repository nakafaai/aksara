import { NodeServices } from "@effect/platform-node";
import { describe, expect, it } from "@effect/vitest";
import { JsonTextSchema } from "@nakafa/aksara-utilities/text/json";
import {
  Array as Arr,
  Effect,
  FileSystem,
  Order,
  Path,
  Result,
  Schema,
  String as Str,
  Stream,
} from "effect";
import { ChildProcess } from "effect/process";
import { readPackageVersion } from "#cli/package";

/** The package tarball holds the runtime distribution and nothing else, in name order. */
const PACKED_FILES = [
  "LICENSE",
  "NOTICE",
  "README.md",
  "dist/main.js",
  "package.json",
];

/** The folder every entry of a package tarball sits under. */
const PACKED_ROOT = "package/";

/** An isolated smoke command returned a non-zero exit status. */
class CliTestCommandError extends Schema.TaggedError<
  CliTestCommandError,
  { readonly brand: unique symbol }
>()("CliTestCommandError", {
  command: Schema.String,
  exitCode: Schema.Finite.pipe(Schema.check(Schema.isInt())),
  stderr: Schema.String,
}) {}

const packageRoot = `${import.meta.dirname}/..`;
const distributionRoot = `${packageRoot}/dist/package`;

/** Collects one isolated command without leaking a child process. */
const readCommand = Effect.fn("AksaraCliTest.readCommand")(function* (
  command: string,
  args: readonly string[],
  cwd: string
) {
  return yield* Effect.scoped(
    Effect.gen(function* () {
      const childProcess = yield* ChildProcess.make(command, args, { cwd });
      const [stdout, stderr, exitCode] = yield* Effect.all(
        [
          childProcess.stdout.pipe(Stream.decodeText, Stream.mkString),
          childProcess.stderr.pipe(Stream.decodeText, Stream.mkString),
          childProcess.exitCode,
        ],
        { concurrency: 3 }
      );
      return { exitCode, stderr, stdout };
    })
  );
});

/** Requires one isolated command to exit successfully. */
const runCommand = Effect.fn("AksaraCliTest.runCommand")(function* (
  command: string,
  args: readonly string[],
  cwd: string
) {
  const result = yield* readCommand(command, args, cwd);
  if (result.exitCode !== 0) {
    return yield* new CliTestCommandError({
      command: Arr.join([command, ...args], " "),
      exitCode: result.exitCode,
      stderr: result.stderr.trim(),
    });
  }
  return result.stdout;
});

describe("Aksara CLI package", () => {
  it.effect("reads valid package metadata and reports typed failures", () =>
    Effect.gen(function* () {
      const fileSystem = yield* FileSystem.FileSystem;
      const path = yield* Path.Path;
      const directory = yield* fileSystem.makeTempDirectoryScoped({
        prefix: "aksara-cli-metadata-",
      });
      const validPath = path.join(directory, "valid.json");
      const invalidPath = path.join(directory, "invalid.json");
      yield* fileSystem.writeFileString(validPath, '{"version":"9.8.7"}');
      yield* fileSystem.writeFileString(invalidPath, '{"version":7}');

      const valid = yield* readPackageVersion(yield* path.toFileUrl(validPath));
      const invalid = yield* readPackageVersion(
        yield* path.toFileUrl(invalidPath)
      ).pipe(Effect.result);
      const missing = yield* readPackageVersion(
        yield* path.toFileUrl(path.join(directory, "missing.json"))
      ).pipe(Effect.result);
      const remote = yield* readPackageVersion(
        new URL("https://example.test/package.json")
      ).pipe(Effect.result);

      expect(valid).toBe("9.8.7");
      expect(Result.isFailure(invalid) && invalid.failure.reason).toBe(
        "invalid"
      );
      expect(Result.isFailure(missing) && missing.failure.reason).toBe(
        "missing"
      );
      expect(Result.isFailure(remote) && remote.failure.reason).toBe("missing");
    }).pipe(Effect.provide(NodeServices.layer))
  );

  it.effect(
    "packs only the allowlist and installs a working executable",
    () =>
      Effect.gen(function* () {
        const fileSystem = yield* FileSystem.FileSystem;
        const path = yield* Path.Path;
        const directory = yield* fileSystem.makeTempDirectoryScoped({
          prefix: "aksara-cli-pack-",
        });
        const packageVersion = yield* readPackageVersion(
          new URL("../package.json", import.meta.url)
        );
        const effectVersion = yield* readPackageVersion(
          new URL(import.meta.resolve("effect/package.json"))
        );
        yield* runCommand("bun", ["run", "build"], packageRoot);
        const tarballPath = (yield* runCommand(
          "bun",
          [
            "pm",
            "pack",
            "--ignore-scripts",
            "--quiet",
            "--destination",
            directory,
          ],
          distributionRoot
        )).trim();
        const entries = yield* runCommand(
          "tar",
          ["-tzf", tarballPath],
          directory
        );
        const files = Arr.flatMap(Str.split("\n")(entries), (entry) =>
          Str.startsWith(PACKED_ROOT)(entry)
            ? [entry.slice(PACKED_ROOT.length)]
            : []
        );

        yield* fileSystem.writeFileString(
          path.join(directory, "package.json"),
          '{"name":"aksara-cli-smoke","private":true}'
        );
        yield* runCommand(
          "bun",
          ["add", "--ignore-scripts", "--no-save", tarballPath],
          directory
        );

        const installedRoot = path.join(
          directory,
          "node_modules",
          "@nakafa",
          "aksara-cli"
        );
        const binary = path.join(directory, "node_modules", ".bin", "aksara");
        const checkout = path.join(directory, "checkout");
        const nested = path.join(checkout, "packages", "corpus");
        const checkoutMain = path.join(
          checkout,
          "apps",
          "cli",
          "src",
          "main.ts"
        );
        yield* fileSystem.makeDirectory(nested, { recursive: true });
        yield* fileSystem.makeDirectory(path.dirname(checkoutMain), {
          recursive: true,
        });
        yield* fileSystem.writeFileString(
          path.join(checkout, "package.json"),
          '{"name":"aksara","private":true}'
        );
        yield* fileSystem.writeFileString(
          checkoutMain,
          "console.log(JSON.stringify({ args: process.argv.slice(2), cwd: process.cwd() }));"
        );
        const bundle = yield* fileSystem.readFileString(
          path.join(installedRoot, "dist", "main.js")
        );
        const manifest = yield* fileSystem.readFileString(
          path.join(installedRoot, "package.json")
        );
        const notice = yield* fileSystem.readFileString(
          path.join(installedRoot, "NOTICE")
        );
        const delegated = yield* runCommand(binary, ["sentinel"], nested);
        const realNested = yield* fileSystem.realPath(nested);
        const help = yield* runCommand(binary, ["--help"], directory);
        const version = yield* runCommand(binary, ["--version"], directory);

        expect(Arr.sort(files, Order.String)).toEqual(PACKED_FILES);
        expect(yield* Schema.decodeEffect(JsonTextSchema)(delegated)).toEqual({
          args: ["sentinel"],
          cwd: realNested,
        });
        expect(help).toContain("Aksara CLI");
        expect(version).toBe(`${packageVersion}\n`);
        expect(manifest).not.toContain('"dependencies"');
        expect(notice).toContain(`effect ${effectVersion}`);
        expect(notice).toContain("License: MIT");
        expect(bundle).not.toContain("workspace:*");
        expect(bundle).not.toContain("corpus-humanized");
      }).pipe(Effect.provide(NodeServices.layer)),
    { timeout: 60_000 }
  );
});
