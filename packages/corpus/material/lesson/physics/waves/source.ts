import type { LessonModule } from "#corpus/material/schema";

const lesson: LessonModule = {
  assetRoot: "material/lesson/physics/waves",
  domain: "physics",
  key: "lesson.physics.waves",
  kind: "lesson",
  routeSlugs: {
    en: "waves",
    id: "gelombang",
    de: "wellen",
    ms: "gelombang",
  },
  sections: [
    "wave-basics",
    "damping-resonance",
    "sound-waves",
    "reflection-refraction",
    "interference",
    "electromagnetic-spectrum",
  ],
  slug: "waves",
  translations: {
    en: {
      description: "Describe waves, sound, interference and the spectrum.",
      title: "Waves",
    },
    id: {
      description: "Jelaskan gelombang, bunyi, interferensi, dan spektrum.",
      title: "Gelombang",
    },
    de: {
      description: "Beschreibe Wellen, Schall, Interferenz und Spektrum.",
      title: "Wellen",
    },
    ms: {
      description: "Huraikan gelombang, bunyi, interferens dan spektrum.",
      title: "Gelombang",
    },
  },
};

export default lesson;
