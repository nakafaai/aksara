import { AppLocaleCodeSchema } from "@nakafa/aksara-contracts/locale";
import {
  Array as Arr,
  Console,
  Effect,
  FileSystem,
  Option,
  Schema,
} from "effect";
import { metadataString } from "#nakafa-content/mdx/metadata";
import { parseLessonMdx } from "#nakafa-content/mdx/parse";
import { trackedFiles } from "#scripts/check/files";
import type { SeoDocument, SeoRule } from "#scripts/check/metadata";
import {
  auditMetadata,
  SeoContentKindSchema,
  SeoFindingSchema,
} from "#scripts/check/metadata";
import { runEntry } from "#scripts/entry";

/** Structured audit summary emitted by CLI and JSON reports. */
export const SeoAuditSummarySchema = Schema.Struct({
  checked: Schema.Finite,
  countsByRule: Schema.Struct({
    "description-length": Schema.Finite,
    "duplicate-description": Schema.Finite,
    "duplicate-title": Schema.Finite,
    "redundant-title": Schema.Finite,
    "untranslated-locale": Schema.Finite,
  }),
  findings: Schema.Array(SeoFindingSchema),
  findingsCount: Schema.Finite,
});
export type SeoAuditSummary = typeof SeoAuditSummarySchema.Type;

const LESSON_FILE =
  /^packages\/corpus\/material\/lesson\/(?<slug>[^/]+\/[^/]+\/[^/]+)\/(?<locale>[a-z]{2})\.mdx$/u;
const ARTICLE_FILE =
  /^packages\/corpus\/articles\/(?<slug>.+)\/(?<locale>[a-z]{2})\.mdx$/u;
const PAGE_FILE =
  /^packages\/corpus\/pages\/(?<slug>[^/]+)\/(?<locale>[a-z]{2})\.mdx$/u;

const isLocale = Schema.is(AppLocaleCodeSchema);
const SummaryJsonSchema = Schema.fromJsonString(SeoAuditSummarySchema);

/** One tracked corpus file that owns learner-facing SEO metadata. */
const SeoPagePlaceSchema = Schema.Struct({
  contentKey: Schema.String,
  kind: SeoContentKindSchema,
  locale: AppLocaleCodeSchema,
});
type SeoPagePlace = typeof SeoPagePlaceSchema.Type;

/** CLI flags controlling audit output format and strict exit behavior. */
const SeoOptionsSchema = Schema.Struct({
  json: Schema.Boolean,
  strict: Schema.Boolean,
});
export type SeoOptions = typeof SeoOptionsSchema.Type;

/** One corpus MDX page that failed syntax parsing while reading metadata. */
export class SeoParseError extends Schema.TaggedError<
  SeoParseError,
  { readonly brand: unique symbol }
>()("SeoParseError", { file: Schema.String, message: Schema.String }) {}

/** Strict SEO audit failure raised when one or more metadata findings exist. */
export class SeoMetadataError extends Schema.TaggedError<
  SeoMetadataError,
  { readonly brand: unique symbol }
>()("SeoMetadataError", { findingsCount: Schema.Finite }) {}

/** Parses `--json` and `--strict` flags from CLI arguments. */
export function seoOptions(args: readonly string[]): SeoOptions {
  return {
    json: Arr.contains(args, "--json"),
    strict: Arr.contains(args, "--strict"),
  };
}

/** Classifies a lesson, article, or public page MDX file by content key and locale. */
export function seoPagePlace(file: string): Option.Option<SeoPagePlace> {
  const lessonMatch = LESSON_FILE.exec(file)?.groups;
  if (
    lessonMatch?.slug !== undefined &&
    lessonMatch.locale !== undefined &&
    isLocale(lessonMatch.locale)
  ) {
    return Option.some({
      contentKey: `material/lesson/${lessonMatch.slug}`,
      kind: "lesson",
      locale: lessonMatch.locale,
    });
  }
  const articleMatch = ARTICLE_FILE.exec(file)?.groups;
  if (
    articleMatch?.slug !== undefined &&
    articleMatch.locale !== undefined &&
    isLocale(articleMatch.locale)
  ) {
    return Option.some({
      contentKey: `articles/${articleMatch.slug}`,
      kind: "article",
      locale: articleMatch.locale,
    });
  }
  const pageMatch = PAGE_FILE.exec(file)?.groups;
  if (
    pageMatch?.slug !== undefined &&
    pageMatch.locale !== undefined &&
    isLocale(pageMatch.locale)
  ) {
    return Option.some({
      contentKey: `pages/${pageMatch.slug}`,
      kind: "page",
      locale: pageMatch.locale,
    });
  }
  return Option.none();
}

/** Extracts static SEO metadata from one corpus MDX source file. */
export const readSeoDocument = Effect.fn("AksaraSeo.readSeoDocument")(
  function* (file: string, source: string) {
    const place = seoPagePlace(file);
    if (Option.isNone(place)) {
      return Option.none<SeoDocument>();
    }
    const tree = yield* Effect.try({
      catch: (cause) => new SeoParseError({ file, message: String(cause) }),
      try: () => parseLessonMdx(source, file),
    });
    const description = metadataString(tree, "description");
    const searchTitle = metadataString(tree, "searchTitle");
    const subject = metadataString(tree, "subject");
    const title = metadataString(tree, "title") ?? "";
    const document: SeoDocument = {
      contentKey: place.value.contentKey,
      ...(description === undefined ? {} : { description }),
      file,
      kind: place.value.kind,
      locale: place.value.locale,
      ...(searchTitle === undefined ? {} : { searchTitle }),
      ...(subject === undefined ? {} : { subject }),
      title,
    };
    return Option.some(document);
  }
);

/** Loads and parses SEO metadata for every lesson, article, and page among the files. */
export const collectSeoDocuments = Effect.fn("AksaraSeo.collectSeoDocuments")(
  function* (files: readonly string[]) {
    const fileSystem = yield* FileSystem.FileSystem;
    const documents = yield* Effect.forEach(
      Arr.filter(files, (file) => Option.isSome(seoPagePlace(file))),
      (file) =>
        fileSystem
          .readFileString(file)
          .pipe(Effect.flatMap((source) => readSeoDocument(file, source))),
      { concurrency: 16 }
    );
    return Arr.getSomes(documents);
  }
);

/** Computes a structured summary with rule counts for one audited document set. */
export function summarizeAudit(
  documents: readonly SeoDocument[]
): SeoAuditSummary {
  const findings = auditMetadata(documents);
  /** Counts findings produced by one SEO audit rule. */
  const count = (rule: SeoRule) =>
    Arr.filter(findings, (finding) => finding.rule === rule).length;
  return {
    checked: documents.length,
    countsByRule: {
      "description-length": count("description-length"),
      "duplicate-description": count("duplicate-description"),
      "duplicate-title": count("duplicate-title"),
      "redundant-title": count("redundant-title"),
      "untranslated-locale": count("untranslated-locale"),
    },
    findings: [...findings],
    findingsCount: findings.length,
  };
}

/** Prints a human or JSON SEO audit report and fails only in strict mode when findings exist. */
export const reportSeoAudit = Effect.fn("AksaraSeo.reportSeoAudit")(function* (
  summary: SeoAuditSummary,
  options: SeoOptions
) {
  if (options.json) {
    yield* Console.log(yield* Schema.encodeEffect(SummaryJsonSchema)(summary));
  } else {
    for (const { file, message, rule } of summary.findings) {
      yield* options.strict
        ? Effect.logError(`${file} [${rule}] ${message}`)
        : Effect.logWarning(`${file} [${rule}] ${message}`);
    }
    const { countsByRule } = summary;
    yield* Effect.logInfo(
      `SEO metadata audit: ${summary.checked} documents checked; ${summary.findingsCount} findings (duplicate-title: ${countsByRule["duplicate-title"]}, duplicate-description: ${countsByRule["duplicate-description"]}, description-length: ${countsByRule["description-length"]}, redundant-title: ${countsByRule["redundant-title"]}, untranslated-locale: ${countsByRule["untranslated-locale"]}).`
    );
  }
  if (options.strict && summary.findingsCount > 0) {
    return yield* new SeoMetadataError({
      findingsCount: summary.findingsCount,
    });
  }
  return summary;
});

/** Runs the corpus-wide SEO metadata and anti-cannibalization audit. */
export const checkSeo = Effect.fn("AksaraSeo.checkSeo")(function* (
  options: SeoOptions
) {
  const documents = yield* collectSeoDocuments(yield* trackedFiles());
  return yield* reportSeoAudit(summarizeAudit(documents), options);
});

runEntry(import.meta.main, checkSeo(seoOptions(Arr.drop(process.argv, 2))));
