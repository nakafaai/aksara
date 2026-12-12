import type { LessonModule } from "#corpus/material/schema";

const lesson: LessonModule = {
  assetRoot: "material/lesson/biology/reproduction",
  domain: "biology",
  key: "lesson.biology.reproduction",
  kind: "lesson",
  retired: [
    {
      routeSlugs: {
        en: "cycle-development-and-growth",
        id: "siklus-perkembangan-dan-pertumbuhan",
        de: "zyklus-entwicklung-und-wachstum",
        ms: "kitar-perkembangan-dan-pertumbuhan",
      },
      slug: "cycle-growth",
      successor: "gametogenesis",
    },
  ],
  routeSlugs: {
    de: "fortpflanzung-und-wachstum",
    en: "reproduction-and-growth",
    id: "reproduksi-dan-pertumbuhan",
    ms: "pembiakan-dan-pertumbuhan",
  },
  sections: [
    "gametogenesis",
    "menstrual-cycle",
    "foetal-development",
    "growth",
  ],
  slug: "reproduction",
  translations: {
    de: {
      description: "Keimzellen, Zyklus, Embryonalentwicklung und Wachstum.",
      title: "Fortpflanzung und Wachstum",
    },
    en: {
      description: "Gametes, menstruation, foetal development, and growth.",
      title: "Reproduction and Growth",
    },
    id: {
      description: "Gamet, menstruasi, perkembangan janin, dan pertumbuhan.",
      title: "Reproduksi dan Pertumbuhan",
    },
    ms: {
      description: "Gamet, kitar haid, perkembangan fetus dan pertumbuhan.",
      title: "Pembiakan dan Pertumbuhan",
    },
  },
};

export default lesson;
