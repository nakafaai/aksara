import { describe, expect, it } from "@effect/vitest";
import { Array as Arr } from "effect";
import type { SeoDocument } from "#scripts/check/metadata";
import {
  auditMetadata,
  DESCRIPTION_MAX_LENGTH,
  DESCRIPTION_MIN_LENGTH,
  descriptionLengthFindings,
  duplicateDescriptionFindings,
  duplicateTitleFindings,
  effectiveTitle,
  isFormulaOrProperNounOnly,
  redundantTitleFindings,
  untranslatedLocaleFindings,
} from "#scripts/check/metadata";
import { summarizeAudit } from "#scripts/check/seo";

const BASE = "packages/corpus/material/lesson/math/a";
const VALID_DESCRIPTION =
  "Solve quadratic equations with factoring and the quadratic formula through step-by-step worked examples.";

/** Builds one clean lesson fixture so each test changes only one field. */
function lesson(overrides: Partial<SeoDocument> = {}): SeoDocument {
  return {
    contentKey: "material/lesson/math/algebra/quadratic",
    description: VALID_DESCRIPTION,
    file: `${BASE}/quadratic/en.mdx`,
    kind: "lesson",
    locale: "en",
    subject: "Algebra",
    title: "Quadratic Equations",
    ...overrides,
  };
}

/** Builds one lesson fixture without a description field. */
function bareLesson(overrides: Partial<SeoDocument> = {}): SeoDocument {
  const { description: _omitted, ...rest } = lesson(overrides);
  return rest;
}

describe("effectiveTitle and isFormulaOrProperNounOnly", () => {
  it("prefers searchTitle over title when present", () => {
    expect(effectiveTitle(lesson())).toBe("Quadratic Equations");
    expect(
      effectiveTitle(lesson({ searchTitle: "Quadratic Equations: Examples" }))
    ).toBe("Quadratic Equations: Examples");
  });

  it("distinguishes math formulas and proper nouns from translatable prose", () => {
    for (const [text, expected] of [
      ["$y = mx + c$", true],
      ["2x + 3 = 7", false],
      ["DNA & RNA", true],
      ["Isaac Newton", true],
      ["123 + 456", true],
      [VALID_DESCRIPTION, false],
    ] as const) {
      expect(isFormulaOrProperNounOnly(text), text).toBe(expected);
    }
  });
});

describe("duplicateTitleFindings", () => {
  it("flags colliding lesson titles and searchTitles within one locale only", () => {
    const first = lesson({ file: `${BASE}/s1/en.mdx`, title: "Linear" });
    const second = lesson({
      contentKey: "material/lesson/math/b/s2",
      file: `${BASE}/s2/en.mdx`,
      searchTitle: "Linear!",
      title: "Basics",
    });
    const findings = duplicateTitleFindings([
      second,
      first,
      lesson({
        file: `${BASE}/s3/en.mdx`,
        searchTitle: "Linear Equations in Two Variables",
        title: "Linear",
      }),
      lesson({ file: `${BASE}/s1/id.mdx`, locale: "id", title: "Linear" }),
      lesson({ file: `${BASE}/s4/en.mdx`, title: "" }),
      lesson({
        file: "packages/corpus/articles/politics/a/en.mdx",
        kind: "article",
        title: "Linear",
      }),
    ]);

    expect(Arr.map(findings, ({ file, rule }) => `${file} ${rule}`)).toEqual([
      `${BASE}/s1/en.mdx duplicate-title`,
      `${BASE}/s2/en.mdx duplicate-title`,
    ]);
    expect(findings[0]?.message).toContain(second.file);
  });
});

describe("duplicateDescriptionFindings", () => {
  it("flags colliding descriptions across lessons, articles, and pages in one locale", () => {
    const shared =
      "Learn how Nakafa explains functions, graphs, and equations across all school curricula.";
    const findings = duplicateDescriptionFindings([
      lesson({ description: shared, file: `${BASE}/s1/en.mdx` }),
      {
        contentKey: "articles/politics/policy",
        description: `  ${shared.toUpperCase()}  `,
        file: "packages/corpus/articles/politics/policy/en.mdx",
        kind: "article",
        locale: "en",
        title: "Policy Note",
      },
      {
        contentKey: "pages/about",
        description: shared,
        file: "packages/corpus/pages/about/en.mdx",
        kind: "page",
        locale: "en",
        title: "About",
      },
      lesson({ description: shared, file: `${BASE}/s1/id.mdx`, locale: "id" }),
      {
        contentKey: "pages/terms",
        file: "packages/corpus/pages/terms/en.mdx",
        kind: "page",
        locale: "en",
        title: "Terms",
      },
    ]);

    expect(findings).toHaveLength(3);
    expect(
      Arr.every(findings, ({ rule }) => rule === "duplicate-description")
    ).toBe(true);
  });
});

describe("descriptionLengthFindings", () => {
  it("flags empty, too-short, and too-long lesson descriptions while accepting bounds", () => {
    const findings = descriptionLengthFindings([
      bareLesson({ file: `${BASE}/missing/en.mdx` }),
      lesson({ description: "Too short.", file: `${BASE}/short/en.mdx` }),
      lesson({
        description: "a".repeat(DESCRIPTION_MAX_LENGTH + 1),
        file: `${BASE}/long/en.mdx`,
      }),
      lesson({
        description: "a".repeat(DESCRIPTION_MIN_LENGTH),
        file: `${BASE}/min/en.mdx`,
      }),
      lesson({
        description: "a".repeat(DESCRIPTION_MAX_LENGTH),
        file: `${BASE}/max/en.mdx`,
      }),
      {
        contentKey: "pages/about",
        description: "Short page.",
        file: "packages/corpus/pages/about/en.mdx",
        kind: "page",
        locale: "en",
        title: "About",
      },
    ]);

    expect(Arr.map(findings, ({ file }) => file)).toEqual([
      `${BASE}/missing/en.mdx`,
      `${BASE}/short/en.mdx`,
      `${BASE}/long/en.mdx`,
    ]);
    expect(findings[0]?.message).toContain("missing or empty");
    expect(findings[1]?.message).toContain("too short");
    expect(findings[2]?.message).toContain("too long");
  });
});

describe("redundantTitleFindings", () => {
  it("flags verbatim parent duplication, repeated title prefix, and title-repeating description", () => {
    const { subject: _omitted, ...topicOnly } = lesson({
      file: `${BASE}/topic/en.mdx`,
      title: "Matrices",
      topicTitle: "Matrices",
    });
    const findings = redundantTitleFindings([
      lesson({
        file: `${BASE}/parent/en.mdx`,
        subject: "Linear Law",
        title: "Linear Law",
      }),
      topicOnly,
      lesson({ file: `${BASE}/prefix/en.mdx`, title: "Matrix: Matrix" }),
      lesson({
        description: "Quadratic Equations.",
        file: `${BASE}/repeat/en.mdx`,
      }),
      lesson({
        description: "Custom Search Title",
        file: `${BASE}/search-repeat/en.mdx`,
        searchTitle: "Custom Search Title",
        title: "Short Title",
      }),
      lesson({
        file: `${BASE}/clean/en.mdx`,
        searchTitle: "Linear Law: Reduce Non-Linear Graphs to Straight Lines",
        subject: "Linear Law",
        title: "Linear Law",
      }),
      lesson({ file: `${BASE}/colon/en.mdx`, title: ": " }),
      bareLesson({ file: `${BASE}/no-desc/en.mdx`, title: "Clean Title" }),
    ]);

    expect(Arr.map(findings, ({ file }) => file)).toEqual([
      `${BASE}/parent/en.mdx`,
      `${BASE}/topic/en.mdx`,
      `${BASE}/prefix/en.mdx`,
      `${BASE}/repeat/en.mdx`,
      `${BASE}/search-repeat/en.mdx`,
    ]);
    expect(findings[0]?.message).toContain("parent subject/topic");
    expect(findings[2]?.message).toContain("repeats its own prefix");
    expect(findings[3]?.message).toContain("Description repeats title");
  });
});

describe("untranslatedLocaleFindings and summarizeAudit", () => {
  it("flags non-English lessons byte-identical to English prose while allowing proper nouns and math", () => {
    const enProse = lesson({ file: `${BASE}/quadratic/en.mdx`, locale: "en" });
    const idUntranslated = lesson({
      file: `${BASE}/quadratic/id.mdx`,
      locale: "id",
    });
    const untranslated = untranslatedLocaleFindings([
      enProse,
      idUntranslated,
      bareLesson({ file: `${BASE}/quadratic/ms.mdx`, locale: "ms" }),
      bareLesson({
        contentKey: "material/lesson/math/empty/no-desc",
        file: `${BASE}/empty/en.mdx`,
        locale: "en",
      }),
      bareLesson({
        contentKey: "material/lesson/math/empty/no-desc",
        file: `${BASE}/empty/id.mdx`,
        locale: "id",
      }),
      lesson({
        description:
          "Loese quadratische Gleichungen Schritt fuer Schritt mit Beispielen.",
        file: `${BASE}/quadratic/de.mdx`,
        locale: "de",
        title: "Quadratische Gleichungen",
      }),
      lesson({
        contentKey: "material/lesson/chemistry/bio/dna",
        description: "DNA & RNA $A=T$",
        file: `${BASE}/dna/en.mdx`,
        locale: "en",
        title: "DNA",
      }),
      lesson({
        contentKey: "material/lesson/chemistry/bio/dna",
        description: "DNA & RNA $A=T$",
        file: `${BASE}/dna/ms.mdx`,
        locale: "ms",
        title: "DNA",
      }),
      lesson({
        contentKey: "material/lesson/math/orphan/only-id",
        file: `${BASE}/orphan/id.mdx`,
        locale: "id",
      }),
    ]);

    expect(untranslated).toHaveLength(1);
    expect(untranslated[0]).toMatchObject({
      file: idUntranslated.file,
      locale: "id",
      rule: "untranslated-locale",
    });

    const multi = lesson({
      contentKey: "material/lesson/math/a/multi",
      description: "Matrix: Matrix",
      file: `${BASE}/a/en.mdx`,
      subject: "Matrix: Matrix",
      title: "Matrix: Matrix",
    });
    const summary = summarizeAudit([enProse, idUntranslated, multi]);
    expect(summary).toMatchObject({
      checked: 3,
      countsByRule: {
        "description-length": 1,
        "duplicate-description": 0,
        "duplicate-title": 0,
        "redundant-title": 3,
        "untranslated-locale": 1,
      },
      findingsCount: 5,
    });
    expect(auditMetadata([enProse, idUntranslated, multi])).toEqual(
      summary.findings
    );
  });
});
