import type { LessonModule } from "#corpus/material/schema";

const lesson: LessonModule = {
  assetRoot: "material/lesson/biology/classification-system",
  domain: "biology",
  key: "lesson.biology.classification-system",
  kind: "lesson",
  routeSlugs: {
    de: "klassifikation-und-benennung",
    en: "classification-and-naming",
    id: "sistem-klasifikasi-dan-tata-nama",
    ms: "sistem-pengelasan-dan-penamaan",
  },
  sections: ["naming-and-keys", "ranks-and-kingdoms"],
  slug: "classification-system",
  translations: {
    de: {
      description: "Arten benennen, bestimmen und in sechs Reiche ordnen.",
      title: "Klassifikation und Benennung",
    },
    en: {
      description: "Name species, use keys, and sort the six kingdoms.",
      title: "Classification and Naming",
    },
    id: {
      description: "Tata nama spesies, kunci determinasi, dan enam kingdom.",
      title: "Sistem Klasifikasi dan Tata Nama",
    },
    ms: {
      description: "Namakan spesies, guna kunci dan kelaskan enam alam.",
      title: "Pengelasan dan Penamaan Organisma",
    },
  },
};

export default lesson;
