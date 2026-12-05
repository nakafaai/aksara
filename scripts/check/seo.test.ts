import { NodeServices } from "@effect/platform-node";
import { describe, expect, it } from "@effect/vitest";
import { Array as Arr, Effect, FileSystem, Option, Path, Schema } from "effect";
import { TestConsole } from "effect/testing";
import { inDirectory, makeRepository } from "#scripts/check/fixture";
import {
  checkSeo,
  collectSeoDocuments,
  readSeoDocument,
  reportSeoAudit,
  SeoAuditSummarySchema,
  SeoMetadataError,
  SeoParseError,
  seoOptions,
  seoPagePlace,
} from "#scripts/check/seo";
import { runGit } from "#scripts/git";

const LESSON_EN = "packages/corpus/material/lesson/math/algebra/linear/en.mdx";
const LESSON_ID = "packages/corpus/material/lesson/math/algebra/linear/id.mdx";
const ARTICLE_EN = "packages/corpus/articles/politics/governance/en.mdx";
const PAGE_EN = "packages/corpus/pages/about/en.mdx";

/** Runs Git in a temporary test repository as a test author. */
function gitIn(root: string, args: readonly string[]) {
  return runGit(
    ["-c", "user.name=Test", "-c", "user.email=test@example.com", ...args],
    { cwd: root }
  );
}

describe("seoOptions and seoPagePlace", () => {
  it("parses JSON and strict flags", () => {
    expect(seoOptions([])).toEqual({ json: false, strict: false });
    expect(seoOptions(["--json", "--strict"])).toEqual({
      json: true,
      strict: true,
    });
  });

  it("classifies lessons, articles, and public pages while ignoring other paths", () => {
    expect(seoPagePlace(LESSON_EN)).toEqual(
      Option.some({
        contentKey: "material/lesson/math/algebra/linear",
        kind: "lesson",
        locale: "en",
      })
    );
    expect(seoPagePlace(ARTICLE_EN)).toEqual(
      Option.some({
        contentKey: "articles/politics/governance",
        kind: "article",
        locale: "en",
      })
    );
    expect(seoPagePlace(PAGE_EN)).toEqual(
      Option.some({
        contentKey: "pages/about",
        kind: "page",
        locale: "en",
      })
    );
    for (const ignored of [
      "packages/corpus/material/lesson/math/algebra/en.mdx",
      "packages/corpus/material/lesson/math/algebra/linear/xx.mdx",
      "packages/corpus/articles/politics/xx.mdx",
      "packages/corpus/pages/about/xx.mdx",
      "README.md",
    ]) {
      expect(Option.isNone(seoPagePlace(ignored)), ignored).toBe(true);
    }
  });
});

describe("readSeoDocument", () => {
  it.effect("reads optional and required static metadata fields from MDX", () =>
    Effect.gen(function* () {
      const full = yield* readSeoDocument(
        LESSON_EN,
        Arr.join(
          [
            "export const metadata = {",
            '  title: "Linear Equations",',
            '  searchTitle: "Linear Equations: Slope and Intercept",',
            '  description: "Learn how to solve and graph linear equations step by step.",',
            '  subject: "Algebra",',
            "};",
          ],
          "\n"
        )
      );
      const minimal = yield* readSeoDocument(PAGE_EN, "# Plain page\n");
      const ignored = yield* readSeoDocument("README.md", "# Readme\n");

      expect(Option.getOrThrow(full)).toEqual({
        contentKey: "material/lesson/math/algebra/linear",
        description:
          "Learn how to solve and graph linear equations step by step.",
        file: LESSON_EN,
        kind: "lesson",
        locale: "en",
        searchTitle: "Linear Equations: Slope and Intercept",
        subject: "Algebra",
        title: "Linear Equations",
      });
      expect(Option.getOrThrow(minimal)).toEqual({
        contentKey: "pages/about",
        file: PAGE_EN,
        kind: "page",
        locale: "en",
        title: "",
      });
      expect(Option.isNone(ignored)).toBe(true);
    })
  );

  it.effect("maps invalid MDX syntax to SeoParseError", () =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(
        readSeoDocument(LESSON_EN, "<Broken title=")
      );

      expect(error).toBeInstanceOf(SeoParseError);
      expect(error.file).toBe(LESSON_EN);
    })
  );
});

describe("collectSeoDocuments, reportSeoAudit, and checkSeo", () => {
  it.effect(
    "audits tracked corpus pages in report, JSON, and strict modes",
    () =>
      Effect.gen(function* () {
        const fileSystem = yield* FileSystem.FileSystem;
        const path = yield* Path.Path;
        const root = yield* makeRepository();
        /** Writes one file inside the temporary test repository. */
        const write = (file: string, content: string) =>
          Effect.gen(function* () {
            yield* fileSystem.makeDirectory(
              path.join(root, path.dirname(file)),
              { recursive: true }
            );
            yield* fileSystem.writeFileString(path.join(root, file), content);
          });

        const enLesson = Arr.join(
          [
            "export const metadata = {",
            '  title: "Linear Equations",',
            '  description: "Solve linear equations in one variable with clear worked examples.",',
            '  subject: "Algebra",',
            "};",
          ],
          "\n"
        );
        yield* write(LESSON_EN, enLesson);
        yield* write(LESSON_ID, enLesson);
        yield* write(
          ARTICLE_EN,
          Arr.join(
            [
              "export const metadata = {",
              '  title: "Governance Note",',
              '  description: "Analysis of local institutional governance in public policy.",',
              "};",
            ],
            "\n"
          )
        );
        yield* write(
          PAGE_EN,
          Arr.join(
            [
              "export const metadata = {",
              '  title: "About Nakafa",',
              '  description: "Overview of Nakafa educational lessons and curricula.",',
              "};",
            ],
            "\n"
          )
        );
        yield* write("README.md", "# Repo\n");
        yield* gitIn(root, ["add", "--", "."]);
        yield* gitIn(root, ["commit", "--quiet", "-m", "initial"]);

        const docs = yield* inDirectory(
          root,
          collectSeoDocuments([
            LESSON_EN,
            LESSON_ID,
            ARTICLE_EN,
            PAGE_EN,
            "README.md",
          ])
        );
        expect(docs).toHaveLength(4);

        const auditSummary = yield* inDirectory(root, checkSeo(seoOptions([])));
        expect(auditSummary.checked).toBe(4);
        expect(auditSummary.findingsCount).toBe(1);
        expect(auditSummary.countsByRule["untranslated-locale"]).toBe(1);

        const strictFailure = yield* Effect.flip(
          inDirectory(root, checkSeo(seoOptions(["--strict"])))
        );
        expect(strictFailure).toBeInstanceOf(SeoMetadataError);
        expect(strictFailure).toMatchObject({ findingsCount: 1 });

        const cleanSummary = yield* reportSeoAudit(
          {
            checked: 1,
            countsByRule: {
              "description-length": 0,
              "duplicate-description": 0,
              "duplicate-title": 0,
              "redundant-title": 0,
              "untranslated-locale": 0,
            },
            findings: [],
            findingsCount: 0,
          },
          seoOptions(["--strict"])
        );
        expect(cleanSummary.findingsCount).toBe(0);
      }).pipe(Effect.scoped, Effect.provide(NodeServices.layer))
  );

  it.effect("emits valid JSON summary lines when --json is enabled", () =>
    Effect.gen(function* () {
      const summary = {
        checked: 2,
        countsByRule: {
          "description-length": 0,
          "duplicate-description": 0,
          "duplicate-title": 0,
          "redundant-title": 0,
          "untranslated-locale": 1,
        },
        findings: [
          {
            file: LESSON_ID,
            locale: "id" as const,
            message: `Lesson title and description in locale id are byte-identical to English (${LESSON_EN}).`,
            rule: "untranslated-locale" as const,
          },
        ],
        findingsCount: 1,
      };
      yield* reportSeoAudit(summary, seoOptions(["--json"]));
      const lines = yield* TestConsole.logLines;
      expect(lines).toHaveLength(1);
      const decoded = yield* Schema.decodeEffect(
        Schema.fromJsonString(SeoAuditSummarySchema)
      )(String(lines[0]));
      expect(decoded).toEqual(summary);
    })
  );
});
