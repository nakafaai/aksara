import type { LessonModule } from "#corpus/material/schema";

const lesson: LessonModule = {
  assetRoot: "material/lesson/biology/coordination",
  domain: "biology",
  key: "lesson.biology.coordination",
  kind: "lesson",
  routeSlugs: {
    de: "koordination",
    en: "coordination",
    id: "sistem-koordinasi",
    ms: "koordinasi",
  },
  sections: ["neurones", "reflexes", "hormones"],
  slug: "coordination",
  translations: {
    de: {
      description: "Neuronen, Synapsen, Reflexe und Hormondrüsen.",
      title: "Koordination und Reaktion",
    },
    en: {
      description: "Neurones, synapses, reflexes and endocrine glands.",
      title: "Coordination and Response",
    },
    id: {
      description: "Neuron, sinapsis, refleks, dan kelenjar endokrin.",
      title: "Sistem Koordinasi",
    },
    ms: {
      description: "Neuron, sinaps, refleks dan kelenjar endokrin.",
      title: "Koordinasi dan Gerak Balas",
    },
  },
};

export default lesson;
