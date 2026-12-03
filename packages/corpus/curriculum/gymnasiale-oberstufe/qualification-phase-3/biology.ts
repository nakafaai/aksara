import {
  biologyCoreCurriculum,
  biologyEducationStandards,
} from "#corpus/curriculum/gymnasiale-oberstufe/documents";
import { materialNode, unitNode } from "#corpus/curriculum/schema";

/** Q3 Biologie: Strukturen und Zusammenhänge in Ökosystemen. */
const qualificationPhase3BiologyUnit1 = unitNode({
  children: [
    materialNode({
      key: "qualification-phase-3-biology-ecosystems-ecosystem",
      level: "lesson",
      materialKeys: ["lesson.biology.ecosystem"],
      order: 10,
      outcomes: [
        {
          code: "Biologie Q3.1 Strukturen und Zusammenhänge in Ökosystemen",
          ...biologyCoreCurriculum,
        },
        {
          code: "Inhaltsbereich 2.6.3 Lebewesen in ihrer Umwelt",
          ...biologyEducationStandards,
        },
      ],
    }),
  ],
  key: "qualification-phase-3-biology-ecosystems",
  materialCard: {
    de: {
      description: "Verfolge Energiefluss, Stoffkreisläufe und Populationen.",
      title: "Strukturen und Zusammenhänge in Ökosystemen",
    },
    en: {
      description: "Follow energy flow, nutrient cycles, and populations.",
      title: "Structures and relationships in ecosystems",
    },
    id: {
      description: "Ikuti aliran energi, daur materi, dan populasi.",
      title: "Struktur dan keterkaitan dalam ekosistem",
    },
    ms: {
      description: "Ikuti aliran tenaga, kitar bahan dan populasi.",
      title: "Struktur dan perkaitan dalam ekosistem",
    },
  },
  order: 10,
  translations: {
    de: {
      routeSlug: "strukturen-und-zusammenhaenge-in-oekosystemen",
      title: "Strukturen und Zusammenhänge in Ökosystemen",
    },
    en: {
      routeSlug: "structures-and-relationships-in-ecosystems",
      title: "Structures and relationships in ecosystems",
    },
    id: {
      routeSlug: "struktur-dan-keterkaitan-ekosistem",
      title: "Struktur dan keterkaitan dalam ekosistem",
    },
    ms: {
      routeSlug: "struktur-dan-perkaitan-ekosistem",
      title: "Struktur dan perkaitan dalam ekosistem",
    },
  },
});

/** Q3 Biologie: Grundlegende Stoffwechselprozesse: Fotosynthese und Grundlagen der Zellatmung. */
const qualificationPhase3BiologyUnit2 = unitNode({
  children: [
    materialNode({
      key: "qualification-phase-3-biology-metabolism-photosynthesis",
      level: "lesson",
      materialKeys: ["lesson.biology.leaf-structure"],
      order: 10,
      outcomes: [
        {
          code: "Biologie Q3.2 Grundlegende Stoffwechselprozesse: Fotosynthese und Grundlagen der Zellatmung",
          ...biologyCoreCurriculum,
        },
        {
          code: "Inhaltsbereich 2.6.1 Leben und Energie",
          ...biologyEducationStandards,
        },
      ],
    }),
    materialNode({
      key: "qualification-phase-3-biology-metabolism-respiration",
      level: "lesson",
      materialKeys: ["lesson.biology.cellular-respiration"],
      order: 20,
      outcomes: [
        {
          code: "Biologie Q3.2 Grundlegende Stoffwechselprozesse: Fotosynthese und Grundlagen der Zellatmung",
          ...biologyCoreCurriculum,
        },
        {
          code: "Inhaltsbereich 2.6.1 Leben und Energie",
          ...biologyEducationStandards,
        },
      ],
    }),
  ],
  key: "qualification-phase-3-biology-metabolism",
  materialCard: {
    de: {
      description: "Vergleiche Fotosynthese und Zellatmung als Energiefluss.",
      title: "Fotosynthese und Grundlagen der Zellatmung",
    },
    en: {
      description: "Compare photosynthesis and cellular respiration.",
      title: "Photosynthesis and cellular respiration",
    },
    id: {
      description: "Bandingkan fotosintesis dan respirasi sel.",
      title: "Fotosintesis dan dasar respirasi sel",
    },
    ms: {
      description: "Bandingkan fotosintesis dan respirasi sel.",
      title: "Fotosintesis dan asas respirasi sel",
    },
  },
  order: 20,
  translations: {
    de: {
      routeSlug: "grundlegende-stoffwechselprozesse",
      title:
        "Grundlegende Stoffwechselprozesse: Fotosynthese und Grundlagen der Zellatmung",
    },
    en: {
      routeSlug: "fundamental-metabolic-processes",
      title:
        "Fundamental metabolic processes: photosynthesis and cellular respiration",
    },
    id: {
      routeSlug: "proses-metabolisme-dasar",
      title: "Proses metabolisme dasar: fotosintesis dan respirasi sel",
    },
    ms: {
      routeSlug: "proses-metabolisme-asas",
      title: "Proses metabolisme asas: fotosintesis dan respirasi sel",
    },
  },
});

/** Q3 Biologie: Adaptationen von Pflanzen und Tieren an ihre Umwelt. */
const qualificationPhase3BiologyUnit3 = unitNode({
  children: [
    materialNode({
      key: "qualification-phase-3-biology-adaptations-plants",
      level: "lesson",
      materialKeys: ["lesson.biology.plant-adaptation"],
      order: 10,
      outcomes: [
        {
          code: "Biologie Q3.3 Adaptationen von Pflanzen und Tieren an ihre Umwelt",
          ...biologyCoreCurriculum,
        },
        {
          code: "Inhaltsbereich 2.6.3 Lebewesen in ihrer Umwelt",
          ...biologyEducationStandards,
        },
      ],
    }),
  ],
  key: "qualification-phase-3-biology-adaptations",
  materialCard: {
    de: {
      description: "Sieh, wie Pflanzen sich an Lebensräume anpassen.",
      title: "Adaptationen von Pflanzen und Tieren",
    },
    en: {
      description: "See how plants adapt to harsh habitats.",
      title: "Adaptations of plants and animals",
    },
    id: {
      description: "Lihat cara tumbuhan beradaptasi di habitatnya.",
      title: "Adaptasi tumbuhan dan hewan pada lingkungannya",
    },
    ms: {
      description: "Lihat cara tumbuhan menyesuaikan diri di habitat.",
      title: "Penyesuaian tumbuhan dan haiwan pada persekitaran",
    },
  },
  order: 30,
  translations: {
    de: {
      routeSlug: "adaptationen-an-die-umwelt",
      title: "Adaptationen von Pflanzen und Tieren an ihre Umwelt",
    },
    en: {
      routeSlug: "adaptations-to-the-environment",
      title: "Adaptations of plants and animals to their environment",
    },
    id: {
      routeSlug: "adaptasi-terhadap-lingkungan",
      title: "Adaptasi tumbuhan dan hewan terhadap lingkungannya",
    },
    ms: {
      routeSlug: "penyesuaian-terhadap-persekitaran",
      title: "Penyesuaian tumbuhan dan haiwan terhadap persekitarannya",
    },
  },
});

/** Q3 Biologie: the Themenfelder of the Hessen Kerncurriculum Biologie that a lesson teaches, in its order */
export const qualificationPhase3BiologyUnitNodes = [
  qualificationPhase3BiologyUnit1,
  qualificationPhase3BiologyUnit2,
  qualificationPhase3BiologyUnit3,
];
