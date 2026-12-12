import { CorpusSourcePathSchema } from "@nakafa/aksara-contracts/ids";
import type { AppLocaleCode } from "@nakafa/aksara-contracts/locale";
import { APP_LOCALE_CODES } from "@nakafa/aksara-contracts/locale";
import {
  decodeLessonText,
  decodeSectionText,
  discoverMaterialSources,
} from "@nakafa/aksara-corpus/material/folder";
import type { LessonMaterialSource } from "@nakafa/aksara-corpus/material/schema";
import {
  Array as Arr,
  Effect,
  HashMap,
  Option,
  Schema,
  String as Str,
} from "effect";
import { mergeBase } from "#scripts/check/visuals";
import { runEntry } from "#scripts/entry";
import { runGit } from "#scripts/git";

/** The folder whose domain folders hold one folder per lesson. */
const LESSON_ROOT = "packages/corpus/material/lesson";

/** The ref a change is measured from, as the points and visuals checks measure it. */
const BASE_REF = "origin/main";

/** Git could not compare this change with the revision it left main at. */
export class RouteGitError extends Schema.TaggedError<
  RouteGitError,
  { readonly brand: unique symbol }
>()("RouteGitError", { message: Schema.String }) {}

/** This change drops public lesson routes that no live or retired section still answers. */
export class RouteSuccessionError extends Schema.TaggedError<
  RouteSuccessionError,
  { readonly brand: unique symbol }
>()("RouteSuccessionError", { findings: Schema.Array(Schema.String) }) {}

/** Runs one Git command and returns its output, or fails naming the command. */
const gitText = Effect.fn("AksaraRoutes.gitText")(function* (
  args: readonly string[]
) {
  const result = yield* runGit(args);
  if (result.exitCode !== 0) {
    return yield* new RouteGitError({
      message: `git ${Arr.join(args, " ")} failed: ${result.stderr.trim()}`,
    });
  }
  return result.stdout;
});

/** One lesson or section module that this change deleted or edited, and the lesson it belongs to. */
const ChangedModuleSchema = Schema.Struct({
  file: Schema.String,
  kind: Schema.Literals(["lesson", "section"]),
  lesson: Schema.String,
});
type ChangedModule = typeof ChangedModuleSchema.Type;

/**
 * Reads the lesson and section modules that a `git diff --name-status
 * --no-renames` listing of the lesson root deleted or edited. Each such row is
 * its one-letter status, a tab, and the file.
 */
export function changedModules(listing: string) {
  const rows = Arr.filter(Str.split(listing, "\n"), Str.isNonEmpty);
  return Arr.flatMap(rows, (row): ChangedModule[] => {
    const status = row.charAt(0);
    const file = row.slice(2);
    if (status !== "D" && status !== "M") {
      return [];
    }
    const parts = Str.split(file.slice(LESSON_ROOT.length + 1), "/");
    const lesson = Arr.join(Arr.take(parts, 2), "/");
    if (parts.length === 4 && parts[3] === "section.ts") {
      return [{ file, kind: "section", lesson }];
    }
    if (parts.length === 3 && parts[2] === "source.ts") {
      return [{ file, kind: "lesson", lesson }];
    }
    return [];
  });
}

/** Whether a lesson still answers one route slug in one locale, as a live or a retired section. */
function answers(
  lesson: LessonMaterialSource,
  locale: AppLocaleCode,
  slug: string
) {
  return (
    Arr.some(
      lesson.sections,
      ({ routeSlugs }) => routeSlugs[locale] === slug
    ) ||
    Arr.some(
      lesson.retired ?? [],
      ({ routeSlugs }) => routeSlugs[locale] === slug
    )
  );
}

/** The routes of one locale map that a lesson no longer answers, each as a finding. */
function lostRoutes(input: {
  readonly file: string;
  readonly lesson: Option.Option<LessonMaterialSource>;
  readonly routeSlugs: Readonly<
    Partial<Record<AppLocaleCode, string | undefined>>
  >;
  readonly slug: string;
}) {
  return Arr.flatMap(APP_LOCALE_CODES, (locale) => {
    const route = input.routeSlugs[locale];
    if (
      route === undefined ||
      Option.exists(input.lesson, (lesson) => answers(lesson, locale, route))
    ) {
      return [];
    }
    return [
      `${input.file}: the ${locale} route "${route}" of section "${input.slug}" no longer answers. Keep it on a live section, or add { slug: "${input.slug}", successor: "<live section>", routeSlugs: { ${locale}: "${route}" } } to its lesson's retired list.`,
    ];
  });
}

/** The routes of the lesson's own path that changed, each as a finding: they move every section. */
function movedTopic(
  file: string,
  before: Readonly<Partial<Record<AppLocaleCode, string | undefined>>>,
  lesson: Option.Option<LessonMaterialSource>
) {
  if (Option.isNone(lesson)) {
    return [];
  }
  return Arr.flatMap(APP_LOCALE_CODES, (locale) => {
    const route = before[locale];
    const now = lesson.value.routeSlugs[locale];
    if (route === undefined || now === route) {
      return [];
    }
    return [
      `${file}: the ${locale} lesson route "${route}" changed, which moves every section's public address. Keep "${route}".`,
    ];
  });
}

/** The findings of one deleted or edited module against the lessons this change leaves. */
const moduleFindings = Effect.fn("AksaraRoutes.moduleFindings")(function* (
  base: string,
  change: ChangedModule,
  lessons: HashMap.HashMap<string, LessonMaterialSource>
) {
  const text = yield* gitText(["show", `${base}:${change.file}`]);
  const folder = CorpusSourcePathSchema.make(
    change.file.slice(0, change.file.lastIndexOf("/"))
  );
  const lesson = HashMap.get(lessons, change.lesson);
  if (change.kind === "section") {
    const before = yield* decodeSectionText(folder, text);
    return lostRoutes({
      file: change.file,
      lesson,
      routeSlugs: before.routeSlugs,
      slug: folder.slice(folder.lastIndexOf("/") + 1),
    });
  }
  const before = yield* decodeLessonText(folder, text);
  const retired = Arr.flatMap(before.retired ?? [], ({ routeSlugs, slug }) =>
    lostRoutes({ file: change.file, lesson, routeSlugs, slug })
  );
  return [...movedTopic(change.file, before.routeSlugs, lesson), ...retired];
});

/**
 * Every public lesson route that the corpus answered at `base`, as a live or a
 * retired section, and that the working tree no longer answers, each as a
 * finding. A section that a change deletes or renames keeps its old routes by
 * naming them in its lesson's `retired` list.
 */
export const routeFindings = Effect.fn("AksaraRoutes.routeFindings")(function* (
  base: string
) {
  const listing = yield* gitText([
    "diff",
    "--name-status",
    "--no-renames",
    base,
    "--",
    LESSON_ROOT,
  ]);
  const changes = changedModules(listing);
  if (changes.length === 0) {
    return [];
  }
  const sources = yield* discoverMaterialSources(".");
  const lessons = HashMap.fromIterable(
    Arr.map(
      sources,
      (source) => [`${source.domain}/${source.slug}`, source] as const
    )
  );
  const findings = yield* Effect.forEach(changes, (change) =>
    moduleFindings(base, change, lessons)
  );
  return Arr.flatten(findings);
});

/**
 * The gate's check: fails when this change, measured from where it left `ref`,
 * drops a public lesson route that no section answers any more.
 */
export const checkRoutes = Effect.fn("AksaraRoutes.checkRoutes")(function* (
  ref: string
) {
  const findings = yield* routeFindings(yield* mergeBase(ref));
  if (findings.length > 0) {
    for (const finding of findings) {
      yield* Effect.logError(finding);
    }
    return yield* new RouteSuccessionError({ findings });
  }
  yield* Effect.logInfo("Lesson routes: every public route still answers.");
});

runEntry(import.meta.main, checkRoutes(BASE_REF));
