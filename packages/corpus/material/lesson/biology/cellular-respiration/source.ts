import type { LessonModule } from "#corpus/material/schema";

const lesson: LessonModule = {
  assetRoot: "material/lesson/biology/cellular-respiration",
  domain: "biology",
  key: "lesson.biology.cellular-respiration",
  kind: "lesson",
  retired: [
    {
      routeSlugs: {
        en: "aerobic-respiration-and-fermentation",
        id: "respirasi-aerob-dan-fermentasi",
        de: "zellatmung-und-gaerung",
        ms: "respirasi-aerob-dan-fermentasi",
      },
      slug: "aerobic-fermentation",
      successor: "aerobic-respiration",
    },
  ],
  routeSlugs: {
    en: "cellular-respiration",
    id: "respirasi-sel",
    de: "zellatmung",
    ms: "respirasi-sel",
  },
  sections: [
    "aerobic-respiration",
    "measuring-respiration",
    "lactic-acid-fermentation",
    "alcoholic-fermentation",
  ],
  slug: "cellular-respiration",
  translations: {
    en: {
      description: "Aerobic respiration, respirometers, and fermentation.",
      title: "Cellular Respiration",
    },
    id: {
      description: "Respirasi aerob, respirometer, dan fermentasi.",
      title: "Respirasi Sel",
    },
    de: {
      description: "Aerobe Atmung, Respirometer und Gärung.",
      title: "Zellatmung",
    },
    ms: {
      description: "Respirasi aerob, respirometer dan fermentasi.",
      title: "Respirasi Sel",
    },
  },
};

export default lesson;
