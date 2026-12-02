import { Schema } from "effect";
import {
  MaterialLessonRouteSchema,
  MaterialMetadataSchema,
  makeMaterialLessonProjection,
} from "#contracts/projection/material";
import { materialGraph } from "#contracts/test/graph";

/** Shared valid English material route fixture for projection contract tests. */
export const testMaterialRoute = Schema.decodeSync(MaterialLessonRouteSchema)({
  appLocale: "en",
  artifactLocale: "en",
  contentKey: "test:material-a",
  graph: materialGraph("en", "test", "material", "test-lesson"),
  materialKey: "lesson.test.material",
  order: 1,
  publicPath: "subjects/test/material/lesson",
  sectionKey: "test-lesson",
  topicTitle: "Test Material",
});

/** Shared valid English material projection fixture for contract tests. */
export const testMaterialLessonProjection = makeMaterialLessonProjection(
  testMaterialRoute,
  Schema.decodeSync(MaterialMetadataSchema)({
    authors: [{ name: "Test Author" }],
    dateModified: "2026-02-01",
    datePublished: "2026-01-31",
    description: "Test body metadata.",
    subject: "Test Subject",
    title: "Body Metadata Title",
  })
);

/** Invalid search title samples covering length, spacing, line breaks, and invisible characters. */
export const INVALID_SEARCH_TITLES = [
  "x".repeat(71),
  "",
  " Rotasi",
  "Rotasi ",
  "Rotasi  Fungsi",
  "Rotasi\nFungsi",
  "Rotasi\tFungsi",
  "Rotasi\u00a0Fungsi",
  "Rotasi\u200bFungsi",
  "Rota\u00adsi Fungsi",
  "Rotasi \u202eisgnuF",
  undefined,
] as const;
