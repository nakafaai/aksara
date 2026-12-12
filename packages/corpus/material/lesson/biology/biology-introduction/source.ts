import type { LessonModule } from "#corpus/material/schema";

const lesson: LessonModule = {
  assetRoot: "material/lesson/biology/biology-introduction",
  domain: "biology",
  key: "lesson.biology.biology-introduction",
  kind: "lesson",
  routeSlugs: {
    en: "introduction-to-biology",
    id: "pengantar-biologi",
    de: "einfuehrung-in-die-biologie",
    ms: "pengenalan-kepada-biologi",
  },
  sections: [
    "laboratory-safety",
    "scientific-investigation",
    "biological-drawing",
  ],
  slug: "biology-introduction",
  translations: {
    en: {
      description: "Lab safety, fair investigations, and biological drawing.",
      title: "Introduction to Biology",
    },
    id: {
      description: "Kerja aman di lab, penyelidikan, dan gambar biologi.",
      title: "Pengantar Biologi",
    },
    de: {
      description: "Laborsicherheit, Versuche und biologisches Zeichnen.",
      title: "Einführung in die Biologie",
    },
    ms: {
      description: "Keselamatan makmal, penyiasatan dan lukisan biologi.",
      title: "Pengenalan kepada Biologi",
    },
  },
};

export default lesson;
