import { cambridgeInternationalProgramSource } from "#corpus/program/cambridge";
import { LEARNING_PROGRAM_KEYS } from "#corpus/program/keys";
import { kssmProgramSource } from "#corpus/program/kssm";
import { oberstufeProgramSource } from "#corpus/program/oberstufe";
import { studienkollegProgramSource } from "#corpus/program/studienkolleg";

/** Exact official school-program rows preserved from Nakafa's source registry. */
export const schoolProgramSources = [
  {
    defaultCoverageStatus: "partial",
    displayOrder: 10,
    iconKey: "school",
    key: LEARNING_PROGRAM_KEYS.merdeka,
    kind: "school-curriculum",
    navigation: {
      levels: ["stage", "class", "subject", "topic"],
      model: "curriculum-tree",
    },
    provider: {
      homeCountry: "ID",
      kind: "official",
      name: "Kemendikdasmen",
    },
    recommendedCountry: "ID",
    sources: [
      {
        label: "Capaian Pembelajaran dan ATP",
        retrievedAt: "2026-06-14",
        reviewAfter: "2027-01-01",
        type: "official-policy",
        url: "https://guru.kemendikdasmen.go.id/kurikulum/referensi-penerapan/capaian-pembelajaran/",
      },
    ],
    translations: [
      {
        appLocale: "en",
        description:
          "Indonesian Kurikulum Merdeka pathway from primary to upper secondary, with guided lessons in mathematics, physics, chemistry, and biology.",
        publicSlug: "merdeka",
        title: "Kurikulum Merdeka",
      },
      {
        appLocale: "id",
        description:
          "Kurikulum Merdeka Indonesia dari SD hingga SMA dengan materi terstruktur untuk matematika, fisika, kimia, dan biologi.",
        publicSlug: "merdeka",
        title: "Kurikulum Merdeka",
      },
      {
        appLocale: "de",
        description:
          "Indonesischer Lehrplan Kurikulum Merdeka von der Grundschule bis zur Sekundarstufe II mit Lektionen in Mathematik, Physik, Chemie und Biologie.",
        publicSlug: "merdeka",
        title: "Kurikulum Merdeka",
      },
      {
        appLocale: "ms",
        description:
          "Kurikulum Merdeka Indonesia dari sekolah rendah hingga menengah atas dengan bahan berstruktur bagi matematik, fizik, kimia, dan biologi.",
        publicSlug: "merdeka",
        title: "Kurikulum Merdeka",
      },
    ],
    version: { label: "Indonesia" },
  },
  cambridgeInternationalProgramSource,
  {
    defaultCoverageStatus: "planned",
    displayOrder: 30,
    iconKey: "state",
    key: LEARNING_PROGRAM_KEYS.singaporeMoe,
    kind: "school-curriculum",
    navigation: {
      levels: ["stage", "course", "unit", "lesson"],
      model: "curriculum-tree",
    },
    provider: {
      homeCountry: "SG",
      kind: "official",
      name: "Ministry of Education Singapore",
    },
    recommendedCountry: "SG",
    sources: [
      {
        label: "Singapore Primary School Education",
        retrievedAt: "2026-06-16",
        reviewAfter: "2028-01-01",
        type: "official-portal",
        url: "https://www.moe.gov.sg/primary",
      },
      {
        label: "Singapore Secondary School Education",
        retrievedAt: "2026-06-16",
        reviewAfter: "2028-01-01",
        type: "official-portal",
        url: "https://www.moe.gov.sg/secondary",
      },
      {
        label: "Singapore G2/G3 Mathematics syllabuses",
        retrievedAt: "2026-06-16",
        reviewAfter: "2028-01-01",
        type: "official-blueprint",
        url: "https://www.moe.gov.sg/api/media/d415c25d-cf29-4b05-83da-9713f38edd14/2020-G2-and-G3-Mathematics-Syllabuses.pdf",
      },
      {
        label: "Singapore G2/G3 Additional Mathematics syllabuses",
        retrievedAt: "2026-06-16",
        reviewAfter: "2028-01-01",
        type: "official-blueprint",
        url: "https://www.moe.gov.sg/api/media/2155cce5-f6b4-4532-897c-c5a8fa1852c6/2020-G2-and-G3-Additional-Mathematics-Syllabuses.pdf",
      },
      {
        label: "Singapore G2/G3 Lower Secondary Science syllabus",
        retrievedAt: "2026-06-16",
        reviewAfter: "2028-01-01",
        type: "official-blueprint",
        url: "https://www.moe.gov.sg/api/media/b6d63789-2ad0-4630-b847-42fd380ec404/G2-3-Lower-Secondary-Science-Teaching-and-Learning-Syllabus.pdf",
      },
      {
        label: "Singapore Pre-university Education",
        retrievedAt: "2026-06-16",
        reviewAfter: "2028-01-01",
        type: "official-portal",
        url: "https://www.moe.gov.sg/post-secondary/a-level-curriculum-and-subject-syllabuses",
      },
    ],
    translations: [
      {
        appLocale: "en",
        description:
          "Singapore MOE pathway across primary, secondary, and pre-university stages, with SEC G3 mathematics, physics, chemistry, and biology lessons.",
        publicSlug: "singapore-moe",
        title: "Singapore MOE",
      },
      {
        appLocale: "id",
        description:
          "Kurikulum Singapore MOE untuk jenjang dasar, menengah, dan prauniversitas dengan pelajaran matematika, fisika, kimia, dan biologi SEC G3.",
        publicSlug: "singapore-moe",
        title: "Singapore MOE",
      },
      {
        appLocale: "de",
        description:
          "Lehrplan des Singapore MOE von der Grundschule bis zur Studienvorbereitung mit Sekundarstufen-Lektionen in Mathematik, Physik, Chemie und Biologie.",
        publicSlug: "singapur-moe",
        title: "Singapore MOE",
      },
      {
        appLocale: "ms",
        description:
          "Kurikulum Singapore MOE merangkumi sekolah rendah, sekolah menengah, dan prauniversiti dengan bahan SEC G3 matematik, fizik, kimia, dan biologi.",
        publicSlug: "singapore-moe",
        title: "Singapore MOE",
      },
    ],
    version: { label: "Singapore MOE" },
  },
  {
    defaultCoverageStatus: "planned",
    displayOrder: 40,
    iconKey: "standards",
    key: LEARNING_PROGRAM_KEYS.unitedStates,
    kind: "school-curriculum",
    navigation: {
      levels: ["stage", "course", "unit", "lesson"],
      model: "curriculum-tree",
    },
    provider: {
      homeCountry: "US",
      kind: "official",
      name: "CCSSO / NGSS Lead States",
    },
    sources: [
      {
        label: "Common Core State Standards for Mathematics",
        retrievedAt: "2026-06-16",
        reviewAfter: "2028-01-01",
        type: "official-blueprint",
        url: "https://learning.ccsso.org/wp-content/uploads/2022/11/ADA-Compliant-Math-Standards.pdf",
      },
      {
        label: "Next Generation Science Standards",
        retrievedAt: "2026-06-16",
        reviewAfter: "2028-01-01",
        type: "official-portal",
        url: "https://www.nextgenscience.org/",
      },
    ],
    translations: [
      {
        appLocale: "en",
        description:
          "United States K-12 pathway aligned with Common Core mathematics and Next Generation Science Standards across physical, life, and earth sciences.",
        publicSlug: "united-states",
        title: "United States Standards-Aligned Pathway",
      },
      {
        appLocale: "id",
        description:
          "Jalur pembelajaran Amerika Serikat yang selaras dengan Common Core Matematika dan Next Generation Science Standards untuk jenjang SMA.",
        publicSlug: "amerika-serikat",
        title: "United States Standards-Aligned Pathway",
      },
      {
        appLocale: "de",
        description:
          "US-amerikanischer Lernpfad für die Highschool nach Common Core für Mathematik und Next Generation Science Standards in den Naturwissenschaften.",
        publicSlug: "vereinigte-staaten",
        title: "US-amerikanischer Lernpfad nach Bildungsstandards",
      },
      {
        appLocale: "ms",
        description:
          "Laluan sekolah menengah Amerika Syarikat yang selaras dengan piawaian Common Core Matematik dan Next Generation Science Standards untuk sains.",
        publicSlug: "amerika-syarikat",
        title: "Laluan Pembelajaran Berasaskan Standard Amerika Syarikat",
      },
    ],
    version: { label: "K-12 standards-aligned pathway" },
  },
  kssmProgramSource,
  oberstufeProgramSource,
  studienkollegProgramSource,
] as const;
