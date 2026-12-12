import {
  biologyBookXI,
  merdekaLearningOutcomes,
} from "#corpus/curriculum/merdeka/documents";
import { materialNode, unitNode } from "#corpus/curriculum/schema";

/** Chapter 3 unit for Kurikulum Merdeka Kelas 11 Biologi: Plant Regulation Processes. */
export const merdekaClass11PlantRegulationUnit = unitNode({
  children: [
    materialNode({
      key: "class-11-biology-plant-regulation-transport",
      level: "lesson",
      materialKeys: ["lesson.biology.plant-transport"],
      order: 10,
      outcomes: [
        {
          code: "Biologi, Fase F, elemen Pemahaman Biologi",
          ...merdekaLearningOutcomes,
        },
        {
          code: "Bab 3 Proses Pengaturan pada Tumbuhan",
          ...biologyBookXI,
        },
      ],
    }),
    materialNode({
      key: "class-11-biology-plant-regulation-response",
      level: "lesson",
      materialKeys: ["lesson.biology.plant-response"],
      order: 20,
      outcomes: [
        {
          code: "Biologi, Fase F, elemen Pemahaman Biologi",
          ...merdekaLearningOutcomes,
        },
        {
          code: "Bab 3 Proses Pengaturan pada Tumbuhan",
          ...biologyBookXI,
        },
      ],
    }),
  ],
  key: "class-11-biology-plant-regulation",
  materialCard: {
    de: {
      description: "Verfolge Wassertransport und Reaktionen in Pflanzen.",
      title: "Regulationsprozesse bei Pflanzen",
    },
    en: {
      description: "Trace plant transport and hormone responses.",
      title: "Regulation Processes in Plants",
    },
    id: {
      description: "Telusuri transpor dan respons hormon tumbuhan.",
      title: "Proses Pengaturan pada Tumbuhan",
    },
    ms: {
      description: "Jejaki pengangkutan dan gerak balas tumbuhan.",
      title: "Proses Pengawalaturan pada Tumbuhan",
    },
  },
  order: 30,
  translations: {
    de: {
      routeSlug: "regulationsprozesse-bei-pflanzen",
      title: "Regulationsprozesse bei Pflanzen",
    },
    en: {
      routeSlug: "regulation-processes-in-plants",
      title: "Regulation Processes in Plants",
    },
    id: {
      routeSlug: "proses-pengaturan-pada-tumbuhan",
      title: "Proses Pengaturan pada Tumbuhan",
    },
    ms: {
      routeSlug: "proses-pengawalaturan-pada-tumbuhan",
      title: "Proses Pengawalaturan pada Tumbuhan",
    },
  },
});

/** Chapter 8 unit for Kurikulum Merdeka Kelas 11 Biologi: Growth and Development of Organisms. */
export const merdekaClass11GrowthDevelopmentUnit = unitNode({
  children: [
    materialNode({
      key: "class-11-biology-growth-development-plant-tissue",
      level: "lesson",
      materialKeys: ["lesson.biology.plant-tissue"],
      order: 10,
      outcomes: [
        {
          code: "Biologi, Fase F, elemen Pemahaman Biologi",
          ...merdekaLearningOutcomes,
        },
        {
          code: "Bab 8 Tumbuh Kembang Makhluk Hidup",
          ...biologyBookXI,
        },
      ],
    }),
  ],
  key: "class-11-biology-growth-development",
  materialCard: {
    de: {
      description: "Verfolge Meristeme, Wachstum und Gewebebildung.",
      title: "Wachstum und Entwicklung von Lebewesen",
    },
    en: {
      description: "Follow meristems, primary and secondary growth.",
      title: "Growth and Development of Living Organisms",
    },
    id: {
      description: "Ikuti meristem, pertumbuhan primer, dan sekunder.",
      title: "Tumbuh Kembang Makhluk Hidup",
    },
    ms: {
      description: "Ikuti meristem, pertumbuhan primer dan sekunder.",
      title: "Pertumbuhan dan Perkembangan Organisma",
    },
  },
  order: 80,
  translations: {
    de: {
      routeSlug: "wachstum-und-entwicklung-von-lebewesen",
      title: "Wachstum und Entwicklung von Lebewesen",
    },
    en: {
      routeSlug: "growth-and-development-of-living-organisms",
      title: "Growth and Development of Living Organisms",
    },
    id: {
      routeSlug: "tumbuh-kembang-makhluk-hidup",
      title: "Tumbuh Kembang Makhluk Hidup",
    },
    ms: {
      routeSlug: "pertumbuhan-dan-perkembangan-organisma",
      title: "Pertumbuhan dan Perkembangan Organisma",
    },
  },
});
