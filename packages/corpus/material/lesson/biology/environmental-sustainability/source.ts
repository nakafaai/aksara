import type { LessonModule } from "#corpus/material/schema";

const lesson: LessonModule = {
  assetRoot: "material/lesson/biology/environmental-sustainability",
  domain: "biology",
  key: "lesson.biology.environmental-sustainability",
  kind: "lesson",
  routeSlugs: {
    de: "oekologische-nachhaltigkeit",
    en: "environmental-sustainability",
    id: "kelestarian-lingkungan",
    ms: "kelestarian-alam-sekitar",
  },
  sections: ["deforestation", "pollution", "conservation", "green-technology"],
  slug: "environmental-sustainability",
  translations: {
    de: {
      description: "Abholzung, Verschmutzung, Naturschutz und grüne Technik.",
      title: "Ökologische Nachhaltigkeit",
    },
    en: {
      description: "Deforestation, pollution, conservation and green tech.",
      title: "Environmental Sustainability",
    },
    id: {
      description: "Hutan, pencemaran, konservasi, dan teknologi hijau.",
      title: "Kelestarian Lingkungan",
    },
    ms: {
      description: "Hutan, pencemaran, pemuliharaan dan teknologi hijau.",
      title: "Kelestarian Alam Sekitar",
    },
  },
};

export default lesson;
