import { Array as Arr, Effect, HashSet, Option } from "effect";

import {
  enforceViolations,
  isGenerated,
  trackedFiles,
} from "#scripts/check/files";
import { runEntry } from "#scripts/entry";

const WORD_SEPARATOR_PATTERN = /[-_.\s]+/u;
const CAMEL_WORD_PATTERN = /(?<lower>[\p{Ll}\d])(?<upper>\p{Lu})/gu;
const ACRONYM_WORD_PATTERN = /(?<acronym>\p{Lu}+)(?<word>\p{Lu}\p{Ll})/gu;
const NUMBER_PATTERN = /^\d+$/u;
const EXTENSION_PATTERN = /(?<=[^.])\.[^.]+$/u;
const DOCUMENT_PATTERN = /^[A-Z][A-Z\d]*(?:_[A-Z\d]+)+(?:\.md)?$/u;
const JAVASCRIPT_PATTERN = /\.[cm]?jsx?$/u;
const JSON_PATTERN = /\.json$/u;
const RUNNABLE_TEST_FILE_PATTERN = /\.(?:spec|test)\.[cm]?[jt]sx?$/u;
const FINAL_TEST_FILE_PATTERN = /\.test\.ts$/u;
const CORPUS_ROOT = ["packages", "corpus"];
const QURAN_SOURCES_ROOT = ["packages", "corpus", "quran", "sources"];
const CORPUS_CONFIG_FILES = HashSet.make(
  "packages/corpus/package.json",
  "packages/corpus/tsconfig.build.json",
  "packages/corpus/tsconfig.json"
);
const FORBIDDEN_FILE_NAMES = HashSet.make(
  ".node-version",
  ".npmrc",
  ".nvmrc",
  "bun.lockb",
  "deno.lock",
  "npm-shrinkwrap.json",
  "package-lock.json",
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
  "yarn.lock"
);
/** Repository files whose exact names the toolchain mandates. */
const TOOLCHAIN_FILES = HashSet.make("bun.lock", "bunfig.toml");
const ROLE_SUFFIXES = HashSet.make("build", "config", "d", "spec", "test");
/** Roots whose folders are content identities, such as lesson and article slugs. */
const CONTENT_ROOTS = [
  ["packages", "corpus", "articles"],
  ["packages", "corpus", "curriculum"],
  ["packages", "corpus", "material", "lesson"],
  ["packages", "corpus", "pages"],
];
/** Roots whose direct entries are skill identities that agents invoke by name. */
const SKILL_ROOTS = [
  [".agents", "skills"],
  [".claude", "skills"],
];
const QUESTION_BANK_ROOT = ["packages", "corpus", "question-bank"];
const QUESTION_BANK_PREFIX = [...QUESTION_BANK_ROOT, "tryout"];
const QUESTION_SEGMENT_PATTERN = /^question-[1-9]\d*$/u;
const QUESTION_SOURCE_PATTERN =
  /^(?:calibration\.ts|item\.ts|(?:answer|question)\.[a-z]{2,3}(?:-[a-z0-9]+)*\.mdx)$/u;
const STIMULUS_SOURCE_PATTERN = /^stimulus\.[a-z]{2,3}(?:-[a-z0-9]+)*\.mdx$/u;
const SOURCE_KEY_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

/** Returns the semantic words in one folder name or extensionless file name. */
function words(segment: string, isFile: boolean): string[] {
  const name = isFile ? segment.replace(EXTENSION_PATTERN, "") : segment;
  const tokens = Arr.filter(
    name
      .replace(ACRONYM_WORD_PATTERN, "$1 $2")
      .replace(CAMEL_WORD_PATTERN, "$1 $2")
      .split(WORD_SEPARATOR_PATTERN),
    (word) => word.length > 0
  );
  const semantic = Arr.reverse(
    Arr.dropWhile(Arr.reverse(tokens), (word) =>
      HashSet.has(ROLE_SUFFIXES, word)
    )
  );
  return Arr.filter(semantic, (word) => !NUMBER_PATTERN.test(word));
}

/** Checks whether a path starts with one exact repository-owned prefix. */
function hasPrefix(segments: readonly string[], prefix: readonly string[]) {
  return Arr.every(
    prefix,
    (segment, prefixIndex) => segments[prefixIndex] === segment
  );
}

/**
 * Recognizes a complete generic bank source without owning exam inventory: a
 * file of a numbered question, or a reading that the questions of a set share.
 */
function isBankSource(segments: readonly string[]) {
  if (!hasPrefix(segments, QUESTION_BANK_PREFIX)) {
    return false;
  }

  const hierarchy = Arr.dropRight(
    Arr.drop(segments, QUESTION_BANK_PREFIX.length),
    2
  );
  const folder = Arr.get(segments, segments.length - 2);
  const source = Arr.last(segments);
  const isQuestion =
    Option.exists(folder, (segment) =>
      QUESTION_SEGMENT_PATTERN.test(segment)
    ) && Option.exists(source, (name) => QUESTION_SOURCE_PATTERN.test(name));
  const isStimulus =
    Option.exists(folder, (segment) => SOURCE_KEY_PATTERN.test(segment)) &&
    Option.exists(source, (name) => STIMULUS_SOURCE_PATTERN.test(name));

  return (
    hierarchy.length >= 4 &&
    Arr.every(hierarchy, (segment) => SOURCE_KEY_PATTERN.test(segment)) &&
    (isQuestion || isStimulus)
  );
}

/** Allows content and skill identities that contracts and agents own by name. */
function isIdentity(segments: readonly string[], index: number) {
  const isFolder = index < segments.length - 1;
  if (
    Arr.some(
      CONTENT_ROOTS,
      (root) => isFolder && hasPrefix(segments, root) && index >= root.length
    )
  ) {
    return true;
  }
  if (
    Arr.some(
      SKILL_ROOTS,
      (root) => hasPrefix(segments, root) && index === root.length
    )
  ) {
    return true;
  }
  if (
    hasPrefix(segments, QUESTION_BANK_ROOT) &&
    index === QUESTION_BANK_ROOT.length - 1
  ) {
    return true;
  }
  return isBankSource(segments) && index >= QUESTION_BANK_PREFIX.length;
}

/** A word and its plurals, compared without case. */
function forms(word: string): readonly string[] {
  const lower = word.toLowerCase();
  return [lower, `${lower}s`, `${lower}es`];
}

/**
 * Whether a one-word name repeats the word of the folder it stands in, alone or as its plural, as `artifact/artifacts.ts`
 * or `check/check.ts` do. A capability groups its modules under its own word, so each module names what it adds.
 */
function repeatsFolder(name: readonly string[], folder: readonly string[]) {
  return Option.match(Option.all([Arr.head(name), Arr.head(folder)]), {
    onNone: () => false,
    onSome: ([word, parent]) =>
      name.length === 1 &&
      folder.length === 1 &&
      (Arr.contains(forms(parent), word.toLowerCase()) ||
        Arr.contains(forms(word), parent.toLowerCase())),
  });
}

/** Allows toolchain files and uppercase repository documents by convention. */
function isConventionalFile(file: string, basename: string) {
  if (HashSet.has(TOOLCHAIN_FILES, file)) {
    return true;
  }
  const isDocumentPath = file === basename || file === `.github/${basename}`;
  return isDocumentPath && DOCUMENT_PATTERN.test(basename);
}

/** Checks whether a path is an authored JSON file under `packages/corpus`, outside package config and upstream Quran archives. */
function isForbiddenCorpusJson(file: string, segments: readonly string[]) {
  return (
    JSON_PATTERN.test(file) &&
    !isGenerated(file) &&
    hasPrefix(segments, CORPUS_ROOT) &&
    !HashSet.has(CORPUS_CONFIG_FILES, file) &&
    !hasPrefix(segments, QURAN_SOURCES_ROOT)
  );
}

/**
 * Collects forbidden toolchains, JavaScript, authored corpus JSON, multi-word path names, and names that repeat their
 * folder's word. A directory a tool writes keeps the names its tool gives it.
 */
export function pathViolations(files: readonly string[]): readonly string[] {
  const tracked = HashSet.fromIterable(files);
  return Arr.flatMap(files, (file) => {
    const segments = file.split("/");
    const toolchainViolation = Option.exists(Arr.last(segments), (basename) =>
      HashSet.has(FORBIDDEN_FILE_NAMES, basename)
    )
      ? [`${file}: bun and package.json own the toolchain contract`]
      : [];
    const sourceViolation = JAVASCRIPT_PATTERN.test(file)
      ? [`${file}: hand-written JavaScript source is not allowed`]
      : [];
    const corpusJsonViolation = isForbiddenCorpusJson(file, segments)
      ? [
          `${file}: authored JSON is not allowed under packages/corpus; use a typed TypeScript module`,
        ]
      : [];
    const ownerPath = file.replace(FINAL_TEST_FILE_PATTERN, ".ts");
    const ownerViolation =
      FINAL_TEST_FILE_PATTERN.test(file) && !HashSet.has(tracked, ownerPath)
        ? [`${file}: final test has no colocated ${ownerPath} owner`]
        : [];
    const testSourceViolation =
      RUNNABLE_TEST_FILE_PATTERN.test(file) &&
      !FINAL_TEST_FILE_PATTERN.test(file)
        ? [`${file}: final tests must use .test.ts`]
        : [];
    const named = isGenerated(file) ? [] : segments;
    const nameViolations = Arr.flatMap(named, (segment, index) => {
      const isFile = index === segments.length - 1;
      if (
        isIdentity(segments, index) ||
        (isFile && isConventionalFile(file, segment))
      ) {
        return [];
      }
      const name = words(segment, isFile);
      if (name.length > 1) {
        return [
          `${file}: ${segment} must be one word; rename to one concise domain word or group under a domain folder (for example artifact/verify.ts)`,
        ];
      }
      const folder = Arr.get(segments, index - 1);
      return Option.match(folder, {
        onNone: () => [],
        onSome: (parent) =>
          !isIdentity(segments, index - 1) &&
          repeatsFolder(name, words(parent, false))
            ? [
                `${file}: ${segment} repeats its parent folder "${parent}"; rename it to the capability it adds`,
              ]
            : [],
      });
    });

    return [
      ...toolchainViolation,
      ...sourceViolation,
      ...corpusJsonViolation,
      ...ownerViolation,
      ...testSourceViolation,
      ...nameViolations,
    ];
  });
}

/** Reports every repository path that breaks the path policy. */
export const pathReport = Effect.fn("AksaraPolicy.pathReport")(
  (files: readonly string[]) =>
    Effect.sync(() => {
      enforceViolations(
        "Repository path policy violations",
        pathViolations(files)
      );
    })
);

runEntry(import.meta.main, trackedFiles().pipe(Effect.flatMap(pathReport)));
