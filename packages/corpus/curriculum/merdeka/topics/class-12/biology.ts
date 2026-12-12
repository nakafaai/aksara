import {
  biologyBookXII,
  merdekaLearningOutcomes,
} from "#corpus/curriculum/merdeka/documents";
import { materialNode, unitNode } from "#corpus/curriculum/schema";

/** The Kurikulum Merdeka Kelas 12 Biologi units, in the chapter order of the Kemendikdasmen Buku Siswa Biologi SMA/MA Kelas XII (Edisi Revisi). */
export const merdekaClass12BiologyTopicNodes = [
  unitNode({
    children: [
      materialNode({
        key: "class-12-biology-enzyme-metabolism-respiration",
        level: "lesson",
        materialKeys: ["lesson.biology.cellular-respiration"],
        order: 10,
        outcomes: [
          {
            code: "Biologi, Fase F, elemen Pemahaman Biologi",
            ...merdekaLearningOutcomes,
          },
          { code: "Bab 1 Enzim dan Metabolisme", ...biologyBookXII },
        ],
      }),
      materialNode({
        key: "class-12-biology-enzyme-metabolism-photosynthesis",
        level: "lesson",
        materialKeys: ["lesson.biology.leaf-structure"],
        order: 20,
        outcomes: [
          {
            code: "Biologi, Fase F, elemen Pemahaman Biologi",
            ...merdekaLearningOutcomes,
          },
          { code: "Bab 1 Enzim dan Metabolisme", ...biologyBookXII },
        ],
      }),
    ],
    key: "class-12-biology-enzyme-metabolism",
    materialCard: {
      de: {
        description: "Verfolge Zellatmung und Fotosynthese in der Zelle.",
        title: "Enzyme und Stoffwechsel",
      },
      en: {
        description: "Trace cellular respiration and photosynthesis.",
        title: "Enzymes and Metabolism",
      },
      id: {
        description: "Telusuri respirasi sel dan fotosintesis.",
        title: "Enzim dan Metabolisme",
      },
      ms: {
        description: "Jejaki respirasi sel dan fotosintesis.",
        title: "Enzim dan Metabolisme",
      },
    },
    order: 10,
    translations: {
      de: {
        routeSlug: "enzyme-und-stoffwechsel",
        title: "Enzyme und Stoffwechsel",
      },
      en: {
        routeSlug: "enzymes-and-metabolism",
        title: "Enzymes and Metabolism",
      },
      id: {
        routeSlug: "enzim-dan-metabolisme",
        title: "Enzim dan Metabolisme",
      },
      ms: {
        routeSlug: "enzim-dan-metabolisme",
        title: "Enzim dan Metabolisme",
      },
    },
  }),
  unitNode({
    children: [
      materialNode({
        key: "class-12-biology-genetics-inheritance-mendelian",
        level: "lesson",
        materialKeys: ["lesson.biology.inheritance"],
        order: 10,
        outcomes: [
          {
            code: "Biologi, Fase F, elemen Pemahaman Biologi",
            ...merdekaLearningOutcomes,
          },
          { code: "Bab 2 Genetik dan Pewarisan Sifat", ...biologyBookXII },
        ],
      }),
      materialNode({
        key: "class-12-biology-genetics-inheritance-variation",
        level: "lesson",
        materialKeys: ["lesson.biology.variation"],
        order: 20,
        outcomes: [
          {
            code: "Biologi, Fase F, elemen Pemahaman Biologi",
            ...merdekaLearningOutcomes,
          },
          { code: "Bab 2 Genetik dan Pewarisan Sifat", ...biologyBookXII },
        ],
      }),
    ],
    key: "class-12-biology-genetics-inheritance",
    materialCard: {
      de: {
        description: "Verfolge Vererbungsmuster, Variation und Mutationen.",
        title: "Genetik und Vererbung",
      },
      en: {
        description: "Trace inheritance patterns, variation, and mutation.",
        title: "Genetics and Inheritance",
      },
      id: {
        description: "Telusuri pewarisan sifat, variasi, dan mutasi.",
        title: "Genetik dan Pewarisan Sifat",
      },
      ms: {
        description: "Jejaki pewarisan sifat, variasi dan mutasi.",
        title: "Genetik dan Pewarisan Sifat",
      },
    },
    order: 20,
    translations: {
      de: {
        routeSlug: "genetik-und-vererbung",
        title: "Genetik und Vererbung",
      },
      en: {
        routeSlug: "genetics-and-inheritance",
        title: "Genetics and Inheritance",
      },
      id: {
        routeSlug: "genetik-dan-pewarisan-sifat",
        title: "Genetik dan Pewarisan Sifat",
      },
      ms: {
        routeSlug: "genetik-dan-pewarisan-sifat",
        title: "Genetik dan Pewarisan Sifat",
      },
    },
  }),
  unitNode({
    children: [
      materialNode({
        key: "class-12-biology-biotechnology-genetic-technology",
        level: "lesson",
        materialKeys: ["lesson.biology.genetic-technology"],
        order: 10,
        outcomes: [
          {
            code: "Biologi, Fase F, elemen Pemahaman Biologi",
            ...merdekaLearningOutcomes,
          },
          { code: "Bab 4 Inovasi Bioteknologi", ...biologyBookXII },
        ],
      }),
    ],
    key: "class-12-biology-biotechnology",
    materialCard: {
      de: {
        description: "Nutze rekombinante DNA, PCR und Gelelektrophorese.",
        title: "Biotechnologische Innovationen",
      },
      en: {
        description: "Explore recombinant DNA, PCR, and gel bands.",
        title: "Biotechnology Innovations",
      },
      id: {
        description: "Pelajari DNA rekombinan, PCR, dan elektroforesis.",
        title: "Inovasi Bioteknologi",
      },
      ms: {
        description: "Kaji DNA rekombinan, PCR dan elektroforesis gel.",
        title: "Inovasi Bioteknologi",
      },
    },
    order: 40,
    translations: {
      de: {
        routeSlug: "biotechnologische-innovationen",
        title: "Biotechnologische Innovationen",
      },
      en: {
        routeSlug: "biotechnology-innovations",
        title: "Biotechnology Innovations",
      },
      id: {
        routeSlug: "inovasi-bioteknologi",
        title: "Inovasi Bioteknologi",
      },
      ms: {
        routeSlug: "inovasi-bioteknologi",
        title: "Inovasi Bioteknologi",
      },
    },
  }),
];
