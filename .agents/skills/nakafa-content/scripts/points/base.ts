import { Array as Arr, Effect, Schema, Stream } from "effect";
import { ChildProcess } from "effect/process";
import type { PointsFailureReason } from "#nakafa-content/points/error";
import { PointsCheckError } from "#nakafa-content/points/error";

/** Runs Git in the repository and returns stdout or a typed failure. */
const runGit = Effect.fn("PointsCheck.runGit")(function* (
  root: string,
  args: readonly string[],
  reason: PointsFailureReason
) {
  const { exitCode, stderr, stdout } = yield* Effect.scoped(
    Effect.gen(function* () {
      const command = yield* ChildProcess.make("git", args, { cwd: root });
      const [code, output, errors] = yield* Effect.all(
        [
          command.exitCode,
          command.stdout.pipe(Stream.decodeText(), Stream.mkString),
          command.stderr.pipe(Stream.decodeText(), Stream.mkString),
        ],
        { concurrency: 3 }
      );
      return { exitCode: code, stderr: errors, stdout: output };
    })
  ).pipe(
    Effect.mapError(
      (error) => new PointsCheckError({ detail: error.message, reason })
    )
  );
  if (exitCode !== 0) {
    return yield* new PointsCheckError({
      detail: `git ${args.join(" ")}: ${stderr.trim() || `exit code ${exitCode}`}`,
      reason,
    });
  }
  return stdout;
});

/**
 * Resolves the revision a change started from. Comparing with the merge base
 * keeps work that landed on the base ref after the branch point from reading as
 * visuals this change removed.
 */
export const resolveBase = Effect.fn("PointsCheck.resolveBase")(function* (
  root: string,
  ref: string
) {
  const output = yield* runGit(
    root,
    ["merge-base", ref, "HEAD"],
    "unknown-base"
  );
  return output.trim();
});

/** Writes one git diff text as the JSON string that JSON.stringify writes. */
const encodeJsonString = Schema.encodeSync(
  Schema.fromJsonString(Schema.String)
);

/**
 * Pairs each changed file with its path at the base revision. Git reports a
 * modified file as `M`, then its path, and a renamed one as `R` and a score,
 * then its old and its new path, every field ending with a NUL byte.
 */
export const parseChanges = Effect.fn("PointsCheck.parseChanges")(function* (
  output: string
) {
  const fields = output.split("\0");
  const changes = new Map<string, string>();
  let index = 0;
  while (index < fields.length - 1) {
    const [status, from, to] = fields.slice(index, index + 3);
    const renamed = status?.startsWith("R") === true;
    const head = renamed ? to : from;
    if (!(from && head)) {
      return yield* new PointsCheckError({
        detail: `Unexpected git diff output: ${encodeJsonString(output)}`,
        reason: "unreadable-entry",
      });
    }
    changes.set(head, from);
    index += renamed ? 3 : 2;
  }
  return changes;
});

/**
 * Lists the tracked files below the paths that differ from the base revision,
 * each paired with the path it had there. Git pairs a renamed file with its
 * old path when the two are at least half alike, so a moved lesson that Git
 * still recognizes keeps its lost visuals visible.
 */
export const changedFiles = Effect.fn("PointsCheck.changedFiles")(function* (
  root: string,
  base: string,
  paths: readonly string[]
) {
  const output = yield* runGit(
    root,
    [
      "diff",
      "--name-status",
      "-z",
      "--find-renames",
      "--diff-filter=MR",
      "--relative",
      base,
      "--",
      ...paths,
    ],
    "unreadable-entry"
  );
  return yield* parseChanges(output);
});

/**
 * Lists every file below the paths that this change added, modified, renamed,
 * or has not committed yet, relative to the repository root. A new lesson
 * counts as changed from its first draft, before Git tracks it.
 */
export const touchedFiles = Effect.fn("PointsCheck.touchedFiles")(function* (
  root: string,
  base: string,
  paths: readonly string[]
) {
  const committed = yield* runGit(
    root,
    [
      "diff",
      "--name-only",
      "-z",
      "--no-renames",
      "--relative",
      base,
      "--",
      ...paths,
    ],
    "unreadable-entry"
  );
  const untracked = yield* runGit(
    root,
    ["ls-files", "-z", "--others", "--exclude-standard", "--", ...paths],
    "unreadable-entry"
  );
  return Arr.dedupe(
    Arr.filter(
      Arr.appendAll(committed.split("\0"), untracked.split("\0")),
      (file) => file.length > 0
    )
  );
});

/** Lists every file below one folder as it was committed at the base revision. */
export const baseFiles = Effect.fn("PointsCheck.baseFiles")(function* (
  root: string,
  base: string,
  folder: string
) {
  const output = yield* runGit(
    root,
    ["ls-tree", "-r", "-z", "--name-only", base, "--", folder],
    "unreadable-entry"
  );
  return Arr.filter(output.split("\0"), (file) => file.length > 0);
});

/** Reads one file as it was committed at the base revision. */
export const readBase = Effect.fn("PointsCheck.readBase")(function* (
  root: string,
  base: string,
  file: string
) {
  return yield* runGit(root, ["show", `${base}:./${file}`], "unreadable-entry");
});
