import {
  biologyCoreCurriculum,
  biologyEducationStandards,
} from "#corpus/curriculum/gymnasiale-oberstufe/documents";
import { materialNode, unitNode } from "#corpus/curriculum/schema";

/** Q1 Biologie: Gene und Gentechnik. */
const qualificationPhase1BiologyUnit1 = unitNode({
  children: [
    materialNode({
      key: "qualification-phase-1-biology-genetics-engineering-technology",
      level: "lesson",
      materialKeys: ["lesson.biology.genetic-technology"],
      order: 10,
      outcomes: [
        { code: "Biologie Q1.2 Gene und Gentechnik", ...biologyCoreCurriculum },
        {
          code: "Inhaltsbereich 2.6.4 Vielfalt des Lebens (Fachliche Verfahren)",
          ...biologyEducationStandards,
        },
      ],
    }),
  ],
  key: "qualification-phase-1-biology-genetics-engineering",
  materialCard: {
    de: {
      description: "Verstehe rekombinante DNA, PCR und Gelelektrophorese.",
      title: "Gene und Gentechnik",
    },
    en: {
      description: "Understand recombinant DNA, PCR, and gel bands.",
      title: "Genes and genetic engineering",
    },
    id: {
      description: "Pahami DNA rekombinan, PCR, dan elektroforesis gel.",
      title: "Gen dan rekayasa genetika",
    },
    ms: {
      description: "Fahami DNA rekombinan, PCR dan elektroforesis gel.",
      title: "Gen dan kejuruteraan genetik",
    },
  },
  order: 10,
  translations: {
    de: { routeSlug: "gene-und-gentechnik", title: "Gene und Gentechnik" },
    en: {
      routeSlug: "genes-and-genetic-engineering",
      title: "Genes and genetic engineering",
    },
    id: {
      routeSlug: "gen-dan-rekayasa-genetika",
      title: "Gen dan rekayasa genetika",
    },
    ms: {
      routeSlug: "gen-dan-kejuruteraan-genetik",
      title: "Gen dan kejuruteraan genetik",
    },
  },
});

/** Q1 Biologie: Humangenetik. */
const qualificationPhase1BiologyUnit2 = unitNode({
  children: [
    materialNode({
      key: "qualification-phase-1-biology-human-genetics-inheritance",
      level: "lesson",
      materialKeys: ["lesson.biology.inheritance"],
      order: 10,
      outcomes: [
        { code: "Biologie Q1.3 Humangenetik", ...biologyCoreCurriculum },
        {
          code: "Inhaltsbereich 2.6.4 Vielfalt des Lebens (Genetik menschlicher Erkrankungen)",
          ...biologyEducationStandards,
        },
      ],
    }),
    materialNode({
      key: "qualification-phase-1-biology-human-genetics-variation",
      level: "lesson",
      materialKeys: ["lesson.biology.variation"],
      order: 20,
      outcomes: [
        { code: "Biologie Q1.3 Humangenetik", ...biologyCoreCurriculum },
        {
          code: "Inhaltsbereich 2.6.4 Vielfalt des Lebens (Genmutationen)",
          ...biologyEducationStandards,
        },
      ],
    }),
  ],
  key: "qualification-phase-1-biology-human-genetics",
  materialCard: {
    de: {
      description: "Analysiere Stammbäume, Erbgänge und Mutationen.",
      title: "Humangenetik",
    },
    en: {
      description: "Analyse pedigrees, inheritance modes, and mutations.",
      title: "Human genetics",
    },
    id: {
      description: "Analisis silsilah, pola pewarisan, dan mutasi.",
      title: "Genetika manusia",
    },
    ms: {
      description: "Analisis pedigri, pola pewarisan dan mutasi.",
      title: "Genetik manusia",
    },
  },
  order: 20,
  translations: {
    de: { routeSlug: "humangenetik", title: "Humangenetik" },
    en: { routeSlug: "human-genetics", title: "Human genetics" },
    id: { routeSlug: "genetika-manusia", title: "Genetika manusia" },
    ms: { routeSlug: "genetik-manusia", title: "Genetik manusia" },
  },
});

/** Q1 Biologie: the Themenfelder of the Hessen Kerncurriculum Biologie that a lesson teaches, in its order */
export const qualificationPhase1BiologyUnitNodes = [
  qualificationPhase1BiologyUnit1,
  qualificationPhase1BiologyUnit2,
];
