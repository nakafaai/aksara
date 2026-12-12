import type { LessonModule } from "#corpus/material/schema";

const lesson: LessonModule = {
  assetRoot: "material/lesson/biology/genetic-technology",
  domain: "biology",
  key: "lesson.biology.genetic-technology",
  kind: "lesson",
  routeSlugs: {
    de: "gentechnik",
    en: "genetic-technology",
    id: "teknologi-genetika",
    ms: "teknologi-genetik",
  },
  sections: ["genetic-engineering", "dna-profiling"],
  slug: "genetic-technology",
  translations: {
    de: {
      description: "Gene übertragen, Insulin herstellen und DNA vergleichen.",
      title: "Gentechnik",
    },
    en: {
      description: "Gene transfer, insulin, GM crops, PCR and DNA profiles.",
      title: "Genetic Technology",
    },
    id: {
      description: "Transfer gen, insulin, tanaman GMO, PCR, dan profil DNA.",
      title: "Teknologi Genetika",
    },
    ms: {
      description: "Pindah gen, insulin, tanaman GMO, PCR dan profil DNA.",
      title: "Teknologi Genetik",
    },
  },
};

export default lesson;
