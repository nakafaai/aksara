import type { LessonModule } from "#corpus/material/schema";

const lesson: LessonModule = {
  assetRoot: "material/lesson/biology/cell-organisation",
  domain: "biology",
  key: "lesson.biology.cell-organisation",
  kind: "lesson",
  routeSlugs: {
    en: "cell-and-organisation",
    id: "sel-dan-organisasi",
    de: "zelle-und-organisation",
    ms: "sel-dan-organisasi",
  },
  sections: ["cell-structure", "microscopy", "levels-of-organisation"],
  slug: "cell-organisation",
  translations: {
    en: {
      description: "Cell structure, microscopy and levels of organisation.",
      title: "Cells and Organisation",
    },
    id: {
      description: "Struktur sel, mikroskop, dan tingkat organisasi.",
      title: "Sel dan Organisasi Kehidupan",
    },
    de: {
      description: "Zellaufbau, Mikroskopie und Organisationsebenen.",
      title: "Zelle und Organisation",
    },
    ms: {
      description: "Struktur sel, mikroskop dan aras organisasi.",
      title: "Sel dan Organisasi Sel",
    },
  },
};

export default lesson;
