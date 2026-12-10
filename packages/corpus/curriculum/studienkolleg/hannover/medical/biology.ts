import { materialNode, unitNode } from "#corpus/curriculum/schema";
import { hannoverBiology } from "#corpus/curriculum/studienkolleg/documents";

/** Hannover M-Kurs Biologie: Cytologie. */
const hannoverMedicalBiologyUnit1 = unitNode({
  children: [
    materialNode({
      key: "hannover-m-biology-cytology-cell-organisation",
      level: "lesson",
      materialKeys: ["lesson.biology.cell-organisation"],
      order: 10,
      outcomes: [
        {
          code: "Cytologie: Aufbau und Funktion der Zelle",
          ...hannoverBiology,
        },
      ],
    }),
    materialNode({
      key: "hannover-m-biology-cytology-membrane-transport",
      level: "lesson",
      materialKeys: ["lesson.biology.membrane-transport"],
      order: 20,
      outcomes: [
        { code: "Cytologie: Diffusion und Osmose", ...hannoverBiology },
      ],
    }),
  ],
  key: "hannover-m-biology-cytology",
  materialCard: {
    de: {
      description: "Die Zelle als kleinste Einheit des Lebens.",
      title: "Cytologie",
    },
    en: {
      description: "The cell as the smallest unit of life.",
      title: "Cytology",
    },
    id: {
      description: "Sel sebagai unit terkecil kehidupan.",
      title: "Sitologi",
    },
    ms: {
      description: "Sel sebagai unit terkecil hidupan.",
      title: "Sitologi",
    },
  },
  order: 10,
  translations: {
    de: { routeSlug: "cytologie", title: "Cytologie" },
    en: { routeSlug: "cytology", title: "Cytology" },
    id: { routeSlug: "sitologi", title: "Sitologi" },
    ms: { routeSlug: "sitologi", title: "Sitologi" },
  },
});

/** Hannover M-Kurs Biologie: Genetik. */
const hannoverMedicalBiologyUnit2 = unitNode({
  children: [
    materialNode({
      key: "hannover-m-biology-genetics-virus-role",
      level: "lesson",
      materialKeys: ["lesson.biology.virus-role"],
      order: 10,
      outcomes: [
        { code: "Genetik: Viren", ...hannoverBiology },
        { code: "Genetik: Biotechnologie", ...hannoverBiology },
      ],
    }),
    materialNode({
      key: "hannover-m-biology-genetics-inheritance",
      level: "lesson",
      materialKeys: ["lesson.biology.inheritance"],
      order: 20,
      outcomes: [
        {
          code: "Genetik: Klassische Genetik und Mendelsche Regeln",
          ...hannoverBiology,
        },
        { code: "Genetik: Erbkrankheiten des Menschen", ...hannoverBiology },
      ],
    }),
    materialNode({
      key: "hannover-m-biology-genetics-genetic-technology",
      level: "lesson",
      materialKeys: ["lesson.biology.genetic-technology"],
      order: 30,
      outcomes: [
        { code: "Genetik: Biotechnologie", ...hannoverBiology },
        { code: "Genetik: Molekulargenetik", ...hannoverBiology },
      ],
    }),
    materialNode({
      key: "hannover-m-biology-genetics-variation",
      level: "lesson",
      materialKeys: ["lesson.biology.variation"],
      order: 40,
      outcomes: [
        {
          code: "Genetik: Klassische Genetik und Mendelsche Regeln",
          ...hannoverBiology,
        },
      ],
    }),
  ],
  key: "hannover-m-biology-genetics",
  materialCard: {
    de: {
      description: "Wie Viren Gene in fremde Zellen schleusen.",
      title: "Genetik",
    },
    en: {
      description: "How viruses smuggle genes into other cells.",
      title: "Genetics",
    },
    id: {
      description: "Cara virus menyelundupkan gen ke sel lain.",
      title: "Genetika",
    },
    ms: {
      description: "Cara virus menyeludup gen ke dalam sel lain.",
      title: "Genetik",
    },
  },
  order: 20,
  translations: {
    de: { routeSlug: "genetik", title: "Genetik" },
    en: { routeSlug: "genetics", title: "Genetics" },
    id: { routeSlug: "genetika", title: "Genetika" },
    ms: { routeSlug: "genetik", title: "Genetik" },
  },
});

/** Hannover M-Kurs Biologie: Physiologie. */
const hannoverMedicalBiologyUnit3 = unitNode({
  children: [
    materialNode({
      key: "hannover-m-biology-physiology-circulatory-system",
      level: "lesson",
      materialKeys: ["lesson.biology.circulatory-system"],
      order: 10,
      outcomes: [
        { code: "Physiologie: Blut und Blutkreislauf", ...hannoverBiology },
      ],
    }),
    materialNode({
      key: "hannover-m-biology-physiology-immunity",
      level: "lesson",
      materialKeys: ["lesson.biology.immunity"],
      order: 20,
      outcomes: [{ code: "Physiologie: Immunsystem", ...hannoverBiology }],
    }),
    materialNode({
      key: "hannover-m-biology-physiology-photosynthesis",
      level: "lesson",
      materialKeys: ["lesson.biology.leaf-structure"],
      order: 30,
      outcomes: [{ code: "Physiologie: Fotosynthese", ...hannoverBiology }],
    }),
    materialNode({
      key: "hannover-m-biology-physiology-respiration",
      level: "lesson",
      materialKeys: ["lesson.biology.cellular-respiration"],
      order: 40,
      outcomes: [
        {
          code: "Physiologie: Glykolyse, Citronensäurezyklus und Atmungskette",
          ...hannoverBiology,
        },
        { code: "Physiologie: Gärungen", ...hannoverBiology },
      ],
    }),
  ],
  key: "hannover-m-biology-physiology",
  materialCard: {
    de: {
      description: "Blut, Kreislauf und die Abwehr des Körpers.",
      title: "Physiologie",
    },
    en: {
      description: "Blood, circulation and the body's defences.",
      title: "Physiology",
    },
    id: {
      description: "Darah, peredaran, dan pertahanan tubuh.",
      title: "Fisiologi",
    },
    ms: {
      description: "Darah, peredaran dan pertahanan badan.",
      title: "Fisiologi",
    },
  },
  order: 30,
  translations: {
    de: { routeSlug: "physiologie", title: "Physiologie" },
    en: { routeSlug: "physiology", title: "Physiology" },
    id: { routeSlug: "fisiologi", title: "Fisiologi" },
    ms: { routeSlug: "fisiologi", title: "Fisiologi" },
  },
});

/** Hannover M-Kurs Biologie: Biochemie. */
const hannoverMedicalBiologyUnit4 = unitNode({
  children: [
    materialNode({
      key: "hannover-m-biology-biochemistry-cell-chemistry",
      level: "lesson",
      materialKeys: ["lesson.biology.cell-chemistry"],
      order: 10,
      outcomes: [
        { code: "Biochemie: Aminosäuren und Proteine", ...hannoverBiology },
        {
          code: "Biochemie: Mono-, Di- und Polysaccharide",
          ...hannoverBiology,
        },
      ],
    }),
  ],
  key: "hannover-m-biology-biochemistry",
  materialCard: {
    de: {
      description: "Bausteine der Zelle: Wasser, Zucker, Proteine, Lipide.",
      title: "Biochemie",
    },
    en: {
      description: "Cell building blocks: water, sugars, proteins, lipids.",
      title: "Biochemistry",
    },
    id: {
      description: "Penyusun sel: air, karbohidrat, protein, dan lipid.",
      title: "Biokimia",
    },
    ms: {
      description: "Binaan sel: air, karbohidrat, protein dan lipid.",
      title: "Biokimia",
    },
  },
  order: 40,
  translations: {
    de: { routeSlug: "biochemie", title: "Biochemie" },
    en: { routeSlug: "biochemistry", title: "Biochemistry" },
    id: { routeSlug: "biokimia", title: "Biokimia" },
    ms: { routeSlug: "biokimia", title: "Biokimia" },
  },
});

/** Hannover M-Kurs Biologie: the headings of its Prüfungsinhalte list, each with the lessons that teach its items */
export const hannoverMedicalBiologyUnitNodes = [
  hannoverMedicalBiologyUnit1,
  hannoverMedicalBiologyUnit2,
  hannoverMedicalBiologyUnit3,
  hannoverMedicalBiologyUnit4,
];
