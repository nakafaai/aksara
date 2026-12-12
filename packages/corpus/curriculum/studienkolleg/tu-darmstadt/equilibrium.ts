import { materialNode, unitNode } from "#corpus/curriculum/schema";
import { darmstadtChemistry } from "#corpus/curriculum/studienkolleg/documents";

/** Darmstadt T-Kurs Chemie: Das chemische Gleichgewicht. */
export const tuDarmstadtTechnicalChemistryEquilibriumUnit = unitNode({
  children: [
    materialNode({
      key: "tu-darmstadt-t-chemistry-equilibrium-chemical-equilibrium",
      level: "lesson",
      materialKeys: ["lesson.chemistry.chemical-equilibrium"],
      order: 10,
      outcomes: [
        {
          code: "Themenbereich: das chemische Gleichgewicht",
          ...darmstadtChemistry,
        },
      ],
    }),
  ],
  key: "tu-darmstadt-t-chemistry-equilibrium",
  materialCard: {
    de: {
      description: "Rechne mit Kc, Kp, Reaktionsquotient und Le Chatelier.",
      title: "Das chemische Gleichgewicht",
    },
    en: {
      description: "Work with Kc, Kp, reaction quotient, and Le Chatelier.",
      title: "Chemical equilibrium",
    },
    id: {
      description: "Hitung dengan Kc, Kp, kuosien reaksi, dan Le Chatelier.",
      title: "Kesetimbangan kimia",
    },
    ms: {
      description: "Kira dengan Kc, Kp, hasil bahagi dan Le Chatelier.",
      title: "Keseimbangan kimia",
    },
  },
  order: 35,
  translations: {
    de: {
      routeSlug: "das-chemische-gleichgewicht",
      title: "Das chemische Gleichgewicht",
    },
    en: { routeSlug: "chemical-equilibrium", title: "Chemical equilibrium" },
    id: { routeSlug: "kesetimbangan-kimia", title: "Kesetimbangan kimia" },
    ms: { routeSlug: "keseimbangan-kimia", title: "Keseimbangan kimia" },
  },
});
