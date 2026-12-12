import { NodeServices } from "@effect/platform-node";
import { describe, expect, it } from "@effect/vitest";
import { Array as Arr, Effect, FileSystem, Path } from "effect";
import {
  inDirectory,
  makeRepository,
  writeFiles,
} from "#scripts/check/fixture";
import {
  changedModules,
  checkRoutes,
  RouteGitError,
  RouteSuccessionError,
  routeFindings,
} from "#scripts/check/routes";
import { runGit } from "#scripts/git";

const LESSON = "packages/corpus/material/lesson/physics/optics";

/** Runs Git in a test repository as a test author, so a commit needs no global identity. */
const gitIn = (root: string, args: readonly string[]) =>
  runGit(
    ["-c", "user.name=Test", "-c", "user.email=test@example.com", ...args],
    { cwd: root }
  );

/** Commits every change of the test repository. */
const commitAll = (root: string, message: string) =>
  Effect.gen(function* () {
    yield* gitIn(root, ["add", "--all"]);
    yield* gitIn(root, ["commit", "--quiet", "-m", message]);
  });

/** The text of the optics lesson module with its sections, retired list, and English lesson route. */
function lessonText(input: {
  readonly retired?: string;
  readonly route?: string;
  readonly sections: readonly string[];
}) {
  const sections = Arr.join(
    Arr.map(input.sections, (slug) => `"${slug}"`),
    ", "
  );
  return `import type { LessonModule } from "#corpus/material/schema";

const lesson: LessonModule = {
  assetRoot: "material/lesson/physics/optics",
  domain: "physics",
  key: "lesson.physics.optics",
  kind: "lesson",${input.retired === undefined ? "" : `\n  retired: [${input.retired}],`}
  routeSlugs: { en: "${input.route ?? "optics"}", id: "optika" },
  sections: [${sections}],
  slug: "optics",
  translations: {
    en: { description: "Test optics.", title: "Optics" },
    id: { description: "Optika pengujian.", title: "Optika" },
  },
};

export default lesson;
`;
}

/** The text of one section module that answers these English and Indonesian routes. */
function sectionText(en: string, id: string) {
  return `import type { LessonSection } from "#corpus/material/schema";

const section: LessonSection = {
  routeSlugs: { en: "${en}", id: "${id}" },
};

export default section;
`;
}

/** The retired entry that moves the mirror section's routes to the reflection section. */
const RETIRED_MIRROR = `{
    routeSlugs: { en: "plane-mirrors", id: "cermin-datar" },
    slug: "mirror",
    successor: "reflection",
  }`;

/** A repository whose `base` branch holds the optics lesson with its one mirror section. */
const opticsRepository = Effect.gen(function* () {
  const root = yield* makeRepository();
  yield* writeFiles(root, {
    [`${LESSON}/mirror/section.ts`]: sectionText(
      "plane-mirrors",
      "cermin-datar"
    ),
    [`${LESSON}/source.ts`]: lessonText({ sections: ["mirror"] }),
  });
  yield* commitAll(root, "base");
  yield* gitIn(root, ["branch", "base"]);
  return root;
});

/** Replaces the mirror section with a reflection section, declaring its retirement or not. */
const splitMirror = (root: string, retired?: string) =>
  Effect.gen(function* () {
    const fileSystem = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    yield* fileSystem.remove(path.join(root, LESSON, "mirror"), {
      force: true,
      recursive: true,
    });
    yield* writeFiles(root, {
      [`${LESSON}/reflection/section.ts`]: sectionText(
        "reflection-of-light",
        "pemantulan-cahaya"
      ),
      [`${LESSON}/source.ts`]: lessonText({
        ...(retired === undefined ? {} : { retired }),
        sections: ["reflection"],
      }),
    });
  });

describe("changedModules", () => {
  it("keeps the deleted and edited lesson and section modules of a listing", () => {
    expect(
      changedModules(
        Arr.join(
          [
            `D\t${LESSON}/mirror/section.ts`,
            `M\t${LESSON}/source.ts`,
            `A\t${LESSON}/reflection/section.ts`,
            `D\t${LESSON}/mirror/en.mdx`,
            "M\tpackages/corpus/material/registry.ts",
            "",
          ],
          "\n"
        )
      )
    ).toEqual([
      {
        file: `${LESSON}/mirror/section.ts`,
        kind: "section",
        lesson: "physics/optics",
      },
      { file: `${LESSON}/source.ts`, kind: "lesson", lesson: "physics/optics" },
    ]);
  });
});

describe("routeFindings", () => {
  it.effect(
    "names every route a deleted section loses until its lesson retires it to a live section",
    () =>
      Effect.gen(function* () {
        const root = yield* opticsRepository;
        expect(yield* inDirectory(root, routeFindings("base"))).toEqual([]);

        yield* splitMirror(root);
        const undeclared = yield* inDirectory(root, routeFindings("base"));
        expect(undeclared).toHaveLength(2);
        expect(undeclared[0]).toContain(
          `${LESSON}/mirror/section.ts: the en route "plane-mirrors" of section "mirror" no longer answers.`
        );
        expect(undeclared[1]).toContain('the id route "cermin-datar"');

        yield* splitMirror(root, RETIRED_MIRROR);
        expect(yield* inDirectory(root, routeFindings("base"))).toEqual([]);
      }).pipe(Effect.scoped, Effect.provide(NodeServices.layer))
  );

  it.effect(
    "accepts a section whose routes another live section now answers, and refuses a renamed one",
    () =>
      Effect.gen(function* () {
        const root = yield* opticsRepository;
        yield* writeFiles(root, {
          [`${LESSON}/mirror/section.ts`]: sectionText(
            "flat-mirrors",
            "cermin-datar"
          ),
        });
        const renamed = yield* inDirectory(root, routeFindings("base"));
        expect(renamed).toHaveLength(1);
        expect(renamed[0]).toContain('the en route "plane-mirrors"');

        const fileSystem = yield* FileSystem.FileSystem;
        const path = yield* Path.Path;
        yield* fileSystem.remove(path.join(root, LESSON, "mirror"), {
          recursive: true,
        });
        yield* writeFiles(root, {
          [`${LESSON}/reflection/section.ts`]: sectionText(
            "plane-mirrors",
            "cermin-datar"
          ),
          [`${LESSON}/source.ts`]: lessonText({ sections: ["reflection"] }),
        });
        expect(yield* inDirectory(root, routeFindings("base"))).toEqual([]);
      }).pipe(Effect.scoped, Effect.provide(NodeServices.layer))
  );

  it.effect(
    "refuses a dropped retired entry, a changed lesson route, and a deleted lesson",
    () =>
      Effect.gen(function* () {
        const root = yield* opticsRepository;
        yield* splitMirror(root, RETIRED_MIRROR);
        yield* commitAll(root, "split");
        yield* gitIn(root, ["branch", "--force", "base"]);

        yield* writeFiles(root, {
          [`${LESSON}/source.ts`]: lessonText({
            route: "light",
            sections: ["reflection"],
          }),
        });
        const dropped = yield* inDirectory(root, routeFindings("base"));
        expect(dropped).toHaveLength(3);
        expect(dropped[0]).toContain('the en lesson route "optics" changed');
        expect(dropped[1]).toContain('the en route "plane-mirrors"');

        const fileSystem = yield* FileSystem.FileSystem;
        const path = yield* Path.Path;
        yield* fileSystem.remove(path.join(root, LESSON), { recursive: true });
        const deleted = yield* inDirectory(root, routeFindings("base"));
        expect(deleted).toHaveLength(4);
        expect(deleted[0]).toContain('the en route "reflection-of-light"');
        expect(deleted[2]).toContain('the en route "plane-mirrors"');
      }).pipe(Effect.scoped, Effect.provide(NodeServices.layer))
  );

  it.effect("fails with the Git command that could not compare", () =>
    Effect.gen(function* () {
      const root = yield* opticsRepository;
      const failure = yield* Effect.flip(
        inDirectory(root, routeFindings("not-a-revision"))
      );
      expect(failure).toBeInstanceOf(RouteGitError);
      expect(failure.message).toContain("git diff --name-status");
    }).pipe(Effect.scoped, Effect.provide(NodeServices.layer))
  );
});

describe("checkRoutes", () => {
  it.effect(
    "passes a change that keeps every route and fails one that drops a route",
    () =>
      Effect.gen(function* () {
        const root = yield* opticsRepository;
        yield* splitMirror(root, RETIRED_MIRROR);
        yield* inDirectory(root, checkRoutes("base"));

        yield* splitMirror(root);
        const failure = yield* Effect.flip(
          inDirectory(root, checkRoutes("base"))
        );
        expect(failure).toBeInstanceOf(RouteSuccessionError);
        expect(failure).toMatchObject({ findings: { length: 2 } });
      }).pipe(Effect.scoped, Effect.provide(NodeServices.layer))
  );
});
