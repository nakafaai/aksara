import {
  biologyBookXI,
  merdekaLearningOutcomes,
} from "#corpus/curriculum/merdeka/documents";
import { materialNode, unitNode } from "#corpus/curriculum/schema";

/** Chapter 5 unit for Kurikulum Merdeka Kelas 11 Biologi: Body Defence against Disease. */
export const merdekaClass11BodyDefenceUnit = unitNode({
  children: [
    materialNode({
      key: "class-11-biology-body-defence-material",
      level: "lesson",
      materialKeys: ["lesson.biology.immunity"],
      order: 10,
      outcomes: [
        {
          code: "Biologi, Fase F, elemen Pemahaman Biologi",
          ...merdekaLearningOutcomes,
        },
        {
          code: "Bab 5 Sistem Pertahanan Tubuh terhadap Penyakit",
          ...biologyBookXI,
        },
      ],
    }),
  ],
  key: "class-11-biology-body-defence",
  materialCard: {
    de: {
      description: "Sieh, wie der Körper Erreger erkennt und abwehrt.",
      title: "Abwehrsystem des Körpers",
    },
    en: {
      description: "See how the body recognises and fights pathogens.",
      title: "Body Defence against Disease",
    },
    id: {
      description: "Lihat cara tubuh mengenali dan melawan patogen.",
      title: "Sistem Pertahanan Tubuh terhadap Penyakit",
    },
    ms: {
      description: "Lihat cara badan mengecam dan melawan patogen.",
      title: "Sistem Pertahanan Badan terhadap Penyakit",
    },
  },
  order: 50,
  translations: {
    de: {
      routeSlug: "abwehrsystem-des-koerpers",
      title: "Abwehrsystem des Körpers",
    },
    en: {
      routeSlug: "body-defence-against-disease",
      title: "Body Defence against Disease",
    },
    id: {
      routeSlug: "sistem-pertahanan-tubuh-terhadap-penyakit",
      title: "Sistem Pertahanan Tubuh terhadap Penyakit",
    },
    ms: {
      routeSlug: "sistem-pertahanan-badan-terhadap-penyakit",
      title: "Sistem Pertahanan Badan terhadap Penyakit",
    },
  },
});

/** Chapter 6 unit for Kurikulum Merdeka Kelas 11 Biologi: Human Mobility. */
export const merdekaClass11HumanMovementUnit = unitNode({
  children: [
    materialNode({
      key: "class-11-biology-human-movement-coordination",
      level: "lesson",
      materialKeys: ["lesson.biology.coordination"],
      order: 10,
      outcomes: [
        {
          code: "Biologi, Fase F, elemen Pemahaman Biologi",
          ...merdekaLearningOutcomes,
        },
        {
          code: "Bab 6 Mobilitas pada Manusia, A Sistem Saraf",
          ...biologyBookXI,
        },
      ],
    }),
    materialNode({
      key: "class-11-biology-human-movement-skeleton",
      level: "lesson",
      materialKeys: ["lesson.biology.support-movement"],
      order: 20,
      outcomes: [
        {
          code: "Biologi, Fase F, elemen Pemahaman Biologi",
          ...merdekaLearningOutcomes,
        },
        {
          code: "Bab 6 Mobilitas pada Manusia, B Sistem Gerak",
          ...biologyBookXI,
        },
      ],
    }),
  ],
  key: "class-11-biology-human-movement",
  materialCard: {
    de: {
      description: "Verbinde Nerven, Skelett und Muskeln bei Bewegung.",
      title: "Bewegung beim Menschen",
    },
    en: {
      description: "Connect nerves, skeleton, and muscles in motion.",
      title: "Human Mobility",
    },
    id: {
      description: "Hubungkan saraf, rangka, dan otot saat bergerak.",
      title: "Mobilitas pada Manusia",
    },
    ms: {
      description: "Kaitkan saraf, rangka dan otot semasa bergerak.",
      title: "Pergerakan pada Manusia",
    },
  },
  order: 60,
  translations: {
    de: {
      routeSlug: "bewegung-beim-menschen",
      title: "Bewegung beim Menschen",
    },
    en: {
      routeSlug: "human-mobility",
      title: "Human Mobility",
    },
    id: {
      routeSlug: "mobilitas-pada-manusia",
      title: "Mobilitas pada Manusia",
    },
    ms: {
      routeSlug: "pergerakan-pada-manusia",
      title: "Pergerakan pada Manusia",
    },
  },
});

/** Chapter 7 unit for Kurikulum Merdeka Kelas 11 Biologi: Hormones in Human Reproduction. */
export const merdekaClass11ReproductiveHormonesUnit = unitNode({
  children: [
    materialNode({
      key: "class-11-biology-reproductive-hormones-reproduction",
      level: "lesson",
      materialKeys: ["lesson.biology.reproduction"],
      order: 10,
      outcomes: [
        {
          code: "Biologi, Fase F, elemen Pemahaman Biologi",
          ...merdekaLearningOutcomes,
        },
        {
          code: "Bab 7 Hormon dalam Reproduksi Manusia",
          ...biologyBookXI,
        },
      ],
    }),
  ],
  key: "class-11-biology-reproductive-hormones",
  materialCard: {
    de: {
      description: "Sieh, wie Hormone Zyklus und Befruchtung steuern.",
      title: "Hormone in der menschlichen Fortpflanzung",
    },
    en: {
      description: "See how hormones regulate cycles and development.",
      title: "Hormones in Human Reproduction",
    },
    id: {
      description: "Lihat peran hormon dalam siklus dan reproduksi.",
      title: "Hormon dalam Reproduksi Manusia",
    },
    ms: {
      description: "Lihat peranan hormon dalam kitaran pembiakan.",
      title: "Hormon dalam Pembiakan Manusia",
    },
  },
  order: 70,
  translations: {
    de: {
      routeSlug: "hormone-in-der-menschlichen-fortpflanzung",
      title: "Hormone in der menschlichen Fortpflanzung",
    },
    en: {
      routeSlug: "hormones-in-human-reproduction",
      title: "Hormones in Human Reproduction",
    },
    id: {
      routeSlug: "hormon-dalam-reproduksi-manusia",
      title: "Hormon dalam Reproduksi Manusia",
    },
    ms: {
      routeSlug: "hormon-dalam-pembiakan-manusia",
      title: "Hormon dalam Pembiakan Manusia",
    },
  },
});
