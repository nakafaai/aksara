import { biologySyllabus } from "#corpus/curriculum/cambridge-international/documents";
import { materialNode, unitNode } from "#corpus/curriculum/schema";

/** Cambridge IGCSE Biology 0610, topic 6 Plant nutrition. */
export const igcsePlantNutritionUnit = unitNode({
  children: [
    materialNode({
      key: "biology-0610-plant-nutrition-photosynthesis",
      level: "lesson",
      materialKeys: ["lesson.biology.leaf-structure"],
      order: 10,
      outcomes: [
        { code: "6.1 Photosynthesis", ...biologySyllabus },
        { code: "6.2 Leaf structure", ...biologySyllabus },
      ],
    }),
    materialNode({
      key: "biology-0610-plant-nutrition-minerals",
      level: "lesson",
      materialKeys: ["lesson.biology.plant-nutrition"],
      order: 20,
      outcomes: [{ code: "6.1 Photosynthesis", ...biologySyllabus }],
    }),
  ],
  key: "biology-0610-plant-nutrition",
  materialCard: {
    de: {
      description: "Verbinde Blattbau, Fotosynthese und Mineralstoffe.",
      title: "Pflanzenernährung",
    },
    en: {
      description: "Connect leaf anatomy, photosynthesis, and minerals.",
      title: "Plant nutrition",
    },
    id: {
      description: "Hubungkan struktur daun, fotosintesis, dan mineral.",
      title: "Nutrisi tumbuhan",
    },
    ms: {
      description: "Kaitkan struktur daun, fotosintesis dan mineral.",
      title: "Pemakanan tumbuhan",
    },
  },
  order: 60,
  translations: {
    de: { routeSlug: "pflanzenernaehrung", title: "Pflanzenernährung" },
    en: { routeSlug: "plant-nutrition", title: "Plant nutrition" },
    id: { routeSlug: "nutrisi-tumbuhan", title: "Nutrisi tumbuhan" },
    ms: { routeSlug: "pemakanan-tumbuhan", title: "Pemakanan tumbuhan" },
  },
});

/** Cambridge IGCSE Biology 0610, topic 8 Transport in plants. */
export const igcsePlantTransportUnit = unitNode({
  children: [
    materialNode({
      key: "biology-0610-plant-transport-vascular",
      level: "lesson",
      materialKeys: ["lesson.biology.plant-transport"],
      order: 10,
      outcomes: [
        { code: "8.1 Xylem and phloem", ...biologySyllabus },
        { code: "8.2 Water uptake", ...biologySyllabus },
        { code: "8.3 Transpiration", ...biologySyllabus },
        { code: "8.4 Translocation", ...biologySyllabus },
      ],
    }),
  ],
  key: "biology-0610-plant-transport",
  materialCard: {
    de: {
      description: "Verfolge Wasser im Xylem und Zucker im Phloem.",
      title: "Stofftransport in Pflanzen",
    },
    en: {
      description: "Follow water in xylem and sucrose in phloem.",
      title: "Transport in plants",
    },
    id: {
      description: "Ikuti air di xilem dan sukrosa di floem.",
      title: "Transportasi pada tumbuhan",
    },
    ms: {
      description: "Ikuti air dalam xilem dan sukrosa dalam floem.",
      title: "Pengangkutan dalam tumbuhan",
    },
  },
  order: 80,
  translations: {
    de: {
      routeSlug: "stofftransport-in-pflanzen",
      title: "Stofftransport in Pflanzen",
    },
    en: { routeSlug: "transport-in-plants", title: "Transport in plants" },
    id: {
      routeSlug: "transportasi-pada-tumbuhan",
      title: "Transportasi pada tumbuhan",
    },
    ms: {
      routeSlug: "pengangkutan-dalam-tumbuhan",
      title: "Pengangkutan dalam tumbuhan",
    },
  },
});

/** Cambridge IGCSE Biology 0610, topic 12 Respiration. */
export const igcseRespirationUnit = unitNode({
  children: [
    materialNode({
      key: "biology-0610-respiration-cellular",
      level: "lesson",
      materialKeys: ["lesson.biology.cellular-respiration"],
      order: 10,
      outcomes: [
        { code: "12.1 Respiration", ...biologySyllabus },
        { code: "12.2 Aerobic respiration", ...biologySyllabus },
        { code: "12.3 Anaerobic respiration", ...biologySyllabus },
      ],
    }),
  ],
  key: "biology-0610-respiration",
  materialCard: {
    de: {
      description: "Vergleiche aerobe und anaerobe Energiegewinnung.",
      title: "Zellatmung",
    },
    en: {
      description: "Compare aerobic and anaerobic energy release.",
      title: "Respiration",
    },
    id: {
      description: "Bandingkan respirasi aerob dan anaerob.",
      title: "Respirasi",
    },
    ms: {
      description: "Bandingkan respirasi aerob dan anaerob.",
      title: "Respirasi",
    },
  },
  order: 120,
  translations: {
    de: { routeSlug: "zellatmung", title: "Zellatmung" },
    en: { routeSlug: "respiration", title: "Respiration" },
    id: { routeSlug: "respirasi", title: "Respirasi" },
    ms: { routeSlug: "respirasi", title: "Respirasi" },
  },
});
