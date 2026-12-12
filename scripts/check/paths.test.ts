import { afterEach, describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { pathReport, pathViolations } from "#scripts/check/paths";

const originalExitCode = process.exitCode;

afterEach(() => {
  process.exitCode = originalExitCode;
  vi.restoreAllMocks();
});

const ONE_WORD_FIX =
  "must be one word; rename to one concise domain word or group under a domain folder (for example artifact/verify.ts)";
const REPEATS_FOLDER_FIX = "rename it to the capability it adds";

/** Formats the expected diagnostic for a multi-word path segment. */
function oneWordViolation(file: string, segment: string) {
  return `${file}: ${segment} ${ONE_WORD_FIX}`;
}

/** Formats the expected diagnostic for a segment that repeats its parent folder. */
function repeatsParentViolation(file: string, segment: string, parent: string) {
  return `${file}: ${segment} repeats its parent folder "${parent}"; ${REPEATS_FOLDER_FIX}`;
}

describe("path policy", () => {
  it("rejects alternate toolchains, JavaScript, and multi-word names", () => {
    expect(
      pathViolations([
        ".npmrc",
        "src/legacy.jsx",
        "src/legacy.cjsx",
        "src/legacy.mjsx",
        "packages/compiler/source-policy.ts",
        "packages/compiler/sourcePolicy.ts",
        "packages/compiler/HTTPClient.ts",
        "packages/release-notes/plan.ts",
      ])
    ).toEqual([
      ".npmrc: bun and package.json own the toolchain contract",
      "src/legacy.jsx: hand-written JavaScript source is not allowed",
      "src/legacy.cjsx: hand-written JavaScript source is not allowed",
      "src/legacy.mjsx: hand-written JavaScript source is not allowed",
      oneWordViolation(
        "packages/compiler/source-policy.ts",
        "source-policy.ts"
      ),
      oneWordViolation("packages/compiler/sourcePolicy.ts", "sourcePolicy.ts"),
      oneWordViolation("packages/compiler/HTTPClient.ts", "HTTPClient.ts"),
      oneWordViolation("packages/release-notes/plan.ts", "release-notes"),
    ]);
  });

  it("allows role suffixes, any extension, numbers, and conventional names", () => {
    expect(
      pathViolations([
        "",
        ".gitattributes",
        ".github/CODE_OF_CONDUCT.md",
        "CONTENT_LICENSE.md",
        "THIRD_PARTY.md",
        "bun.lock",
        "bunfig.toml",
        "tsconfig.build.json",
        "packages/compiler/policy.config.ts",
        "packages/compiler/policy.config.test.ts",
        "packages/compiler/types.d.ts",
        "packages/compiler/release-2026.ts",
        "packages/corpus/package.json",
        "packages/corpus/tsconfig.json",
        "packages/corpus/tsconfig.build.json",
        "packages/corpus/quran/sources/german/publication.json",
        "packages/corpus/quran/sources/german/edition.pdf",
        "packages/corpus/quran/sources/tanzil/text.txt",
      ])
    ).toEqual([]);
  });

  it("allows content and skill identities", () => {
    expect(
      pathViolations([
        ".agents/skills/nakafa-content/SKILL.md",
        ".claude/skills/nakafa-content",
        "packages/corpus/articles/politics/dynastic-politics/asian-values/en.mdx",
        "packages/corpus/curriculum/cambridge-international/igcse/subjects.ts",
        "packages/corpus/material/lesson/very-long-source-slug/en.mdx",
        "packages/corpus/pages/privacy-policy/en.mdx",
        "packages/corpus/question-bank/reader.ts",
        "packages/corpus/question-bank/tryout/indonesia/snbt/reading-comprehension-and-writing/set-1/question-1/answer.id.mdx",
        "packages/corpus/question-bank/tryout/indonesia/snbt/reading-comprehension-and-writing/set-1/question-1/calibration.ts",
        "packages/corpus/question-bank/tryout/indonesia/snbt/reading-comprehension-and-writing/set-1/question-1/item.ts",
        "packages/corpus/question-bank/tryout/indonesia/snbt/reading-comprehension-and-writing/set-1/question-1/question.en.mdx",
        "packages/corpus/question-bank/tryout/indonesia/snbt/reading-comprehension-and-writing/set-1/kite-frame/stimulus.id.mdx",
        "packages/corpus/question-bank/tryout/germany/abitur/reading-comprehension-and-writing/foundation-set/question-1/item.ts",
        "packages/corpus/question-bank/tryout/united-arab-emirates/national-school-leaving-exam/reading-comprehension-and-writing/foundation-set/question-1/item.ts",
      ])
    ).toEqual([]);
  });

  it("rejects a name that repeats its folder's word, alone or as its plural, in any case", () => {
    expect(
      pathViolations([
        "scripts/check/check.ts",
        "packages/compiler/artifact/artifacts.ts",
        "packages/compiler/batches/batch.ts",
        "packages/compiler/Hash/hash.ts",
        "packages/compiler/box/boxes/item.ts",
      ])
    ).toEqual([
      repeatsParentViolation("scripts/check/check.ts", "check.ts", "check"),
      repeatsParentViolation(
        "packages/compiler/artifact/artifacts.ts",
        "artifacts.ts",
        "artifact"
      ),
      repeatsParentViolation(
        "packages/compiler/batches/batch.ts",
        "batch.ts",
        "batches"
      ),
      repeatsParentViolation(
        "packages/compiler/Hash/hash.ts",
        "hash.ts",
        "Hash"
      ),
      repeatsParentViolation(
        "packages/compiler/box/boxes/item.ts",
        "boxes",
        "box"
      ),
    ]);
  });

  it("allows a name that adds a word to its folder, and an identity's folder", () => {
    expect(
      pathViolations([
        "packages/compiler/artifact/verify.ts",
        "packages/compiler/hash/hashing.ts",
        "packages/compiler/check/check.test.ts",
        "packages/compiler/release/2026.ts",
        ".agents/skills/nakafa/nakafa.md",
        "packages/corpus/articles/articles/en.mdx",
      ])
    ).toEqual([
      "packages/compiler/check/check.test.ts: final test has no colocated packages/compiler/check/check.ts owner",
      repeatsParentViolation(
        "packages/compiler/check/check.test.ts",
        "check.test.ts",
        "check"
      ),
    ]);
  });

  it("leaves the names a tool writes alone, and still rejects its JavaScript", () => {
    expect(
      pathViolations([
        "packages/contracts/dist/source-map.d.ts",
        "packages/corpus/dist/manifest.json",
        "packages/backend/_generated/api-types.ts",
        "node_modules/left-pad/index.js",
      ])
    ).toEqual([
      "node_modules/left-pad/index.js: hand-written JavaScript source is not allowed",
    ]);
  });

  it("rejects orphan and every non-final Vitest test suffix", () => {
    expect(
      pathViolations([
        "packages/compiler/orphan.test.ts",
        "packages/compiler/view.ts",
        "packages/compiler/view.test.tsx",
        "packages/compiler/worker.spec.ts",
        "packages/compiler/runtime.test.mts",
        "packages/compiler/server.spec.cts",
      ])
    ).toEqual([
      "packages/compiler/orphan.test.ts: final test has no colocated packages/compiler/orphan.ts owner",
      "packages/compiler/view.test.tsx: final tests must use .test.ts",
      "packages/compiler/worker.spec.ts: final tests must use .test.ts",
      "packages/compiler/runtime.test.mts: final tests must use .test.ts",
      "packages/compiler/server.spec.cts: final tests must use .test.ts",
    ]);
  });

  it("rejects authored JSON files under packages/corpus outside package config and upstream Quran archives", () => {
    expect(
      pathViolations([
        "packages/corpus/data.json",
        "packages/corpus/material/lesson/very-long-source-slug/lesson.json",
        "packages/corpus/question-bank/tryout/germany/feststellungspruefung/mathematics/set-1/question-1/calibration.json",
      ])
    ).toEqual([
      "packages/corpus/data.json: authored JSON is not allowed under packages/corpus; use a typed TypeScript module",
      "packages/corpus/material/lesson/very-long-source-slug/lesson.json: authored JSON is not allowed under packages/corpus; use a typed TypeScript module",
      "packages/corpus/question-bank/tryout/germany/feststellungspruefung/mathematics/set-1/question-1/calibration.json: authored JSON is not allowed under packages/corpus; use a typed TypeScript module",
    ]);
  });

  it("still validates files in content roots and names beside identities", () => {
    expect(
      pathViolations([
        ".agents/skills/nakafa-content/references/question-bank.md",
        "docs/THIRD_PARTY.md",
        "packages/compiler/pnpm-workspace.yaml",
        "packages/corpus/articles/source-map.ts",
        "packages/corpus/material/lesson/very-long-source-slug/worked-example.mdx",
        "packages/corpus/quran/sources/german/edition-notes.pdf",
        "packages/corpus/question-bank/tryout/indonesia/snbt/reading-comprehension-and-writing/set-1/question-1/three-word-source.mdx",
        "packages/corpus/question-bank/tryout/indonesia/snbt/reading-comprehension-and-writing/set-1/question-x/item.ts",
        "packages/corpus/question-bank/tryout/indonesia/snbt/reading-comprehension-and-writing/set-1/kite-frame/reading-notes.mdx",
        "packages/corpus/question-bank/tryout/helpers/two-words/file.ts",
        "packages/corpus/question-bank/two-words/item.ts",
      ])
    ).toEqual([
      oneWordViolation(
        ".agents/skills/nakafa-content/references/question-bank.md",
        "question-bank.md"
      ),
      oneWordViolation("docs/THIRD_PARTY.md", "THIRD_PARTY.md"),
      "packages/compiler/pnpm-workspace.yaml: bun and package.json own the toolchain contract",
      oneWordViolation(
        "packages/compiler/pnpm-workspace.yaml",
        "pnpm-workspace.yaml"
      ),
      oneWordViolation(
        "packages/corpus/articles/source-map.ts",
        "source-map.ts"
      ),
      oneWordViolation(
        "packages/corpus/material/lesson/very-long-source-slug/worked-example.mdx",
        "worked-example.mdx"
      ),
      oneWordViolation(
        "packages/corpus/quran/sources/german/edition-notes.pdf",
        "edition-notes.pdf"
      ),
      oneWordViolation(
        "packages/corpus/question-bank/tryout/indonesia/snbt/reading-comprehension-and-writing/set-1/question-1/three-word-source.mdx",
        "reading-comprehension-and-writing"
      ),
      oneWordViolation(
        "packages/corpus/question-bank/tryout/indonesia/snbt/reading-comprehension-and-writing/set-1/question-1/three-word-source.mdx",
        "three-word-source.mdx"
      ),
      oneWordViolation(
        "packages/corpus/question-bank/tryout/indonesia/snbt/reading-comprehension-and-writing/set-1/question-x/item.ts",
        "reading-comprehension-and-writing"
      ),
      oneWordViolation(
        "packages/corpus/question-bank/tryout/indonesia/snbt/reading-comprehension-and-writing/set-1/question-x/item.ts",
        "question-x"
      ),
      oneWordViolation(
        "packages/corpus/question-bank/tryout/indonesia/snbt/reading-comprehension-and-writing/set-1/kite-frame/reading-notes.mdx",
        "reading-comprehension-and-writing"
      ),
      oneWordViolation(
        "packages/corpus/question-bank/tryout/indonesia/snbt/reading-comprehension-and-writing/set-1/kite-frame/reading-notes.mdx",
        "kite-frame"
      ),
      oneWordViolation(
        "packages/corpus/question-bank/tryout/indonesia/snbt/reading-comprehension-and-writing/set-1/kite-frame/reading-notes.mdx",
        "reading-notes.mdx"
      ),
      oneWordViolation(
        "packages/corpus/question-bank/tryout/helpers/two-words/file.ts",
        "two-words"
      ),
      oneWordViolation(
        "packages/corpus/question-bank/two-words/item.ts",
        "two-words"
      ),
    ]);
  });

  it.effect("reports every violation through the path report", () =>
    Effect.gen(function* () {
      const write = vi
        .spyOn(process.stderr, "write")
        .mockImplementation(() => true);

      yield* pathReport(["src/legacy.jsx", "src/ok.ts"]);

      expect(write).toHaveBeenCalledWith(
        "Repository path policy violations:\nsrc/legacy.jsx: hand-written JavaScript source is not allowed\n"
      );
      expect(process.exitCode).toBe(1);
    })
  );
});
