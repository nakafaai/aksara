import { AppLocaleCodeSchema } from "@nakafa/aksara-contracts/locale";
import {
  Array as Arr,
  HashMap,
  MutableHashMap,
  Option,
  Order,
  Schema,
} from "effect";
import { normalizeCopy } from "#scripts/check/titles";

/** Minimum recommended character length for a lesson meta description. */
export const DESCRIPTION_MIN_LENGTH = 50;

/** Maximum recommended character length for a lesson meta description. */
export const DESCRIPTION_MAX_LENGTH = 170;

const PREFIX_SEPARATOR_PATTERN = /\s*(?::|\s-\s)\s*/u;
const MATH_SEGMENT_PATTERN = /\$[^$]*\$|\\[a-zA-Z]+/gu;
const LETTER_TOKEN_PATTERN = /\p{L}+/gu;
const ACRONYM_OR_PROPER_TOKEN_PATTERN = /^(?:\p{Lu}+|\p{Lu}\p{Ll}*)$/u;

/** Public corpus page families inspected by the SEO metadata audit. */
export const SeoContentKindSchema = Schema.Literals([
  "article",
  "lesson",
  "page",
]);

/** Rule identifiers reported by the SEO metadata audit. */
export const SeoRuleSchema = Schema.Literals([
  "description-length",
  "duplicate-description",
  "duplicate-title",
  "redundant-title",
  "untranslated-locale",
]);
export type SeoRule = typeof SeoRuleSchema.Type;

/** Metadata fields extracted from one localized lesson, article, or page. */
export const SeoDocumentSchema = Schema.Struct({
  contentKey: Schema.String,
  description: Schema.optionalKey(Schema.String),
  file: Schema.String,
  kind: SeoContentKindSchema,
  locale: AppLocaleCodeSchema,
  searchTitle: Schema.optionalKey(Schema.String),
  subject: Schema.optionalKey(Schema.String),
  title: Schema.String,
  topicTitle: Schema.optionalKey(Schema.String),
});
export type SeoDocument = typeof SeoDocumentSchema.Type;

/** One deterministic metadata or anti-cannibalization finding. */
export const SeoFindingSchema = Schema.Struct({
  file: Schema.String,
  locale: AppLocaleCodeSchema,
  message: Schema.String,
  rule: SeoRuleSchema,
});
export type SeoFinding = typeof SeoFindingSchema.Type;

const byFile = Order.mapInput(Order.String, (doc: SeoDocument) => doc.file);
const byFinding = Order.combine(
  Order.combine(
    Order.mapInput(Order.String, (finding: SeoFinding) => finding.file),
    Order.mapInput(Order.String, (finding: SeoFinding) => finding.rule)
  ),
  Order.mapInput(Order.String, (finding: SeoFinding) => finding.message)
);

/** Returns the effective HTML title for a document, preferring `searchTitle`. */
export function effectiveTitle(document: SeoDocument): string {
  return document.searchTitle ?? document.title;
}

/** Builds one SEO finding attached to a document's file and locale. */
function makeFinding(
  doc: SeoDocument,
  rule: SeoRule,
  message: string
): SeoFinding {
  return { file: doc.file, locale: doc.locale, message, rule };
}

/** Maps every same-locale collision group onto per-document findings. */
function collisionFindings(
  documents: readonly SeoDocument[],
  keyOf: (document: SeoDocument) => string,
  rule: "duplicate-description" | "duplicate-title",
  describe: (doc: SeoDocument, peers: string) => string
): readonly SeoFinding[] {
  const buckets = MutableHashMap.empty<string, readonly SeoDocument[]>();
  for (const doc of documents) {
    const key = keyOf(doc);
    if (key.length === 0) {
      continue;
    }
    const bucketKey = `${doc.locale}\0${key}`;
    const existing = buckets.pipe(
      MutableHashMap.get(bucketKey),
      Option.getOrElse((): readonly SeoDocument[] => [])
    );
    MutableHashMap.set(buckets, bucketKey, Arr.append(existing, doc));
  }
  const groups = Arr.filter(
    Arr.map([...buckets], ([, group]) => Arr.sort(group, byFile)),
    (group) => group.length > 1
  );
  return Arr.flatMap(groups, (group) =>
    Arr.map(group, (doc) => {
      const peers = Arr.join(
        Arr.map(
          Arr.filter(group, (other) => other.file !== doc.file),
          ({ file }) => file
        ),
        ", "
      );
      return makeFinding(doc, rule, describe(doc, peers));
    })
  );
}

/** Flags lessons sharing the same normalized effective title within one locale. */
export function duplicateTitleFindings(
  documents: readonly SeoDocument[]
): readonly SeoFinding[] {
  return collisionFindings(
    Arr.filter(documents, ({ kind }) => kind === "lesson"),
    (doc) => normalizeCopy(effectiveTitle(doc)),
    "duplicate-title",
    (doc, peers) =>
      `Effective lesson title "${effectiveTitle(doc)}" collides in locale ${doc.locale} with ${peers}.`
  );
}

/** Flags lessons, articles, and pages sharing the same normalized description within one locale. */
export function duplicateDescriptionFindings(
  documents: readonly SeoDocument[]
): readonly SeoFinding[] {
  return collisionFindings(
    documents,
    (doc) => normalizeCopy(doc.description ?? ""),
    "duplicate-description",
    (doc, peers) =>
      `Description collides in locale ${doc.locale} with ${peers}.`
  );
}

/** Flags lessons with missing, ultra-short, or overly long meta descriptions. */
export function descriptionLengthFindings(
  documents: readonly SeoDocument[]
): readonly SeoFinding[] {
  return Arr.getSomes(
    Arr.map(
      Arr.filter(documents, ({ kind }) => kind === "lesson"),
      (doc) => {
        const { length } = (doc.description ?? "").trim();
        let message: string | undefined;
        if (length === 0) {
          message = `Lesson description is missing or empty (expected ${DESCRIPTION_MIN_LENGTH}-${DESCRIPTION_MAX_LENGTH} characters).`;
        } else if (length < DESCRIPTION_MIN_LENGTH) {
          message = `Lesson description is too short (${length} chars; minimum is ${DESCRIPTION_MIN_LENGTH}).`;
        } else if (length > DESCRIPTION_MAX_LENGTH) {
          message = `Lesson description is too long (${length} chars; maximum is ${DESCRIPTION_MAX_LENGTH}).`;
        }
        return message === undefined
          ? Option.none<SeoFinding>()
          : Option.some(makeFinding(doc, "description-length", message));
      }
    )
  );
}

/** Flags titles duplicating a parent subject/topic, repeating their own prefix, or repeated verbatim by their description. */
export function redundantTitleFindings(
  documents: readonly SeoDocument[]
): readonly SeoFinding[] {
  return Arr.flatMap(documents, (doc) => {
    const effective = effectiveTitle(doc);
    const effectiveNorm = normalizeCopy(effective);
    const titleNorm = normalizeCopy(doc.title);
    const descNorm = normalizeCopy(doc.description ?? "");
    const parentFinding =
      doc.kind === "lesson" && effectiveNorm.length > 0
        ? Option.map(
            Arr.findFirst(
              Arr.getSomes([
                Option.fromNullishOr(doc.subject),
                Option.fromNullishOr(doc.topicTitle),
              ]),
              (parent) => normalizeCopy(parent) === effectiveNorm
            ),
            (matched) =>
              makeFinding(
                doc,
                "redundant-title",
                `Lesson title "${effective}" duplicates its parent subject/topic "${matched}" verbatim.`
              )
          )
        : Option.none<SeoFinding>();
    const match = PREFIX_SEPARATOR_PATTERN.exec(effective);
    const prefixFinding = (() => {
      if (match === null) {
        return Option.none<SeoFinding>();
      }
      const first = normalizeCopy(effective.slice(0, match.index));
      const second = normalizeCopy(
        effective.slice(match.index + match[0].length)
      );
      return first.length > 0 && first === second
        ? Option.some(
            makeFinding(
              doc,
              "redundant-title",
              `Title "${effective}" repeats its own prefix.`
            )
          )
        : Option.none<SeoFinding>();
    })();
    const descFinding =
      descNorm.length > 0 &&
      (descNorm === titleNorm || descNorm === effectiveNorm)
        ? Option.some(
            makeFinding(
              doc,
              "redundant-title",
              `Description repeats title "${effective}" verbatim.`
            )
          )
        : Option.none<SeoFinding>();
    return Arr.getSomes([parentFinding, prefixFinding, descFinding]);
  });
}

/** Reports whether text consists only of math formulas, symbols, acronyms, or capitalized proper nouns. */
export function isFormulaOrProperNounOnly(text: string): boolean {
  const tokens =
    text.replaceAll(MATH_SEGMENT_PATTERN, " ").match(LETTER_TOKEN_PATTERN) ??
    [];
  return Arr.every(tokens, (token) =>
    ACRONYM_OR_PROPER_TOKEN_PATTERN.test(token)
  );
}

/** Flags non-English lessons whose title and description are byte-identical to English prose. */
export function untranslatedLocaleFindings(
  documents: readonly SeoDocument[]
): readonly SeoFinding[] {
  const lessons = Arr.filter(documents, ({ kind }) => kind === "lesson");
  const englishByKey = HashMap.fromIterable(
    Arr.map(
      Arr.filter(lessons, ({ locale }) => locale === "en"),
      (doc): [string, SeoDocument] => [doc.contentKey, doc]
    )
  );
  return Arr.getSomes(
    Arr.map(
      Arr.filter(lessons, ({ locale }) => locale !== "en"),
      (doc) => {
        const english = HashMap.get(englishByKey, doc.contentKey);
        if (Option.isNone(english)) {
          return Option.none<SeoFinding>();
        }
        const enTitle = english.value.title.trim();
        const enDesc = (english.value.description ?? "").trim();
        const identical =
          enTitle.length > 0 &&
          enDesc.length > 0 &&
          doc.title.trim() === enTitle &&
          (doc.description ?? "").trim() === enDesc;
        const prose = !(
          isFormulaOrProperNounOnly(enTitle) &&
          isFormulaOrProperNounOnly(enDesc)
        );
        return identical && prose
          ? Option.some(
              makeFinding(
                doc,
                "untranslated-locale",
                `Lesson title and description in locale ${doc.locale} are byte-identical to English (${english.value.file}).`
              )
            )
          : Option.none<SeoFinding>();
      }
    )
  );
}

/** Runs every SEO metadata and anti-cannibalization rule in deterministic order. */
export function auditMetadata(
  documents: readonly SeoDocument[]
): readonly SeoFinding[] {
  return Arr.sort(
    [
      ...duplicateTitleFindings(documents),
      ...duplicateDescriptionFindings(documents),
      ...descriptionLengthFindings(documents),
      ...redundantTitleFindings(documents),
      ...untranslatedLocaleFindings(documents),
    ],
    byFinding
  );
}
