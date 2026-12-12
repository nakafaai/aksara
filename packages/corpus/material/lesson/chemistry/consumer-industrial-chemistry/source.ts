import type { LessonModule } from "#corpus/material/schema";

const lesson: LessonModule = {
  assetRoot: "material/lesson/chemistry/consumer-industrial-chemistry",
  domain: "chemistry",
  key: "lesson.chemistry.consumer-industrial-chemistry",
  kind: "lesson",
  retired: [
    {
      routeSlugs: {
        en: "soap-additives-and-nanotechnology",
        id: "sabun-aditif-dan-nanoteknologi",
        de: "seife-zusatzstoffe-und-nanotechnologie",
        ms: "sabun-bahan-tambah-dan-nanoteknologi",
      },
      slug: "consumer-products",
      successor: "oils-soaps",
    },
  ],
  routeSlugs: {
    en: "consumer-and-industrial-chemistry",
    id: "kimia-konsumen-dan-industri",
    de: "verbraucher-und-industriechemie",
    ms: "kimia-konsumer-dan-industri",
  },
  sections: [
    "oils-soaps",
    "cleaning",
    "additives-medicines",
    "industry-nanotech",
  ],
  slug: "consumer-industrial-chemistry",
  translations: {
    en: {
      description: "Explain soap, additives, medicines and nanotechnology.",
      title: "Consumer and Industrial Chemistry",
    },
    id: {
      description: "Jelaskan sabun, zat aditif, obat, dan nanoteknologi.",
      title: "Kimia Konsumen dan Industri",
    },
    de: {
      description: "Erklär Seife, Zusatzstoffe, Arzneien und Nanotechnik.",
      title: "Verbraucher- und Industriechemie",
    },
    ms: {
      description: "Terangkan sabun, bahan tambah, ubat dan nanoteknologi.",
      title: "Kimia Konsumer dan Industri",
    },
  },
};

export default lesson;
