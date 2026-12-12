import { biologySyllabus } from "#corpus/curriculum/cambridge-international/documents";
import { materialNode, unitNode } from "#corpus/curriculum/schema";

/** Cambridge IGCSE Biology 0610, topic 19 Organisms and their environment. */
export const igcseEnvironmentUnit = unitNode({
  children: [
    materialNode({
      key: "biology-0610-environment-ecosystem",
      level: "lesson",
      materialKeys: ["lesson.biology.ecosystem"],
      order: 10,
      outcomes: [
        { code: "19.1 Energy flow", ...biologySyllabus },
        { code: "19.2 Food chains and food webs", ...biologySyllabus },
        { code: "19.3 Nutrient cycles", ...biologySyllabus },
        { code: "19.4 Populations", ...biologySyllabus },
      ],
    }),
  ],
  key: "biology-0610-environment",
  materialCard: {
    de: {
      description: "Verfolge Energiefluss, Kreisläufe und Populationen.",
      title: "Lebewesen und ihre Umwelt",
    },
    en: {
      description: "Follow energy flow, nutrient cycles, and growth.",
      title: "Organisms and their environment",
    },
    id: {
      description: "Ikuti aliran energi, daur nutrien, dan populasi.",
      title: "Organisme dan lingkungannya",
    },
    ms: {
      description: "Ikuti aliran tenaga, kitar nutrien dan populasi.",
      title: "Organisma dan persekitarannya",
    },
  },
  order: 190,
  translations: {
    de: {
      routeSlug: "lebewesen-und-ihre-umwelt",
      title: "Lebewesen und ihre Umwelt",
    },
    en: {
      routeSlug: "organisms-and-their-environment",
      title: "Organisms and their environment",
    },
    id: {
      routeSlug: "organisme-dan-lingkungannya",
      title: "Organisme dan lingkungannya",
    },
    ms: {
      routeSlug: "organisma-dan-persekitarannya",
      title: "Organisma dan persekitarannya",
    },
  },
});

/** Cambridge IGCSE Biology 0610, topic 20 Human influences on ecosystems. */
export const igcseHumanInfluenceUnit = unitNode({
  children: [
    materialNode({
      key: "biology-0610-human-influences-climate",
      level: "lesson",
      materialKeys: ["lesson.biology.climate-change"],
      order: 10,
      outcomes: [
        { code: "20.2 Habitat destruction", ...biologySyllabus },
        { code: "20.3 Pollution", ...biologySyllabus },
        { code: "20.4 Conservation", ...biologySyllabus },
        { code: "19.3 Nutrient cycles", ...biologySyllabus },
      ],
    }),
    materialNode({
      key: "biology-0610-human-influences-sustainability",
      level: "lesson",
      materialKeys: ["lesson.biology.environmental-sustainability"],
      order: 20,
      outcomes: [
        { code: "20.2 Habitat destruction", ...biologySyllabus },
        { code: "20.3 Pollution", ...biologySyllabus },
        { code: "20.4 Conservation", ...biologySyllabus },
      ],
    }),
  ],
  key: "biology-0610-human-influences",
  materialCard: {
    de: {
      description: "Bewerte Treibhausgase, Landnutzung und Naturschutz.",
      title: "Einfluss des Menschen auf Ökosysteme",
    },
    en: {
      description: "Weigh greenhouse gases, land use, and conservation.",
      title: "Human influences on ecosystems",
    },
    id: {
      description: "Timbang gas rumah kaca, lahan, dan konservasi.",
      title: "Pengaruh manusia terhadap ekosistem",
    },
    ms: {
      description: "Nilai gas rumah hijau, guna tanah dan pemuliharaan.",
      title: "Pengaruh manusia terhadap ekosistem",
    },
  },
  order: 200,
  translations: {
    de: {
      routeSlug: "einfluss-des-menschen-auf-oekosysteme",
      title: "Einfluss des Menschen auf Ökosysteme",
    },
    en: {
      routeSlug: "human-influences-on-ecosystems",
      title: "Human influences on ecosystems",
    },
    id: {
      routeSlug: "pengaruh-manusia-terhadap-ekosistem",
      title: "Pengaruh manusia terhadap ekosistem",
    },
    ms: {
      routeSlug: "pengaruh-manusia-terhadap-ekosistem",
      title: "Pengaruh manusia terhadap ekosistem",
    },
  },
});

/** Cambridge IGCSE Biology 0610, topic 21 Biotechnology and genetic modification. */
export const igcseBiotechnologyUnit = unitNode({
  children: [
    materialNode({
      key: "biology-0610-biotechnology-genetic-technology",
      level: "lesson",
      materialKeys: ["lesson.biology.genetic-technology"],
      order: 10,
      outcomes: [
        {
          code: "21.1 Biotechnology and genetic modification",
          ...biologySyllabus,
        },
        { code: "21.2 Biotechnology", ...biologySyllabus },
        { code: "21.3 Genetic modification", ...biologySyllabus },
      ],
    }),
  ],
  key: "biology-0610-biotechnology",
  materialCard: {
    de: {
      description: "Nutze rekombinante DNA, Bakterien, PCR und Gele.",
      title: "Biotechnologie und Gentechnik",
    },
    en: {
      description: "Use recombinant DNA, bacteria, PCR, and gel bands.",
      title: "Biotechnology and genetic modification",
    },
    id: {
      description: "Pakai DNA rekombinan, bakteri, PCR, dan gel.",
      title: "Bioteknologi dan rekayasa genetika",
    },
    ms: {
      description: "Guna DNA rekombinan, bakteria, PCR dan gel.",
      title: "Bioteknologi dan pengubahsuaian genetik",
    },
  },
  order: 210,
  translations: {
    de: {
      routeSlug: "biotechnologie-und-gentechnik",
      title: "Biotechnologie und Gentechnik",
    },
    en: {
      routeSlug: "biotechnology-and-genetic-modification",
      title: "Biotechnology and genetic modification",
    },
    id: {
      routeSlug: "bioteknologi-dan-rekayasa-genetika",
      title: "Bioteknologi dan rekayasa genetika",
    },
    ms: {
      routeSlug: "bioteknologi-dan-pengubahsuaian-genetik",
      title: "Bioteknologi dan pengubahsuaian genetik",
    },
  },
});
