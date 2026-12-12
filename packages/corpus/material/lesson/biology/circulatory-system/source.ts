import type { LessonModule } from "#corpus/material/schema";

const lesson: LessonModule = {
  assetRoot: "material/lesson/biology/circulatory-system",
  domain: "biology",
  key: "lesson.biology.circulatory-system",
  kind: "lesson",
  retired: [
    {
      routeSlugs: {
        en: "heart-blood-and-vessels",
        id: "jantung-darah-dan-pembuluh",
        de: "herz-blut-und-gefaesse",
        ms: "jantung-darah-dan-salur",
      },
      slug: "heart-blood",
      successor: "blood",
    },
  ],
  routeSlugs: {
    de: "blutkreislauf",
    en: "circulatory-system",
    id: "sistem-peredaran-darah",
    ms: "sistem-peredaran-darah",
  },
  sections: ["blood", "heart", "vessels"],
  slug: "circulatory-system",
  translations: {
    de: {
      description: "Blut, Herz, Blutgefäße und Lymphe.",
      title: "Stofftransport bei Mensch und Tier",
    },
    en: {
      description: "Blood, the heart, blood vessels and lymph.",
      title: "Transport in Humans and Animals",
    },
    id: {
      description: "Darah, jantung, pembuluh darah, dan limfa.",
      title: "Sistem Transportasi",
    },
    ms: {
      description: "Darah, jantung, salur darah dan limfa.",
      title: "Pengangkutan dalam Manusia dan Haiwan",
    },
  },
};

export default lesson;
