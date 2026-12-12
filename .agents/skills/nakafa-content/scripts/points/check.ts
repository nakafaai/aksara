#!/usr/bin/env node

import { NodeRuntime, NodeServices } from "@effect/platform-node";
import {
  Array as Arr,
  Console,
  Effect,
  FileSystem,
  HashSet,
  Option,
  Path,
} from "effect";
import { parseLessonMdx } from "#nakafa-content/mdx/parse";
import {
  baseFiles,
  changedFiles,
  readBase,
  resolveBase,
  touchedFiles,
} from "#nakafa-content/points/base";
import type { DocumentParts } from "#nakafa-content/points/document";
import { inspectDocument } from "#nakafa-content/points/document";
import { PointsCheckError, unreadable } from "#nakafa-content/points/error";
import { figureCorrections, keptScenes } from "#nakafa-content/points/figure";
import { collectFiles } from "#nakafa-content/points/files";
import type { PointsFinding } from "#nakafa-content/points/finding";
import { findLiteralPoints } from "#nakafa-content/points/literal";
import type { CheckOptions } from "#nakafa-content/points/options";
import { parseOptions } from "#nakafa-content/points/options";
import type { FileFinding, PointsReport } from "#nakafa-content/points/report";
import { printReport, shortRevision } from "#nakafa-content/points/report";
import {
  lessonOf,
  lessonScenes,
  sceneShortfalls,
} from "#nakafa-content/points/scene";
import { sceneUniquenessFindings } from "#nakafa-content/points/unique";
import { findVisualLoss } from "#nakafa-content/points/visual";

const LESSON_CORPUS_ROOT = "packages/corpus/material/lesson";

/** Orders findings by their position in one document. */
function byPosition(left: PointsFinding, right: PointsFinding): number {
  return left.line - right.line || left.column - right.column;
}

/** Parses one authored document, naming the revision it was read from. */
const parseDocument = Effect.fn("PointsCheck.parseDocument")(
  (label: string, source: string) =>
    Effect.try({
      catch: (cause) =>
        new PointsCheckError({
          detail: `Cannot parse ${label}: ${String(cause)}`,
          reason: "unparseable-document",
        }),
      try: () => inspectDocument(parseLessonMdx(source, label)),
    })
);

/** Reads and parses one document from the working tree. */
const loadDocument = Effect.fn("PointsCheck.loadDocument")(function* (
  root: string,
  file: string
) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const source = yield* fileSystem
    .readFileString(path.join(root, file))
    .pipe(Effect.mapError(unreadable(file)));
  const document = yield* parseDocument(file, source);
  return { document, source };
});

/**
 * One changed section file, named with the lesson it came from at the base and
 * the lesson it sits in now, in one locale.
 */
interface LessonChange {
  readonly base: string;
  readonly file: string;
  readonly head: string;
  readonly locale: string;
}

/**
 * Pairs a changed section file with its lesson at the base and now. Sections
 * of one lesson split, merge, and trade visuals, so a section is compared as
 * part of its whole lesson rather than as one file. A file that leaves a lesson
 * or changes locale keeps the file comparison.
 */
function lessonChange(
  file: string,
  baseFile: string
): Option.Option<LessonChange> {
  return Option.flatMap(lessonOf(file), (head) =>
    lessonOf(baseFile).pipe(
      Option.filter((old) => old.locale === head.locale),
      Option.map((old) => ({
        base: old.lesson,
        file,
        head: head.lesson,
        locale: head.locale,
      }))
    )
  );
}

/** Tells whether one file is a section of the lesson in the locale. */
function inLesson(file: string, lesson: string, locale: string): boolean {
  return Option.exists(
    lessonOf(file),
    (section) => section.lesson === lesson && section.locale === locale
  );
}

/** Joins the visuals of every section file of one lesson in one locale. */
function lessonParts(
  documents: readonly (readonly [string, DocumentParts])[],
  lesson: string,
  locale: string
): DocumentParts {
  const sections = Arr.filter(documents, ([file]) =>
    inLesson(file, lesson, locale)
  );
  return {
    elements: Arr.flatMap(sections, ([, parts]) => parts.elements),
    nodes: Arr.flatMap(sections, ([, parts]) => parts.nodes),
  };
}

/** Reads every section file one lesson had in one locale at the base revision. */
const baseLessonParts = Effect.fn("PointsCheck.baseLessonParts")(function* (
  root: string,
  base: string,
  change: LessonChange
) {
  const files = yield* baseFiles(root, base, change.base);
  const sections = Arr.filter(files, (file) =>
    inLesson(file, change.base, change.locale)
  );
  const documents = yield* Effect.forEach(sections, (file) =>
    readBase(root, base, file).pipe(
      Effect.flatMap((source) =>
        parseDocument(`${file} at ${shortRevision(base)}`, source)
      ),
      Effect.map((document) => [file, document] as const)
    )
  );
  return lessonParts(documents, change.base, change.locale);
});

/** The lesson folders that the touched files belong to. */
function lessonsOf(touched: readonly string[]) {
  return HashSet.fromIterable(
    Arr.flatMap(touched, (file) =>
      lessonOf(file).pipe(
        Option.map(({ lesson }) => lesson),
        Option.toArray
      )
    )
  );
}

/**
 * Adds every section file of the corpus lessons that the targets left out,
 * because a lesson's scene count spans all of its sections and cross-lesson
 * visual uniqueness compares against every other lesson in the corpus.
 */
const corpusLessonDocuments = Effect.fn("PointsCheck.corpusLessonDocuments")(
  function* (
    root: string,
    lessons: HashSet.HashSet<string>,
    documents: readonly (readonly [string, DocumentParts])[]
  ) {
    const fileSystem = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const loaded = HashSet.fromIterable(Arr.map(documents, ([file]) => file));
    const hasCorpusRoot = yield* fileSystem
      .exists(path.join(root, LESSON_CORPUS_ROOT))
      .pipe(Effect.mapError(unreadable(LESSON_CORPUS_ROOT)));
    const roots = hasCorpusRoot
      ? [LESSON_CORPUS_ROOT]
      : yield* lessons.pipe(
          Arr.fromIterable,
          Effect.filter((lesson) =>
            fileSystem
              .exists(path.join(root, lesson))
              .pipe(Effect.mapError(unreadable(lesson)))
          )
        );
    if (roots.length === 0) {
      return documents;
    }
    const missing = Arr.filter(
      yield* collectFiles(root, roots),
      (file) => !HashSet.has(loaded, file)
    );
    const added = yield* Effect.forEach(missing, (file) =>
      Effect.map(
        loadDocument(root, file),
        ({ document }) => [file, document] as const
      )
    );
    return Arr.appendAll(documents, added);
  }
);

/** Checks every document below the targets against the rules and its base. */
const checkPoints = Effect.fn("PointsCheck.checkPoints")(function* (
  root: string,
  options: CheckOptions
) {
  const path = yield* Path.Path;
  const files = yield* collectFiles(root, options.targets);
  const base = yield* resolveBase(root, options.base);
  const targets = options.targets.map(
    (target) => path.relative(root, path.resolve(root, target)) || "."
  );
  const changed = yield* changedFiles(root, base, targets);
  const touched = yield* touchedFiles(root, base, targets);
  const findings: FileFinding[] = [];
  const documents: [string, DocumentParts][] = [];
  const lessonChanges = new Map<string, LessonChange>();
  let compared = 0;
  for (const file of files) {
    const { document, source } = yield* loadDocument(root, file);
    documents.push([file, document]);
    const found = findLiteralPoints(source, document);
    const baseFile = changed.get(file);
    const change =
      baseFile === undefined ? Option.none() : lessonChange(file, baseFile);
    if (Option.isSome(change)) {
      compared += 1;
      const { base: from, head, locale } = change.value;
      const key = `${from} ${head} ${locale}`;
      if (!lessonChanges.has(key)) {
        lessonChanges.set(key, change.value);
      }
    } else if (baseFile !== undefined) {
      compared += 1;
      const baseSource = yield* readBase(root, base, baseFile);
      const baseDocument = yield* parseDocument(
        `${baseFile} at ${shortRevision(base)}`,
        baseSource
      );
      const loss = findVisualLoss(baseDocument, document);
      if (loss) {
        found.push(loss);
      }
    }
    findings.push(
      ...found.sort(byPosition).map((entry) => ({ ...entry, file }))
    );
  }
  const lessons = lessonsOf(touched);
  const scenes = yield* corpusLessonDocuments(root, lessons, documents);
  for (const change of lessonChanges.values()) {
    const loss = findVisualLoss(
      yield* baseLessonParts(root, base, change),
      lessonParts(scenes, change.head, change.locale)
    );
    if (loss) {
      findings.push({ ...loss, file: change.file });
    }
  }
  // A lesson whose change only corrects its figures keeps its count (D26).
  const corrections = yield* figureCorrections(root, base, touched, changed);
  const now = lessonScenes(scenes);
  const before = lessonScenes(
    Arr.map(
      scenes,
      ([file, document]) =>
        [file, corrections.baseParts.get(file) ?? document] as const
    )
  );
  const checked = options.all
    ? HashSet.fromIterable(Arr.map(now, ({ lesson }) => lesson))
    : HashSet.difference(lessons, keptScenes(corrections.lessons, now, before));
  return {
    base,
    compared,
    files: files.length,
    findings,
    scenes: sceneShortfalls(now, checked),
    uniqueness: sceneUniquenessFindings(scenes, checked),
  } satisfies PointsReport;
});

/** Runs the gate with every typed failure reported as exit code 2. */
export const runMain = Effect.fn("PointsCheck.runMain")(function* (
  arguments_: readonly string[],
  root: string
) {
  return yield* Effect.provide(
    Effect.gen(function* () {
      const options = yield* parseOptions(arguments_);
      return yield* printReport(yield* checkPoints(root, options));
    }).pipe(
      Effect.catchTag("PointsCheckError", (error) =>
        Console.error(`${error._tag} [${error.reason}]: ${error.detail}`).pipe(
          Effect.as(2)
        )
      )
    ),
    NodeServices.layer
  );
});

if (process.argv[1] === import.meta.filename) {
  runMain(process.argv.slice(2), process.cwd()).pipe(
    Effect.andThen((code) =>
      Effect.sync(() => {
        process.exitCode = code;
      })
    ),
    NodeRuntime.runMain
  );
}
