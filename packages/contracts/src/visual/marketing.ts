import { Schema } from "effect";

import type { RichSlot } from "#contracts/visual/card";
import { TextSchema } from "#contracts/visual/card";
import { markup } from "#contracts/visual/entry";
import type { NinaAct } from "#contracts/visual/nina";
import { NinaActSchema } from "#contracts/visual/nina";

/** Typed internal route destinations that marketing CTA buttons resolve per locale. */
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

/** Schema of one typed Nakafa route destination for marketing actions. */
export const MarketingTargetSchema = Schema.Literals(MARKETING_TARGETS);
export type MarketingTarget = typeof MarketingTargetSchema.Type;

/** Live interactive Nakafa product sections that marketing pages may embed lazily. */
export const MARKETING_SHOWCASES = [
  "curricula",
  "lesson",
  "letter",
  "medals",
  "memory",
  "nina",
  "privacy",
  "school-exams",
  "school-forum",
  "school-insight",
  "school-library",
  "school-parents",
  "school-player",
  "school-reports",
  "school-tasks",
  "school-year",
  "tryout",
] as const;

/** Schema of one live interactive Nakafa showcase widget. */
export const MarketingShowcaseSchema = Schema.Literals(MARKETING_SHOWCASES);
export type MarketingShowcase = typeof MarketingShowcaseSchema.Type;

/**
 * Built-in whole-body Nina acts drawn inside each live showcase widget, used by
 * the compiler to ensure no Nina act repeats twice on one marketing page.
 */
export const SHOWCASE_NINA_ACTS: Readonly<
  Record<MarketingShowcase, readonly NinaAct[]>
> = {
  curricula: ["unrolling"],
  lesson: ["painting"],
  letter: [],
  medals: [],
  memory: ["pinning"],
  nina: ["typing"],
  privacy: ["guarding"],
  "school-exams": ["dealing"],
  "school-forum": ["chatting"],
  "school-insight": ["scouting"],
  "school-library": ["reading"],
  "school-parents": ["strolling"],
  "school-player": ["writing"],
  "school-reports": ["stamping"],
  "school-tasks": ["carrying"],
  "school-year": ["graduating"],
  tryout: ["dinging", "thinking"],
};

/** Built-in Nina acts drawn by Nakafa's consumer and School closing bands. */
export const AUDIENCE_CLOSING_NINA_ACT: Readonly<
  Record<"consumer" | "school", NinaAct>
> = {
  consumer: "juggling",
  school: "ringing",
};

/** Visual Catalog component names reserved exclusively for marketing pages. */
export const MARKETING_VISUAL_NAMES = [
  "ComparisonTable",
  "FitVerdict",
  "MarketingCta",
  "MarketingHero",
  "MarketingSection",
  "ProductShowcase",
] as const;

/** Schema of one marketing-only Visual Catalog component name. */
export const MarketingVisualNameSchema = Schema.Literals(
  MARKETING_VISUAL_NAMES
);
export type MarketingVisualName = typeof MarketingVisualNameSchema.Type;

const AnchorSchema = Schema.String.check(Schema.isPattern(/^#[a-z0-9-]+$/u));
const SectionIdSchema = Schema.String.check(Schema.isPattern(/^[a-z0-9-]+$/u));

/** Checks that a marketing action names either a typed target or an in-page anchor. */
function hasExclusiveDestination(action: {
  readonly anchor?: string | undefined;
  readonly target?: MarketingTarget | undefined;
}) {
  return (action.anchor !== undefined) !== (action.target !== undefined);
}

/** One typed button action in a marketing hero or closing CTA. */
export const MarketingActionSchema = Schema.Struct({
  anchor: Schema.optionalKey(AnchorSchema),
  label: TextSchema,
  target: Schema.optionalKey(MarketingTargetSchema),
}).pipe(
  Schema.check(
    Schema.makeFilter(hasExclusiveDestination, {
      message:
        "Expected a marketing action with either a target or an anchor, not both or neither.",
    })
  )
);
export type MarketingAction = typeof MarketingActionSchema.Type;

/** One factual row inside a side-by-side comparison table. */
export const ComparisonRowSchema = Schema.Struct({
  competitor: TextSchema,
  dimension: TextSchema,
  nakafa: TextSchema,
});
export type ComparisonRow = typeof ComparisonRowSchema.Type;

const ComparisonTableSchema = Schema.Struct({
  competitorLabel: TextSchema,
  dimensionLabel: TextSchema,
  methodologyNote: TextSchema,
  nakafaLabel: TextSchema,
  rows: Schema.Array(ComparisonRowSchema).pipe(
    Schema.check(Schema.isMinLength(3))
  ),
});

const FitVerdictSchema = Schema.Struct({
  competitorPoints: Schema.Array(TextSchema).pipe(
    Schema.check(Schema.isMinLength(2))
  ),
  competitorSummary: TextSchema,
  competitorTitle: TextSchema,
  nakafaPoints: Schema.Array(TextSchema).pipe(
    Schema.check(Schema.isMinLength(2))
  ),
  nakafaSummary: TextSchema,
  nakafaTitle: TextSchema,
});

const MarketingCtaSchema = Schema.Struct({
  lead: TextSchema,
  ninaAct: Schema.optionalKey(NinaActSchema),
  primaryAction: MarketingActionSchema,
  secondaryAction: Schema.optionalKey(MarketingActionSchema),
  title: TextSchema,
});

const MarketingSectionSchema = Schema.Struct({
  id: SectionIdSchema,
  lead: Schema.optionalKey(TextSchema),
  ninaAct: Schema.optionalKey(NinaActSchema),
  title: TextSchema,
  tone: Schema.optionalKey(Schema.Literals(["dark", "page"])),
});

const ProductShowcaseSchema = Schema.Struct({
  showcase: MarketingShowcaseSchema,
});

/**
 * Marketing Visual Catalog components authored in Aksara MDX pages and rendered
 * by Nakafa's marketing surface. Heroes are centered by contract (no split layout
 * or eyebrow prop exists), every Nina act is schema-checked, and live product
 * showcases map cleanly to Nakafa's lazy-loaded product widgets.
 */
export function marketingVisuals<E>(rich: RichSlot<E>) {
  return {
    ComparisonTable: markup(ComparisonTableSchema),
    FitVerdict: markup(FitVerdictSchema),
    MarketingCta: markup(MarketingCtaSchema),
    MarketingHero: markup(
      Schema.Struct({
        lead: TextSchema,
        ninaAct: NinaActSchema,
        primaryAction: MarketingActionSchema,
        secondaryAction: Schema.optionalKey(MarketingActionSchema),
        title: rich,
      })
    ),
    MarketingSection: markup(MarketingSectionSchema),
    ProductShowcase: markup(ProductShowcaseSchema),
  };
}
