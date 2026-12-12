import type { LessonModule } from "#corpus/material/schema";

const lesson: LessonModule = {
  assetRoot: "material/lesson/chemistry/manufactured-substances",
  domain: "chemistry",
  key: "lesson.chemistry.manufactured-substances",
  kind: "lesson",
  routeSlugs: {
    en: "manufactured-substances-in-industry",
    id: "bahan-buatan-dalam-industri",
    de: "industriell-hergestellte-stoffe",
    ms: "bahan-buatan-dalam-industri",
  },
  sections: ["alloys", "glass", "ceramics", "composites"],
  slug: "manufactured-substances",
  translations: {
    en: {
      description:
        "See why alloys, glass, ceramics and composites behave as they do.",
      title: "Manufactured Substances in Industry",
    },
    id: {
      description:
        "Lihat alasan sifat paduan logam, kaca, keramik, dan komposit.",
      title: "Bahan Buatan dalam Industri",
    },
    de: {
      description:
        "Sieh, warum Legierungen, Glas, Keramik und Verbunde so wirken.",
      title: "Industriell hergestellte Stoffe",
    },
    ms: {
      description:
        "Lihat sebab sifat aloi, kaca, seramik dan komposit berbeza.",
      title: "Bahan Buatan dalam Industri",
    },
  },
};

export default lesson;
