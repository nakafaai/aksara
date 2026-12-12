import { Array as Arr, Schema } from "effect";
import { withPublicationDates } from "#contracts/date";
import {
  ContentKeySchema,
  CorpusSourcePathSchema,
  PublicPathSchema,
} from "#contracts/ids";
import { AppLocaleSchema, ArtifactLocaleSchema } from "#contracts/locale";
import { encodeJsonText } from "#contracts/text/json";
import { isLowerKebab } from "#contracts/text/syntax";

/** Stable source-owned identity for one reviewed public site page. */
export const PageKeySchema = Schema.String.pipe(
  Schema.check(Schema.makeFilter(isLowerKebab)),
  Schema.brand("@NakafaAI/AksaraPageKey")
);
export type PageKey = typeof PageKeySchema.Type;

/** Minimum number of specific FAQs required on every marketing page. */
export const MIN_MARKETING_FAQS = 5;

/** Typed internal route destinations a marketing page's hero action resolves per locale. */
export const MARKETING_TARGETS = [
  "auth",
  "chat",
  "curricula",
  "pricing",
  "school",
  "school-enter",
  "school-new",
  "school-pricing",
  "security-policy",
  "tryout",
] as const;

/** Schema of one typed Nakafa route destination for a marketing action. */
export const MarketingTargetSchema = Schema.Literals(MARKETING_TARGETS);
export type MarketingTarget = typeof MarketingTargetSchema.Type;

/** The one primary action a marketing page's hero offers: its label and typed destination. */
export const PageActionSchema = Schema.Struct({
  label: Schema.Trimmed.check(Schema.isNonEmpty()),
  target: MarketingTargetSchema,
});
export type PageAction = typeof PageActionSchema.Type;

/** Audience funnel served by a marketing page's closing CTA and navigation context. */
export const PageAudienceSchema = Schema.Literals(["consumer", "school"]);
export type PageAudience = typeof PageAudienceSchema.Type;

/** Rendering surface of one reviewed site page: calm legal monospace or marketing editorial. */
export const PagePresentationSchema = Schema.Literals(["legal", "marketing"]);
export type PagePresentation = typeof PagePresentationSchema.Type;

/** One question and answer pair rendered on a marketing page and emitted as FAQPage JSON-LD. */
export const PageFaqSchema = Schema.Struct({
  answer: Schema.Trimmed.check(Schema.isNonEmpty()),
  question: Schema.Trimmed.check(Schema.isNonEmpty()),
});
export type PageFaq = typeof PageFaqSchema.Type;

/**
 * Checks that marketing pages supply audience, hero action, FAQ heading, and
 * >= 5 FAQs while legal pages supply none.
 */
function hasCoherentPagePresentation(input: {
  readonly action?: PageAction | undefined;
  readonly audience?: PageAudience | undefined;
  readonly faqs?: readonly PageFaq[] | undefined;
  readonly faqTitle?: string | undefined;
  readonly presentation?: PagePresentation | undefined;
}) {
  if (input.presentation === "marketing") {
    return (
      input.action !== undefined &&
      input.audience !== undefined &&
      input.faqTitle !== undefined &&
      input.faqs !== undefined &&
      input.faqs.length >= MIN_MARKETING_FAQS
    );
  }
  return (
    input.action === undefined &&
    input.audience === undefined &&
    input.faqTitle === undefined &&
    input.faqs === undefined
  );
}

const PageFaqsSchema = Schema.Array(PageFaqSchema).pipe(
  Schema.check(Schema.isMinLength(MIN_MARKETING_FAQS))
);

/** Exact metadata consumed by human, agent, and sitemap page surfaces. */
export const PageMetadataSchema = withPublicationDates({
  action: Schema.optionalKey(PageActionSchema),
  audience: Schema.optionalKey(PageAudienceSchema),
  description: Schema.Trimmed.check(Schema.isNonEmpty()),
  faqs: Schema.optionalKey(PageFaqsSchema),
  faqTitle: Schema.optionalKey(Schema.Trimmed.check(Schema.isNonEmpty())),
  presentation: Schema.optionalKey(PagePresentationSchema),
  title: Schema.Trimmed.check(Schema.isNonEmpty()),
}).pipe(
  Schema.check(
    Schema.makeFilter(hasCoherentPagePresentation, {
      message:
        "Expected marketing pages to declare action, audience, faqTitle, and at least 5 FAQs, and legal pages to omit them.",
    })
  )
);
export type PageMetadata = typeof PageMetadataSchema.Type;

const PublicPageRouteFields = {
  appLocale: AppLocaleSchema,
  artifactLocale: ArtifactLocaleSchema,
  contentKey: ContentKeySchema,
  pageKey: PageKeySchema,
  publicPath: PublicPathSchema,
};

/** Checks stable page identity separately from its locale-owned public path. */
function hasCoherentPageRoute(input: {
  readonly contentKey: string;
  readonly pageKey: string;
}) {
  return input.contentKey === `pages/${input.pageKey}`;
}

/** Public page bodies use the same locale for routes and artifacts. */
function hasCoherentPageLocales(input: {
  readonly appLocale: string;
  readonly artifactLocale: string;
}) {
  return input.appLocale === input.artifactLocale;
}

/** Stable identity and locale-owned public route for one reviewed site page. */
export const PublicPageRouteSchema = Schema.Struct(PublicPageRouteFields).pipe(
  Schema.check(
    Schema.makeFilter(hasCoherentPageLocales, {
      message: "Expected public page route and artifact locales to match.",
    })
  ),
  Schema.check(
    Schema.makeFilter(hasCoherentPageRoute, {
      message: "Expected the public page content key to match its page key.",
    })
  )
);
export type PublicPageRoute = typeof PublicPageRouteSchema.Type;

/** Canonical signed read model for one reviewed public site page. */
export const PublicPageProjectionSchema = Schema.Struct({
  ...PublicPageRouteFields,
  kind: Schema.Literal("public-page"),
  metadata: PageMetadataSchema,
  sitemap: Schema.Literal(true),
  sourcePath: CorpusSourcePathSchema,
}).pipe(
  Schema.check(
    Schema.makeFilter(hasCoherentPageLocales, {
      message: "Expected public page route and artifact locales to match.",
    })
  ),
  Schema.check(
    Schema.makeFilter(hasCoherentPageRoute, {
      message: "Expected the public page content key to match its page key.",
    })
  )
);
export type PublicPageProjection = typeof PublicPageProjectionSchema.Type;

/** Combines one reviewed page route with its strict localized metadata. */
export function makePublicPageProjection(input: {
  readonly metadata: PageMetadata;
  readonly route: PublicPageRoute;
  readonly sourcePath: typeof CorpusSourcePathSchema.Type;
}) {
  return PublicPageProjectionSchema.make({
    ...input.route,
    kind: "public-page",
    metadata: input.metadata,
    sitemap: true,
    sourcePath: input.sourcePath,
  });
}

/** Serializes one public page projection with stable signed field order. */
export function canonicalizePublicPageProjection(
  projection: PublicPageProjection
) {
  const metadata = {
    ...(projection.metadata.action === undefined
      ? {}
      : {
          action: {
            label: projection.metadata.action.label,
            target: projection.metadata.action.target,
          },
        }),
    ...(projection.metadata.audience === undefined
      ? {}
      : { audience: projection.metadata.audience }),
    ...(projection.metadata.dateModified === undefined
      ? {}
      : { dateModified: projection.metadata.dateModified }),
    datePublished: projection.metadata.datePublished,
    description: projection.metadata.description,
    ...(projection.metadata.faqTitle === undefined
      ? {}
      : { faqTitle: projection.metadata.faqTitle }),
    ...(projection.metadata.faqs === undefined
      ? {}
      : {
          faqs: Arr.map(projection.metadata.faqs, ({ answer, question }) => ({
            answer,
            question,
          })),
        }),
    ...(projection.metadata.presentation === undefined
      ? {}
      : { presentation: projection.metadata.presentation }),
    title: projection.metadata.title,
  };
  return encodeJsonText({
    appLocale: projection.appLocale,
    artifactLocale: projection.artifactLocale,
    contentKey: projection.contentKey,
    kind: projection.kind,
    metadata,
    pageKey: projection.pageKey,
    publicPath: projection.publicPath,
    sitemap: projection.sitemap,
    sourcePath: projection.sourcePath,
  });
}
