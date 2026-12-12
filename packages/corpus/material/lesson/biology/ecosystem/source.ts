import type { LessonModule } from "#corpus/material/schema";

const lesson: LessonModule = {
  assetRoot: "material/lesson/biology/ecosystem",
  domain: "biology",
  key: "lesson.biology.ecosystem",
  kind: "lesson",
  retired: [
    {
      routeSlugs: {
        en: "community-and-population",
        id: "komunitas-dan-populasi",
        de: "gemeinschaft-und-population",
        ms: "komuniti-dan-populasi",
      },
      slug: "community-population",
      successor: "food-webs",
    },
  ],
  routeSlugs: {
    de: "oekosystem",
    en: "ecosystem",
    id: "ekosistem",
    ms: "ekosistem",
  },
  sections: ["food-webs", "succession", "populations"],
  slug: "ecosystem",
  translations: {
    de: {
      description: "Nahrungsnetze, Sukzession und Populationsökologie.",
      title: "Ökosystem",
    },
    en: {
      description: "Food webs, succession, and population ecology.",
      title: "Ecosystem",
    },
    id: {
      description: "Jaring-jaring makanan, suksesi, dan ekologi populasi.",
      title: "Ekosistem",
    },
    ms: {
      description: "Siratan makanan, sesaran dan ekologi populasi.",
      title: "Ekosistem",
    },
  },
};

export default lesson;
