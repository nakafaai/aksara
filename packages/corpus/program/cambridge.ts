import { LEARNING_PROGRAM_KEYS } from "#corpus/program/keys";

/**
 * The Cambridge Pathway from Early Years to Advanced, with IGCSE courses mapped
 * to Mathematics 0580, Biology 0610, Chemistry 0620, and Physics 0625.
 */
export const cambridgeInternationalProgramSource = {
  defaultCoverageStatus: "planned",
  displayOrder: 20,
  iconKey: "global-education",
  key: LEARNING_PROGRAM_KEYS.cambridgeInternational,
  kind: "school-curriculum",
  navigation: {
    levels: ["stage", "course", "unit", "lesson"],
    model: "curriculum-tree",
  },
  provider: {
    homeCountry: "GB",
    kind: "official",
    name: "Cambridge International Education",
  },
  sources: [
    {
      label: "Cambridge Pathway programmes",
      retrievedAt: "2026-06-16",
      reviewAfter: "2027-12-31",
      type: "official-portal",
      url: "https://www.cambridgeinternational.org/programmes-and-qualifications/",
    },
    {
      label: "Cambridge IGCSE Mathematics 0580",
      retrievedAt: "2026-06-16",
      reviewAfter: "2027-12-31",
      type: "official-portal",
      url: "https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-igcse-mathematics-0580/",
    },
    {
      label: "Cambridge IGCSE Mathematics 0580 syllabus 2025-2027",
      retrievedAt: "2026-06-16",
      reviewAfter: "2027-12-31",
      type: "official-blueprint",
      url: "https://www.cambridgeinternational.org/Images/662466-2025-2027-syllabus.pdf",
    },
    {
      label: "Cambridge IGCSE Biology 0610 syllabus 2026-2028",
      retrievedAt: "2026-06-16",
      reviewAfter: "2028-01-01",
      type: "official-blueprint",
      url: "https://www.cambridgeinternational.org/Images/697203-2026-2028-syllabus.pdf",
    },
    {
      label: "Cambridge IGCSE Chemistry 0620 syllabus 2026-2028",
      retrievedAt: "2026-06-16",
      reviewAfter: "2028-01-01",
      type: "official-blueprint",
      url: "https://www.cambridgeinternational.org/Images/697205-2026-2028-syllabus.pdf",
    },
    {
      label: "Cambridge IGCSE Physics 0625 syllabus 2026-2028",
      retrievedAt: "2026-06-16",
      reviewAfter: "2028-01-01",
      type: "official-blueprint",
      url: "https://www.cambridgeinternational.org/Images/697209-2026-2028-syllabus.pdf",
    },
  ],
  translations: [
    {
      appLocale: "en",
      description:
        "Cambridge Pathway from Early Years to Advanced, with IGCSE lessons mapped to Mathematics 0580, Biology 0610, Chemistry 0620, and Physics 0625.",
      publicSlug: "cambridge-international",
      title: "Cambridge International",
    },
    {
      appLocale: "id",
      description:
        "Jalur Cambridge Pathway dari Early Years hingga Advanced dengan pelajaran IGCSE untuk Mathematics 0580, Biology 0610, Chemistry 0620, dan Physics 0625.",
      publicSlug: "cambridge-international",
      title: "Cambridge International",
    },
    {
      appLocale: "de",
      description:
        "Cambridge Pathway von der frühkindlichen bis zur fortgeschrittenen Stufe mit IGCSE-Lektionen zu Mathematik 0580, Biologie 0610, Chemie 0620 und Physik 0625.",
      publicSlug: "cambridge-international",
      title: "Cambridge International",
    },
    {
      appLocale: "ms",
      description:
        "Laluan Cambridge Pathway dari peringkat awal hingga lanjutan dengan bahan IGCSE bagi Matematik 0580, Biologi 0610, Kimia 0620, dan Fizik 0625.",
      publicSlug: "cambridge-international",
      title: "Cambridge International",
    },
  ],
  version: {
    endsAt: "2027-12-31",
    label: "Cambridge Pathway",
    startsAt: "2025-01-01",
  },
} as const;
