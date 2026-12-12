import { NodeServices } from "@effect/platform-node";
import { assert, layer } from "@effect/vitest";
import { Effect } from "effect";
import { runMain } from "#nakafa-content/points/check";
import { capture } from "#nakafa-content/points/test/console";
import {
  COMPUTED_CURVE,
  curveWith,
  element,
  lesson,
  PASTED_CURVE,
} from "#nakafa-content/points/test/lesson";
import {
  commitAll,
  createRepository,
  git,
  writeFiles,
} from "#nakafa-content/points/test/repository";

/** Real Git repositories take longer than a pure unit test on a busy runner. */
const GIT_TIMEOUT = 30_000;

const FAILED_SUMMARY =
  /^Points check found 3 finding\(s\) in 1 of 1 files, compared with [0-9a-f]{7}\.$/u;
const PASSED_SUMMARY =
  /^Points check passed for 1 files and compared 1 changed files with [0-9a-f]{7}\.$/u;
/**
 * An article has no scene bar, so the gate tests below see only the finding
 * each one makes. The bar has its own gate tests in `scene.test.ts`.
 */
const ROOT = "packages/corpus/articles/politics/parabola";
const LESSON = `${ROOT}/en.mdx`;
const SIBLING = `${ROOT}/id.mdx`;

/** A lesson whose one section splits into two sections of the same lesson. */
const SPLIT_ROOT = "packages/corpus/material/lesson/biology/laboratory";
const WHOLE = `${SPLIT_ROOT}/whole/en.mdx`;
const FIRST = `${SPLIT_ROOT}/first/en.mdx`;
const SECOND = `${SPLIT_ROOT}/second/en.mdx`;
const OTHER_ROOT = "packages/corpus/material/lesson/biology/drawing";
const OTHER_LESSON = `${OTHER_ROOT}/whole/en.mdx`;
const MOVED_AWAY = `${OTHER_ROOT}/first/en.mdx`;
const KEPT_LABS = ["LabEquipmentLab", "WasteSortLab", "SpillResponseLab"].map(
  element
);
const MOVED_LAB = element("SpecimenDrawingLab");
const OTHER_LABS = [
  "CellCutawayLab",
  "VirusStructureLab",
  "VirusReplicationLab",
].map(element);

/** Commits one section that holds every lab and moves three labs to a new first section. */
const splitLesson = Effect.fn("PointsTest.splitLesson")(function* () {
  const root = yield* createRepository();
  yield* writeFiles(root, { [WHOLE]: lesson(...KEPT_LABS, MOVED_LAB) });
  yield* commitAll(root, "whole lesson");
  yield* writeFiles(root, { [FIRST]: lesson(...KEPT_LABS) });
  yield* git(root, "rm", "-q", WHOLE);
  yield* git(root, "add", FIRST);
  return root;
});

/** Runs the gate over the lesson folder with its repository as the root. */
const check = Effect.fn("PointsTest.check")(
  (root: string, ...options: readonly string[]) =>
    capture(runMain([ROOT, "--base", "HEAD", ...options], root))
);

/** Commits one lesson with the given visuals and returns its repository. */
const commitLesson = Effect.fn("PointsTest.commitLesson")(function* (
  ...visuals: readonly string[]
) {
  const root = yield* createRepository();
  yield* writeFiles(root, { [LESSON]: lesson(...visuals) });
  yield* commitAll(root, "base lesson");
  return root;
});

vi.setConfig({ testTimeout: GIT_TIMEOUT });

layer(NodeServices.layer, { excludeTestServices: true })(
  "points gate",
  (it) => {
    it.effect("fails every finding of a lesson in page order", () =>
      Effect.gen(function* () {
        const root = yield* commitLesson(COMPUTED_CURVE, COMPUTED_CURVE);
        const rounded = curveWith("[{ x: 0.707107, y: 0.707107, z: 0 }]");
        yield* writeFiles(root, { [LESSON]: lesson(PASTED_CURVE, rounded) });
        const result = yield* check(root);

        assert.strictEqual(result.code, 1);
        assert.deepStrictEqual(
          result.error.slice(0, 3).map((line) => line.split(" ").slice(1, 3)),
          [
            ["[literal-points]", "9"],
            ["[long-decimal]", "x:"],
            ["[long-decimal]", "y:"],
          ]
        );
        assert.isTrue(result.error[0]?.startsWith(`${LESSON}:`));
        assert.match(result.error[3] ?? "", FAILED_SUMMARY);
      })
    );

    it.effect(
      "fails a lesson that loses a FunctionChart against its base",
      () =>
        Effect.gen(function* () {
          const root = yield* commitLesson(COMPUTED_CURVE, COMPUTED_CURVE);
          yield* writeFiles(root, { [LESSON]: lesson(COMPUTED_CURVE) });
          const result = yield* check(root);

          assert.strictEqual(result.code, 1);
          assert.strictEqual(
            result.error[0],
            `${LESSON}:1:1 [interactive-visuals-fell] interactive visuals fell from 2 to 1 (FunctionChart 2 to 1): a revision never removes 3D or animation`
          );
        })
    );

    it.effect("passes a lesson that gains a FunctionChart", () =>
      Effect.gen(function* () {
        const root = yield* commitLesson(COMPUTED_CURVE);
        yield* writeFiles(root, {
          [LESSON]: lesson(COMPUTED_CURVE, COMPUTED_CURVE),
        });
        const result = yield* check(root);

        assert.strictEqual(result.code, 0);
        assert.deepStrictEqual(result.error, []);
        assert.match(result.log.at(-1) ?? "", PASSED_SUMMARY);
      })
    );

    it.effect("compares with origin/main when no base is given", () =>
      Effect.gen(function* () {
        const root = yield* commitLesson(COMPUTED_CURVE, COMPUTED_CURVE);
        const base = yield* git(root, "rev-parse", "HEAD");
        yield* git(root, "update-ref", "refs/remotes/origin/main", base);
        yield* writeFiles(root, { [LESSON]: lesson(COMPUTED_CURVE) });
        const result = yield* capture(runMain([ROOT], root));

        assert.strictEqual(result.code, 1);
        assert.include(result.error[0], "[interactive-visuals-fell]");
        assert.include(result.error[1], `compared with ${base.slice(0, 7)}`);
      })
    );

    it.effect("compares only files that exist on the base", () =>
      Effect.gen(function* () {
        const root = yield* commitLesson(COMPUTED_CURVE, COMPUTED_CURVE);
        yield* writeFiles(root, {
          [SIBLING]: lesson("A new lesson without visuals."),
        });
        const result = yield* check(root);

        assert.strictEqual(result.code, 0);
        assert.include(
          result.log.at(-1),
          "passed for 2 files and compared 0 changed files"
        );
      })
    );

    it.effect("compares a renamed lesson with the file it came from", () =>
      Effect.gen(function* () {
        const root = yield* commitLesson(COMPUTED_CURVE, COMPUTED_CURVE);
        yield* git(root, "mv", LESSON, SIBLING);
        yield* writeFiles(root, { [SIBLING]: lesson(COMPUTED_CURVE) });
        const result = yield* check(root);

        assert.strictEqual(result.code, 1);
        assert.strictEqual(
          result.error[0],
          `${SIBLING}:1:1 [interactive-visuals-fell] interactive visuals fell from 2 to 1 (FunctionChart 2 to 1): a revision never removes 3D or animation`
        );
      })
    );

    it.effect("passes a renamed lesson that keeps every visual", () =>
      Effect.gen(function* () {
        const root = yield* commitLesson(COMPUTED_CURVE, COMPUTED_CURVE);
        yield* git(root, "mv", LESSON, SIBLING);
        const result = yield* check(root);

        assert.strictEqual(result.code, 0);
        assert.include(
          result.log.at(-1),
          "passed for 1 files and compared 1 changed files"
        );
      })
    );

    it.effect(
      "passes a split lesson whose visuals move into a sibling section",
      () =>
        Effect.gen(function* () {
          const root = yield* splitLesson();
          yield* writeFiles(root, { [SECOND]: lesson(MOVED_LAB) });
          const result = yield* capture(
            runMain([SPLIT_ROOT, "--base", "HEAD"], root)
          );

          assert.strictEqual(result.code, 0);
          assert.deepStrictEqual(result.error, []);
          assert.include(result.log.at(-1), "compared 1 changed files");
        })
    );

    it.effect(
      "passes a lesson whose kept section hands a visual to a sibling",
      () =>
        Effect.gen(function* () {
          const root = yield* createRepository();
          yield* writeFiles(root, {
            [SECOND]: lesson("The drawing notes come later."),
            [WHOLE]: lesson(...KEPT_LABS, MOVED_LAB),
          });
          yield* commitAll(root, "two sections");
          yield* writeFiles(root, {
            [SECOND]: lesson(MOVED_LAB),
            [WHOLE]: lesson(...KEPT_LABS),
          });
          const result = yield* capture(
            runMain([SPLIT_ROOT, "--base", "HEAD"], root)
          );

          assert.strictEqual(result.code, 0);
          assert.deepStrictEqual(result.error, []);
          assert.include(result.log.at(-1), "compared 2 changed files");
        })
    );

    it.effect("fails a split lesson that drops a visual of the section", () =>
      Effect.gen(function* () {
        const root = yield* splitLesson();
        yield* writeFiles(root, {
          [SECOND]: lesson("The drawing lab is gone."),
        });
        const result = yield* capture(
          runMain([SPLIT_ROOT, "--base", "HEAD"], root)
        );

        assert.strictEqual(result.code, 1);
        assert.strictEqual(
          result.error[0],
          `${FIRST}:1:1 [interactive-visuals-fell] interactive visuals fell from 4 to 3 (SpecimenDrawingLab 1 to 0): a revision never removes 3D or animation`
        );
      })
    );

    it.effect("compares a section moved into another lesson on its own", () =>
      Effect.gen(function* () {
        const root = yield* createRepository();
        yield* writeFiles(root, {
          [WHOLE]: lesson(...KEPT_LABS, MOVED_LAB),
          [OTHER_LESSON]: lesson(...OTHER_LABS),
        });
        yield* commitAll(root, "two lessons");
        yield* writeFiles(root, {
          [MOVED_AWAY]: lesson(...KEPT_LABS, MOVED_LAB),
        });
        yield* git(root, "rm", "-q", WHOLE);
        yield* git(root, "add", MOVED_AWAY);
        const result = yield* capture(
          runMain(["packages/corpus/material/lesson", "--base", "HEAD"], root)
        );

        assert.strictEqual(result.code, 0);
        assert.include(result.log.at(-1), "compared 1 changed files");
      })
    );

    it.effect("does not blame a branch for visuals that landed on main", () =>
      Effect.gen(function* () {
        const root = yield* commitLesson(COMPUTED_CURVE);
        yield* git(root, "switch", "--quiet", "--create", "feature");
        yield* git(root, "switch", "--quiet", "main");
        yield* writeFiles(root, {
          [LESSON]: lesson(COMPUTED_CURVE, COMPUTED_CURVE),
        });
        yield* commitAll(root, "main adds a visual");
        yield* git(root, "switch", "--quiet", "feature");
        const result = yield* capture(runMain([ROOT, "--base", "main"], root));

        assert.strictEqual(result.code, 0);
        assert.include(result.log.at(-1), "compared 0 changed files");
      })
    );

    it.effect("checks a file target and the whole repository", () =>
      Effect.gen(function* () {
        const root = yield* commitLesson(COMPUTED_CURVE);
        yield* writeFiles(root, { [LESSON]: lesson(PASTED_CURVE) });
        const file = yield* capture(runMain([LESSON, "--base", "HEAD"], root));
        const everything = yield* capture(
          runMain([".", "--base", "HEAD"], root)
        );

        assert.strictEqual(file.code, 1);
        assert.include(file.error[0], "[literal-points]");
        assert.strictEqual(everything.code, 1);
        assert.include(everything.error[0], "[literal-points]");
        assert.include(everything.error.at(-1), "of 1 files");
      })
    );

    it.effect("exits with 2 and names the reason of every typed failure", () =>
      Effect.gen(function* () {
        const root = yield* commitLesson(COMPUTED_CURVE);
        yield* writeFiles(root, { "empty/readme.md": "No lessons here.\n" });
        const result = yield* capture(
          Effect.all([
            runMain([], root),
            runMain(["missing", "--base", "HEAD"], root),
            runMain(["empty", "--base", "HEAD"], root),
            runMain([ROOT, "--base", "origin/missing"], root),
          ])
        );

        assert.deepStrictEqual(result.code, [2, 2, 2, 2]);
        assert.deepStrictEqual(
          result.error.map((line) => line.split("]")[0]),
          [
            "PointsCheckError [invalid-arguments",
            "PointsCheckError [unreadable-entry",
            "PointsCheckError [empty-targets",
            "PointsCheckError [unknown-base",
          ]
        );
      })
    );

    it.effect("fails with a typed error for a document it cannot parse", () =>
      Effect.gen(function* () {
        const root = yield* commitLesson(COMPUTED_CURVE);
        yield* writeFiles(root, { [LESSON]: lesson("<FunctionChart title=") });
        const head = yield* check(root);
        yield* commitAll(root, "broken lesson");
        yield* writeFiles(root, { [LESSON]: lesson(COMPUTED_CURVE) });
        const base = yield* capture(runMain([ROOT, "--base", "HEAD"], root));

        assert.strictEqual(head.code, 2);
        assert.include(
          head.error[0],
          `[unparseable-document]: Cannot parse ${LESSON}`
        );
        assert.strictEqual(base.code, 2);
        assert.match(
          base.error[0] ?? "",
          new RegExp(`Cannot parse ${LESSON} at [0-9a-f]{7}`, "u")
        );
      })
    );

    it.effect("runs when the module is the process entrypoint", () =>
      Effect.gen(function* () {
        yield* Effect.acquireRelease(
          Effect.sync(() => {
            const original = {
              argv: process.argv,
              error: console.error,
              exitCode: process.exitCode,
            };
            console.error = () => undefined;
            process.argv = [
              process.execPath,
              `${import.meta.dirname}/check.ts`,
              "--unknown",
            ];
            process.exitCode = undefined;
            vi.resetModules();
            return original;
          }),
          (original) =>
            Effect.sync(() => {
              console.error = original.error;
              process.argv = original.argv;
              process.exitCode = original.exitCode;
            })
        );
        yield* Effect.promise(() => import("#nakafa-content/points/check"));
        yield* Effect.promise(() =>
          vi.waitFor(
            () => {
              assert.equal(process.exitCode, 2);
            },
            { timeout: GIT_TIMEOUT }
          )
        );
      })
    );
  }
);
