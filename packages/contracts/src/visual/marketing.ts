import { Schema } from "effect";

import { markup } from "#contracts/visual/entry";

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

/** Visual Catalog component names reserved exclusively for marketing pages. */
export const MARKETING_VISUAL_NAMES = ["ProductShowcase"] as const;

/** Schema of one marketing-only Visual Catalog component name. */
export const MarketingVisualNameSchema = Schema.Literals(
  MARKETING_VISUAL_NAMES
);
export type MarketingVisualName = typeof MarketingVisualNameSchema.Type;

const ProductShowcaseSchema = Schema.Struct({
  showcase: MarketingShowcaseSchema,
});

/**
 * Marketing Visual Catalog components authored in Aksara MDX pages and rendered
 * by Nakafa's marketing surface. Only a live product widget needs its own
 * component: headings, paragraphs, lists, and tables are plain MDX that the
 * design system draws, and the page draws its hero, FAQ, and closing band from
 * page metadata.
 */
export function marketingVisuals() {
  return {
    ProductShowcase: markup(ProductShowcaseSchema),
  };
}
