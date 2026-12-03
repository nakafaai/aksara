import { biologySyllabus } from "#corpus/curriculum/cambridge-international/documents";
import { materialNode, unitNode } from "#corpus/curriculum/schema";

/** Cambridge IGCSE Biology 0610, topic 16 Reproduction. */
export const igcseReproductionUnit = unitNode({
  children: [
    materialNode({
      key: "biology-0610-reproduction-plants",
      level: "lesson",
      materialKeys: ["lesson.biology.plant-reproduction"],
      order: 10,
      outcomes: [
        { code: "16.3 Sexual reproduction in plants", ...biologySyllabus },
      ],
    }),
    materialNode({
      key: "biology-0610-reproduction-humans",
      level: "lesson",
      materialKeys: ["lesson.biology.reproduction"],
      order: 20,
      outcomes: [
        { code: "16.2 Sexual reproduction", ...biologySyllabus },
        { code: "16.4 Sexual reproduction in humans", ...biologySyllabus },
        { code: "16.5 Sex hormones in humans", ...biologySyllabus },
      ],
    }),
  ],
  key: "biology-0610-reproduction",
  materialCard: {
    de: {
      description: "Vergleiche Fortpflanzung bei Pflanzen und Menschen.",
      title: "Fortpflanzung",
    },
    en: {
      description: "Compare reproduction in flowering plants and humans.",
      title: "Reproduction",
    },
    id: {
      description: "Bandingkan reproduksi tumbuhan berbunga dan manusia.",
      title: "Reproduksi",
    },
    ms: {
      description: "Bandingkan pembiakan tumbuhan berbunga dan manusia.",
      title: "Pembiakan",
    },
  },
  order: 160,
  translations: {
    de: { routeSlug: "fortpflanzung", title: "Fortpflanzung" },
    en: { routeSlug: "reproduction", title: "Reproduction" },
    id: { routeSlug: "reproduksi", title: "Reproduksi" },
    ms: { routeSlug: "pembiakan", title: "Pembiakan" },
  },
});

/** Cambridge IGCSE Biology 0610, topic 17 Inheritance. */
export const igcseInheritanceUnit = unitNode({
  children: [
    materialNode({
      key: "biology-0610-inheritance-mendelian",
      level: "lesson",
      materialKeys: ["lesson.biology.inheritance"],
      order: 10,
      outcomes: [
        { code: "17.1 Chromosomes, genes and proteins", ...biologySyllabus },
        { code: "17.4 Monohybrid inheritance", ...biologySyllabus },
      ],
    }),
  ],
  key: "biology-0610-inheritance",
  materialCard: {
    de: {
      description: "Verfolge Allele, Kreuzungen und Stammbäume.",
      title: "Vererbung",
    },
    en: {
      description: "Trace alleles, Punnett squares, and pedigrees.",
      title: "Inheritance",
    },
    id: {
      description: "Telusuri alel, persilangan, dan silsilah keluarga.",
      title: "Pewarisan sifat",
    },
    ms: {
      description: "Jejaki alel, kacukan dan pedigri keluarga.",
      title: "Pewarisan",
    },
  },
  order: 170,
  translations: {
    de: { routeSlug: "vererbung", title: "Vererbung" },
    en: { routeSlug: "inheritance", title: "Inheritance" },
    id: { routeSlug: "pewarisan-sifat", title: "Pewarisan sifat" },
    ms: { routeSlug: "pewarisan", title: "Pewarisan" },
  },
});

/** Cambridge IGCSE Biology 0610, topic 18 Variation and selection. */
export const igcseVariationUnit = unitNode({
  children: [
    materialNode({
      key: "biology-0610-variation-types",
      level: "lesson",
      materialKeys: ["lesson.biology.variation"],
      order: 10,
      outcomes: [{ code: "18.1 Variation", ...biologySyllabus }],
    }),
    materialNode({
      key: "biology-0610-variation-adaptation",
      level: "lesson",
      materialKeys: ["lesson.biology.plant-adaptation"],
      order: 20,
      outcomes: [{ code: "18.2 Adaptive features", ...biologySyllabus }],
    }),
  ],
  key: "biology-0610-variation",
  materialCard: {
    de: {
      description: "Erkläre Variation, Mutationen und Anpassungen.",
      title: "Variation und Selektion",
    },
    en: {
      description: "Explain variation, mutations, and adaptive traits.",
      title: "Variation and selection",
    },
    id: {
      description: "Jelaskan variasi, mutasi, dan ciri adaptasi.",
      title: "Variasi dan seleksi",
    },
    ms: {
      description: "Terangkan variasi, mutasi dan ciri penyesuaian.",
      title: "Variasi dan pemilihan",
    },
  },
  order: 180,
  translations: {
    de: {
      routeSlug: "variation-und-selektion",
      title: "Variation und Selektion",
    },
    en: {
      routeSlug: "variation-and-selection",
      title: "Variation and selection",
    },
    id: { routeSlug: "variasi-dan-seleksi", title: "Variasi dan seleksi" },
    ms: { routeSlug: "variasi-dan-pemilihan", title: "Variasi dan pemilihan" },
  },
});
