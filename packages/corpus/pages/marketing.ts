import { Array as Arr } from "effect";
import type { PageSourceInput } from "#corpus/pages/schema";

/** Consumer feature pages, served under `features/<slug>` in every locale. */
const FEATURE_SLUGS = [
  "3d-labs",
  "ai-tutor",
  "curriculum",
  "for-parents",
  "practice",
  "tryout",
] as const;

/** Nakafa School capability pages, served under `school/<slug>` in every locale. */
const SCHOOL_SLUGS = [
  "classroom",
  "exams",
  "insight",
  "parents",
  "reports",
  "security",
] as const;

/** Comparison pages, served under `compare/<slug>` in every locale. */
const COMPARE_SLUGS = [
  "nakafa-school-vs-google-classroom",
  "nakafa-school-vs-quizizz",
  "nakafa-vs-brilliant",
  "nakafa-vs-cerebrum",
  "nakafa-vs-colearn",
  "nakafa-vs-khan-academy",
  "nakafa-vs-pahamify",
  "nakafa-vs-quipper",
  "nakafa-vs-ruangguru",
] as const;

/**
 * Builds one marketing page source. Marketing pages keep one English public
 * path in every locale, like Nakafa's `pricing` and `school/pricing`, so the
 * live `/{locale}/features/*`, `/{locale}/school/*`, and `/{locale}/compare/*`
 * URLs stay exactly as they are.
 */
function marketingPage(pageKey: string, publicPath: string): PageSourceInput {
  return {
    pageKey,
    publicPaths: {
      de: publicPath,
      en: publicPath,
      id: publicPath,
      ms: publicPath,
    },
    sourceRoot: `pages/${pageKey}`,
  };
}

/** All 21 Aksara-authored consumer feature, School capability, and comparison pages. */
export const marketingPageSources: readonly PageSourceInput[] = Arr.flatten([
  Arr.map(FEATURE_SLUGS, (slug) =>
    marketingPage(`features-${slug}`, `features/${slug}`)
  ),
  Arr.map(SCHOOL_SLUGS, (slug) =>
    marketingPage(`school-${slug}`, `school/${slug}`)
  ),
  Arr.map(COMPARE_SLUGS, (slug) => marketingPage(slug, `compare/${slug}`)),
]);
