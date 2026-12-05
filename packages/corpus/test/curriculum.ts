import { merdekaLearningOutcomes } from "#corpus/curriculum/merdeka/documents";

/** One cited official outcome for test mappings, so a test changes one field at a time. */
export const citedOutcomes = [
  {
    code: "Matematika, Fase F, elemen Aljabar dan Fungsi",
    ...merdekaLearningOutcomes,
  },
] as const;

/** Builds complete localized translations for one test curriculum node. */
export function curriculumTranslations(prefix: string) {
  return {
    en: { routeSlug: `${prefix}-en`, title: `${prefix} EN` },
    id: { routeSlug: `${prefix}-id`, title: `${prefix} ID` },
  };
}

/** Builds one minimal curriculum input carrying a candidate hub description. */
export function hubCurriculumWithDescription(description: unknown) {
  const base = curriculumTranslations("math");
  return {
    programKey: "merdeka",
    tree: [
      {
        key: "invalid-description",
        level: "subject",
        order: 1,
        translations: {
          en: { ...base.en, description },
          id: base.id,
        },
      },
    ],
  };
}

/** Invalid hub descriptions rejected by the curriculum node source schema. */
export const INVALID_HUB_DESCRIPTIONS = [
  "",
  "x".repeat(221),
  " Padded",
  "Two  spaces",
  "Line\nbreak",
  undefined,
] as const;
