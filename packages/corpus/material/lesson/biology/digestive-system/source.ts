import type { LessonModule } from "#corpus/material/schema";

const lesson: LessonModule = {
  assetRoot: "material/lesson/biology/digestive-system",
  domain: "biology",
  key: "lesson.biology.digestive-system",
  kind: "lesson",
  routeSlugs: {
    de: "verdauungssystem",
    en: "digestive-system",
    id: "sistem-pencernaan",
    ms: "sistem-pencernaan",
  },
  sections: ["diet", "digestion", "enzymes"],
  slug: "digestive-system",
  translations: {
    de: {
      description: "Ernährung, Energie, Verdauung, Aufnahme und Enzyme.",
      title: "Ernährung und Verdauung",
    },
    en: {
      description: "Diet and food energy, digestion, absorption and enzymes.",
      title: "Nutrition and Digestion",
    },
    id: {
      description: "Gizi, energi makanan, pencernaan, penyerapan, dan enzim.",
      title: "Nutrisi dan Pencernaan",
    },
    ms: {
      description: "Gizi, tenaga makanan, pencernaan, penyerapan dan enzim.",
      title: "Nutrisi dan Pencernaan",
    },
  },
};

export default lesson;
