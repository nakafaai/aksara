import { describe, expect, it } from "@effect/vitest";
import { Array as Arr, Exit, Schema } from "effect";
import { CorpusSourcePathSchema } from "#contracts/ids";
import {
  canonicalizePublicPageProjection,
  makePublicPageProjection,
  PageMetadataSchema,
  PublicPageProjectionSchema,
  PublicPageRouteSchema,
} from "#contracts/projection/page";

const route = Schema.decodeSync(PublicPageRouteSchema)({
  appLocale: "en",
  artifactLocale: "en",
  contentKey: "pages/privacy-policy",
  pageKey: "privacy-policy",
  publicPath: "privacy-policy",
});
const metadata = Schema.decodeSync(PageMetadataSchema)({
  dateModified: "2026-08-21",
  datePublished: "2026-08-20",
  description: "How Nakafa processes personal data.",
  title: "Privacy Policy",
});
const sourcePath = CorpusSourcePathSchema.make(
  "packages/corpus/pages/privacy-policy/en.mdx"
);

/** Strictly checks one page contract without allowing extra wire fields. */
function accepts(schema: Schema.ConstraintDecoder<unknown>, input: unknown) {
  return Exit.isSuccess(
    Schema.decodeUnknownExit(schema)(input, { onExcessProperty: "error" })
  );
}

describe("public page projection", () => {
  it("builds and canonically serializes one reviewed page", () => {
    const projection = makePublicPageProjection({
      metadata,
      route,
      sourcePath,
    });

    expect(projection).toEqual({
      ...route,
      kind: "public-page",
      metadata,
      sitemap: true,
      sourcePath,
    });
    expect(
      Schema.decodeSync(Schema.fromJsonString(PublicPageProjectionSchema))(
        canonicalizePublicPageProjection(projection)
      )
    ).toEqual(projection);
    expect(canonicalizePublicPageProjection(projection)).toContain(
      '"metadata":{"dateModified":"2026-08-21","datePublished":"2026-08-20","description":"How Nakafa processes personal data.","title":"Privacy Policy"}'
    );
  });

  it("rejects incoherent locale and stable content identity", () => {
    expect(
      Arr.every(
        [
          { ...route, artifactLocale: "id" },
          { ...route, contentKey: "pages/security-policy" },
        ],
        (candidate) => !accepts(PublicPageRouteSchema, candidate)
      )
    ).toBe(true);
  });

  it("requires narrow page keys and complete metadata", () => {
    const projection = makePublicPageProjection({
      metadata,
      route,
      sourcePath,
    });
    expect(
      Arr.every(
        [
          { ...projection, pageKey: "Privacy Policy" },
          { ...projection, metadata: { ...metadata, description: " " } },
          {
            ...projection,
            metadata: { ...metadata, datePublished: "2026-20-08" },
          },
          { ...projection, metadata: { ...metadata, title: " " } },
          { ...projection, layout: "legal" },
        ],
        (candidate) => !accepts(PublicPageProjectionSchema, candidate)
      )
    ).toBe(true);
  });

  it("rejects non-chronological page dates", () => {
    const projection = makePublicPageProjection({
      metadata,
      route,
      sourcePath,
    });
    const invalidMetadata = [
      { ...metadata, dateModified: metadata.datePublished },
      { ...metadata, dateModified: "2026-08-19" },
    ];

    expect(
      Arr.every(
        invalidMetadata,
        (candidate) =>
          !accepts(PublicPageProjectionSchema, {
            ...projection,
            metadata: candidate,
          })
      )
    ).toBe(true);
  });

  it("omits an absent modification date from canonical metadata", () => {
    const projection = makePublicPageProjection({
      metadata: Schema.decodeSync(PageMetadataSchema)({
        datePublished: "2026-08-20",
        description: metadata.description,
        title: metadata.title,
      }),
      route,
      sourcePath,
    });

    expect(canonicalizePublicPageProjection(projection)).not.toContain(
      "dateModified"
    );
  });

  it("validates and canonically serializes marketing page metadata with at least 5 FAQs", () => {
    const faqs = [
      { answer: "Yes, all core lessons are free.", question: "Is it free?" },
      { answer: "Four languages are supported.", question: "Which languages?" },
      { answer: "Runs in any modern browser.", question: "Do I need an app?" },
      {
        answer: "You get 10 free daily credits.",
        question: "How does Nina work?",
      },
      {
        answer: "You can delete data anytime.",
        question: "Is my data private?",
      },
    ];
    const marketingMetadata = Schema.decodeSync(PageMetadataSchema)({
      action: { label: "Open a 3D lab", target: "curricula" },
      audience: "consumer",
      datePublished: "2026-12-03",
      description: "Explore interactive 3D STEM labs across four languages.",
      faqTitle: "Questions about 3D STEM labs",
      faqs,
      presentation: "marketing",
      title: "Interactive 3D STEM Labs",
    });
    const projection = makePublicPageProjection({
      metadata: marketingMetadata,
      route: Schema.decodeSync(PublicPageRouteSchema)({
        appLocale: "en",
        artifactLocale: "en",
        contentKey: "pages/features-3d-labs",
        pageKey: "features-3d-labs",
        publicPath: "features/3d-labs",
      }),
      sourcePath: CorpusSourcePathSchema.make(
        "packages/corpus/pages/features-3d-labs/en.mdx"
      ),
    });

    const canonical = canonicalizePublicPageProjection(projection);
    expect(
      Schema.decodeSync(Schema.fromJsonString(PublicPageProjectionSchema))(
        canonical
      )
    ).toEqual(projection);
    expect(canonical).toContain('"audience":"consumer"');
    expect(canonical).toContain(
      '"action":{"label":"Open a 3D lab","target":"curricula"}'
    );
    expect(canonical).toContain('"presentation":"marketing"');
    expect(
      Arr.every(
        [
          { ...marketingMetadata, faqs: Arr.take(faqs, 4) },
          {
            audience: "consumer",
            datePublished: "2026-12-03",
            description: "Marketing page without a hero action.",
            faqTitle: "Questions about 3D STEM labs",
            faqs,
            presentation: "marketing",
            title: "Marketing Page Without Action",
          },
          {
            ...marketingMetadata,
            action: { label: "Open a 3D lab", target: "unknown" },
          },
          {
            action: { label: "Open a 3D lab", target: "curricula" },
            datePublished: "2026-12-03",
            description: "Legal page carrying an action.",
            presentation: "legal",
            title: "Invalid Legal Action Page",
          },
          {
            datePublished: "2026-12-03",
            description: "Missing marketing fields.",
            presentation: "marketing",
            title: "Incomplete Marketing Page",
          },
          {
            audience: "consumer",
            datePublished: "2026-12-03",
            description: "Legal page carrying audience.",
            presentation: "legal",
            title: "Invalid Legal Page",
          },
          {
            audience: "school",
            datePublished: "2026-12-03",
            description: "Implicit legal page carrying audience.",
            title: "Invalid Implicit Legal Page",
          },
        ],
        (candidate) => !accepts(PageMetadataSchema, candidate)
      )
    ).toBe(true);
  });
});

describe("pinned public page canonical bytes", () => {
  const pinnedRoute = {
    appLocale: "id",
    artifactLocale: "id",
    contentKey: "pages/tentang-kami",
    kind: "public-page",
    pageKey: "tentang-kami",
    publicPath: "tentang-kami",
    sitemap: true,
    sourcePath: "packages/corpus/pages/tentang-kami/id.mdx",
  } as const;

  it("pins canonical bytes with the modification date present", () => {
    const pinnedProjection = Schema.decodeSync(PublicPageProjectionSchema)({
      ...pinnedRoute,
      metadata: {
        dateModified: "2026-08-21",
        datePublished: "2026-08-20",
        description: "Halaman tentang café 😀",
        title: "Tentang Nakafa Ñandú",
      },
    });

    expect(canonicalizePublicPageProjection(pinnedProjection)).toBe(
      '{"appLocale":"id","artifactLocale":"id","contentKey":"pages/tentang-kami","kind":"public-page","metadata":{"dateModified":"2026-08-21","datePublished":"2026-08-20","description":"Halaman tentang café 😀","title":"Tentang Nakafa Ñandú"},"pageKey":"tentang-kami","publicPath":"tentang-kami","sitemap":true,"sourcePath":"packages/corpus/pages/tentang-kami/id.mdx"}'
    );
  });

  it("pins canonical bytes with the modification date absent", () => {
    const pinnedProjection = Schema.decodeSync(PublicPageProjectionSchema)({
      ...pinnedRoute,
      metadata: {
        datePublished: "2026-08-20",
        description: "Halaman tentang café 😀",
        title: "Tentang Nakafa Ñandú",
      },
    });

    expect(canonicalizePublicPageProjection(pinnedProjection)).toBe(
      '{"appLocale":"id","artifactLocale":"id","contentKey":"pages/tentang-kami","kind":"public-page","metadata":{"datePublished":"2026-08-20","description":"Halaman tentang café 😀","title":"Tentang Nakafa Ñandú"},"pageKey":"tentang-kami","publicPath":"tentang-kami","sitemap":true,"sourcePath":"packages/corpus/pages/tentang-kami/id.mdx"}'
    );
  });
});
