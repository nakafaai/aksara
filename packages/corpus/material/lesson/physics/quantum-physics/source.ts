import type { LessonModule } from "#corpus/material/schema";

const lesson: LessonModule = {
  assetRoot: "material/lesson/physics/quantum-physics",
  domain: "physics",
  key: "lesson.physics.quantum-physics",
  kind: "lesson",
  routeSlugs: {
    en: "quantum-physics",
    id: "fisika-kuantum",
    de: "quantenphysik",
    ms: "fizik-kuantum",
  },
  sections: [
    "blackbody-radiation",
    "photons",
    "photoelectric-emission",
    "compton-x-rays",
    "matter-waves",
  ],
  slug: "quantum-physics",
  translations: {
    en: {
      description: "Work out photons, photoemission and matter waves.",
      title: "Quantum Physics",
    },
    id: {
      description: "Hitung foton, efek fotolistrik, dan gelombang materi.",
      title: "Fisika Kuantum",
    },
    de: {
      description: "Berechne Photonen, Photoeffekt und Materiewellen.",
      title: "Quantenphysik",
    },
    ms: {
      description: "Kira foton, kesan fotoelektrik dan gelombang jirim.",
      title: "Fizik Kuantum",
    },
  },
};

export default lesson;
