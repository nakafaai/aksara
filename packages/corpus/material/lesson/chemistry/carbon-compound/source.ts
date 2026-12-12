import type { LessonModule } from "#corpus/material/schema";

const lesson: LessonModule = {
  assetRoot: "material/lesson/chemistry/carbon-compound",
  domain: "chemistry",
  key: "lesson.chemistry.carbon-compound",
  kind: "lesson",
  retired: [
    {
      routeSlugs: {
        en: "homologous-series-and-isomers",
        id: "deret-homolog-dan-isomer",
        de: "homologe-reihen-und-isomere",
        ms: "siri-homolog-dan-isomer",
      },
      slug: "homologous-series",
      successor: "series",
    },
  ],
  routeSlugs: {
    en: "carbon-compound",
    id: "senyawa-karbon",
    de: "kohlenstoffverbindungen",
    ms: "sebatian-karbon",
  },
  sections: ["series", "crude-oil", "hydrocarbons", "functional-groups"],
  slug: "carbon-compound",
  translations: {
    en: {
      description: "Identify homologous series, reactions and isomers.",
      title: "Carbon Compound",
    },
    id: {
      description: "Kenali deret homolog, reaksinya, dan isomer.",
      title: "Senyawa Karbon",
    },
    de: {
      description: "Erkenne homologe Reihen, Reaktionen und Isomere.",
      title: "Kohlenstoffverbindungen",
    },
    ms: {
      description: "Kenal pasti siri homolog, tindak balas dan isomer.",
      title: "Sebatian Karbon",
    },
  },
};

export default lesson;
