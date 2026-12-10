import { materialNode, unitNode } from "#corpus/curriculum/schema";
import { biologySyllabus } from "#corpus/curriculum/singapore-moe/documents";

/** Singapore SEC G3 Biology (K325), section IV Continuity of Life. */
export const singaporeContinuityUnit = unitNode({
  children: [
    materialNode({
      key: "singapore-secondary-biology-continuity-molecular-genetics",
      level: "lesson",
      materialKeys: ["lesson.biology.genetic-technology"],
      order: 10,
      outcomes: [{ code: "12 Molecular Genetics", ...biologySyllabus }],
    }),
    materialNode({
      key: "singapore-secondary-biology-continuity-plant-reproduction",
      level: "lesson",
      materialKeys: ["lesson.biology.plant-reproduction"],
      order: 20,
      outcomes: [{ code: "13 Reproduction", ...biologySyllabus }],
    }),
    materialNode({
      key: "singapore-secondary-biology-continuity-human-reproduction",
      level: "lesson",
      materialKeys: ["lesson.biology.reproduction"],
      order: 30,
      outcomes: [{ code: "13 Reproduction", ...biologySyllabus }],
    }),
    materialNode({
      key: "singapore-secondary-biology-continuity-inheritance",
      level: "lesson",
      materialKeys: ["lesson.biology.inheritance"],
      order: 40,
      outcomes: [{ code: "14 Inheritance", ...biologySyllabus }],
    }),
    materialNode({
      key: "singapore-secondary-biology-continuity-variation",
      level: "lesson",
      materialKeys: ["lesson.biology.variation"],
      order: 50,
      outcomes: [{ code: "14 Inheritance", ...biologySyllabus }],
    }),
  ],
  key: "secondary-biology-continuity",
  materialCard: {
    de: {
      description: "Verfolge Gene, Fortpflanzung und Vererbungsmuster.",
      title: "Kontinuität des Lebens",
    },
    en: {
      description: "Trace genes, reproduction, and inheritance patterns.",
      title: "Continuity of life",
    },
    id: {
      description: "Telusuri gen, reproduksi, dan pola pewarisan sifat.",
      title: "Keberlanjutan kehidupan",
    },
    ms: {
      description: "Jejaki gen, pembiakan dan pola pewarisan sifat.",
      title: "Kesinambungan hidupan",
    },
  },
  order: 40,
  translations: {
    de: {
      routeSlug: "kontinuitaet-des-lebens",
      title: "Kontinuität des Lebens",
    },
    en: { routeSlug: "continuity-of-life", title: "Continuity of life" },
    id: {
      routeSlug: "keberlanjutan-kehidupan",
      title: "Keberlanjutan kehidupan",
    },
    ms: {
      routeSlug: "kesinambungan-hidupan",
      title: "Kesinambungan hidupan",
    },
  },
});
