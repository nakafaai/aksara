import { Array as Arr } from "effect";
import type { PageSourceInput } from "#corpus/pages/schema";

const COMPARE_SLUGS = [
  "nakafa-school-vs-google-classroom",
  "nakafa-school-vs-quizizz",
  "nakafa-vs-brilliant",
  "nakafa-vs-cerebrum",
  "nakafa-vs-colearn",
  "nakafa-vs-khan-academy",
  "nakafa-vs-pahamify",
  "nakafa-vs-quipper",
  "nakafa-vs-ruangguru",
] as const;

/** Localized consumer feature and School capability page sources. */
const FEATURE_AND_SCHOOL_PAGE_SOURCES: readonly PageSourceInput[] = [
  {
    pageKey: "features-3d-labs",
    publicPaths: {
      de: "funktionen/3d-labore",
      en: "features/3d-labs",
      id: "fitur/lab-3d",
      ms: "ciri/makmal-3d",
    },
    sourceRoot: "pages/features-3d-labs",
  },
  {
    pageKey: "features-ai-tutor",
    publicPaths: {
      de: "funktionen/ki-tutor",
      en: "features/ai-tutor",
      id: "fitur/tutor-ai",
      ms: "ciri/tutor-ai",
    },
    sourceRoot: "pages/features-ai-tutor",
  },
  {
    pageKey: "features-curriculum",
    publicPaths: {
      de: "funktionen/lehrplan",
      en: "features/curriculum",
      id: "fitur/kurikulum",
      ms: "ciri/kurikulum",
    },
    sourceRoot: "pages/features-curriculum",
  },
  {
    pageKey: "features-for-parents",
    publicPaths: {
      de: "funktionen/fuer-eltern",
      en: "features/for-parents",
      id: "fitur/untuk-orang-tua",
      ms: "ciri/untuk-ibu-bapa",
    },
    sourceRoot: "pages/features-for-parents",
  },
  {
    pageKey: "features-practice",
    publicPaths: {
      de: "funktionen/uebungen",
      en: "features/practice",
      id: "fitur/latihan-soal",
      ms: "ciri/latihan",
    },
    sourceRoot: "pages/features-practice",
  },
  {
    pageKey: "features-tryout",
    publicPaths: {
      de: "funktionen/probepruefung",
      en: "features/tryout",
      id: "fitur/try-out",
      ms: "ciri/try-out",
    },
    sourceRoot: "pages/features-tryout",
  },
  {
    pageKey: "school-classroom",
    publicPaths: {
      de: "schule/klassenzimmer",
      en: "school/classroom",
      id: "sekolah/ruang-kelas",
      ms: "sekolah/bilik-darjah",
    },
    sourceRoot: "pages/school-classroom",
  },
  {
    pageKey: "school-exams",
    publicPaths: {
      de: "schule/pruefungen",
      en: "school/exams",
      id: "sekolah/ujian-digital",
      ms: "sekolah/peperiksaan",
    },
    sourceRoot: "pages/school-exams",
  },
  {
    pageKey: "school-insight",
    publicPaths: {
      de: "schule/einblicke",
      en: "school/insight",
      id: "sekolah/analitik",
      ms: "sekolah/analitik",
    },
    sourceRoot: "pages/school-insight",
  },
  {
    pageKey: "school-parents",
    publicPaths: {
      de: "schule/eltern",
      en: "school/parents",
      id: "sekolah/orang-tua",
      ms: "sekolah/ibu-bapa",
    },
    sourceRoot: "pages/school-parents",
  },
  {
    pageKey: "school-reports",
    publicPaths: {
      de: "schule/zeugnisse",
      en: "school/reports",
      id: "sekolah/rapor",
      ms: "sekolah/laporan",
    },
    sourceRoot: "pages/school-reports",
  },
  {
    pageKey: "school-security",
    publicPaths: {
      de: "schule/sicherheit",
      en: "school/security",
      id: "sekolah/keamanan",
      ms: "sekolah/keselamatan",
    },
    sourceRoot: "pages/school-security",
  },
];

/** All 21 Aksara-authored marketing, School capability, and comparison pages. */
export const marketingPageSources: readonly PageSourceInput[] = Arr.appendAll(
  FEATURE_AND_SCHOOL_PAGE_SOURCES,
  Arr.map(
    COMPARE_SLUGS,
    (slug): PageSourceInput => ({
      pageKey: slug,
      publicPaths: {
        de: `vergleich/${slug}`,
        en: `compare/${slug}`,
        id: `bandingkan/${slug}`,
        ms: `banding/${slug}`,
      },
      sourceRoot: `pages/${slug}`,
    })
  )
);
