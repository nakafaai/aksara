import { describe, expect, it } from "@effect/vitest";
import { Array as Arr, Exit, Schema } from "effect";
import { APP_LOCALE_CODES, AppLocaleSchema } from "#contracts/locale";
import {
  canonicalizeMaterialProjection,
  MaterialKeySchema,
  MaterialLessonProjectionSchema,
  MaterialLessonRouteSchema,
  MaterialMetadataSchema,
  makeMaterialLessonProjection,
  materialPublicNamespace,
} from "#contracts/projection/material";
import { materialGraph } from "#contracts/test/graph";
import {
  testMaterialRoute as baseRoute,
  INVALID_SEARCH_TITLES,
  testMaterialLessonProjection as projection,
} from "#contracts/test/material";

/** Asserts that one strict schema decode fails with the expected message. */
function expectFailure(
  result: Exit.Exit<unknown, Schema.SchemaError>,
  message: string
) {
  expect(Exit.isFailure(result)).toBe(true);
  if (Exit.isFailure(result)) {
    expect(String(result.cause)).toContain(message);
  }
}

describe("material projection", () => {
  it("derives route fields while keeping one authored title source", () => {
    expect(
      Schema.decodeSync(Schema.fromJsonString(MaterialLessonProjectionSchema))(
        canonicalizeMaterialProjection(projection)
      )
    ).toEqual(projection);
    expect(projection.metadata.title).toBe("Body Metadata Title");
    expect(projection.topicTitle).toBe("Test Material");
  });

  it("rejects legacy, ambiguous, or incomplete projection date shapes", () => {
    const decode = Schema.decodeUnknownExit(MaterialLessonProjectionSchema, {
      onExcessProperty: "error",
    });
    const base = { authors: [], title: "Migration" };
    for (const invalid of [
      base,
      { ...base, date: "2026-01-01" },
      { ...base, date: "2026-01-01", datePublished: "2026-01-01" },
      { ...base, date: undefined },
      {
        ...base,
        dateModified: undefined,
        datePublished: "2026-01-01",
      },
    ]) {
      expect(Exit.isFailure(decode({ ...projection, metadata: invalid }))).toBe(
        true
      );
    }
  });

  it("requires the canonical topic label and public discovery state", () => {
    const { topicTitle: _topicTitle, ...missingTopicTitle } = projection;
    for (const input of [
      missingTopicTitle,
      { ...projection, sitemap: false },
    ]) {
      expect(
        Exit.isFailure(
          Schema.decodeUnknownExit(MaterialLessonProjectionSchema)(input)
        )
      ).toBe(true);
    }
  });

  it("pins canonical bytes for metadata whose optional fields are absent", () => {
    const minimal = Schema.decodeSync(MaterialLessonProjectionSchema)({
      ...projection,
      metadata: {
        authors: [],
        datePublished: "2024-02-29",
        title: "Test Minimal Metadata",
      },
    });
    expect(canonicalizeMaterialProjection(minimal)).toBe(
      '{"appLocale":"en","artifactLocale":"en","contentKey":"test:material-a","graph":{"alignmentId":"alignment:material:lesson:test:material-section:test:material:test-lesson","assetId":"asset:en:material:lesson:test:material-section:test:material:test-lesson","conceptId":"concept:material:lesson:test:material","learningObjectId":"lo:material-section:test:material:test-lesson","lensId":"lens:material:lesson:test"},"kind":"subject-lesson","materialKey":"lesson.test.material","metadata":{"authors":[],"datePublished":"2024-02-29","title":"Test Minimal Metadata"},"order":1,"parentPath":"subjects/test/material","publicPath":"subjects/test/material/lesson","sectionKey":"test-lesson","sitemap":true,"topicTitle":"Test Material"}'
    );
  });

  it("carries a readable search title beside the navigation title", () => {
    const searchable = Schema.decodeSync(MaterialLessonProjectionSchema)({
      ...projection,
      metadata: {
        ...projection.metadata,
        searchTitle: "Rotasi Fungsi: Rumus 90°, 180°, dan Contoh Soal",
      },
    });

    expect(canonicalizeMaterialProjection(searchable)).toBe(
      '{"appLocale":"en","artifactLocale":"en","contentKey":"test:material-a","graph":{"alignmentId":"alignment:material:lesson:test:material-section:test:material:test-lesson","assetId":"asset:en:material:lesson:test:material-section:test:material:test-lesson","conceptId":"concept:material:lesson:test:material","learningObjectId":"lo:material-section:test:material:test-lesson","lensId":"lens:material:lesson:test"},"kind":"subject-lesson","materialKey":"lesson.test.material","metadata":{"authors":[{"name":"Test Author"}],"dateModified":"2026-02-01","datePublished":"2026-01-31","description":"Test body metadata.","searchTitle":"Rotasi Fungsi: Rumus 90°, 180°, dan Contoh Soal","subject":"Test Subject","title":"Body Metadata Title"},"order":1,"parentPath":"subjects/test/material","publicPath":"subjects/test/material/lesson","sectionKey":"test-lesson","sitemap":true,"topicTitle":"Test Material"}'
    );
    expect(
      Schema.decodeSync(Schema.fromJsonString(MaterialLessonProjectionSchema))(
        canonicalizeMaterialProjection(searchable)
      )
    ).toEqual(searchable);
    expect(canonicalizeMaterialProjection(projection)).not.toContain(
      "searchTitle"
    );
    expect(
      Schema.decodeSync(MaterialMetadataSchema)({
        authors: [],
        datePublished: "2026-01-01",
        searchTitle: "x".repeat(70),
        title: "Limit",
      }).searchTitle
    ).toHaveLength(70);
  });

  it("rejects search titles that are long, padded, multi-line, invisible, or undefined", () => {
    const decode = Schema.decodeUnknownExit(MaterialMetadataSchema);
    expect(
      Arr.every(INVALID_SEARCH_TITLES, (searchTitle) =>
        Exit.isFailure(
          decode({
            authors: [],
            datePublished: "2026-01-01",
            searchTitle,
            title: "Rotasi",
          })
        )
      )
    ).toBe(true);
  });

  it("accepts an absent modification date and rejects explicit undefined", () => {
    expect(
      Exit.isSuccess(
        Schema.decodeExit(MaterialMetadataSchema)({
          authors: [],
          datePublished: "2026-01-01",
          title: "Published",
        })
      )
    ).toBe(true);
    expect(
      Exit.isFailure(
        Schema.decodeUnknownExit(MaterialMetadataSchema)({
          authors: [],
          dateModified: undefined,
          datePublished: "2026-01-01",
          title: "Undefined",
        })
      )
    ).toBe(true);
  });

  it("rejects malformed and impossible authored dates", () => {
    expect(
      Arr.every(["not-a-date", "2026-02-30"], (datePublished) =>
        Exit.isFailure(
          Schema.decodeExit(MaterialLessonProjectionSchema)({
            ...projection,
            metadata: { authors: [], datePublished, title: "Invalid" },
          })
        )
      )
    ).toBe(true);
  });

  it("rejects the legacy date field and non-later modification dates", () => {
    const legacy = Schema.decodeUnknownExit(MaterialMetadataSchema)({
      authors: [],
      date: "2026-01-01",
      title: "Legacy",
    });
    const equal = Schema.decodeExit(MaterialMetadataSchema)({
      authors: [],
      dateModified: "2026-01-01",
      datePublished: "2026-01-01",
      title: "Equal",
    });
    const earlier = Schema.decodeExit(MaterialMetadataSchema)({
      authors: [],
      dateModified: "2025-12-31",
      datePublished: "2026-01-01",
      title: "Earlier",
    });

    expect(Arr.every([legacy, equal, earlier], Exit.isFailure)).toBe(true);
    if (Exit.isFailure(earlier)) {
      expect(String(earlier.cause)).toContain(
        "Expected dateModified to be later than datePublished."
      );
    }
  });

  it("rejects material paths without a parent route", () => {
    expectFailure(
      Schema.decodeExit(MaterialLessonProjectionSchema)({
        ...projection,
        publicPath: "lesson",
      }),
      "Expected a material lesson path with a parent route."
    );
  });

  it("owns the exact public namespace for every application locale", () => {
    expect(
      Arr.map(APP_LOCALE_CODES, (code) =>
        materialPublicNamespace(Schema.decodeSync(AppLocaleSchema)(code))
      )
    ).toEqual(["subjects", "materi", "faecher", "subjek"]);

    const germanRoute = Schema.decodeSync(MaterialLessonRouteSchema)({
      ...projection,
      appLocale: "de",
      artifactLocale: "de",
      graph: materialGraph("de", "test", "material", "test-lesson"),
      publicPath: "faecher/test/material/lektion",
    });
    expect(germanRoute.publicPath).toBe("faecher/test/material/lektion");
  });

  it("carries unique HTTPS evidence URLs when present and omits them when absent", () => {
    const urls = [
      "https://example.edu/source-a",
      "https://example.edu/source-b",
    ] as const;
    const citedRoute = Schema.decodeSync(MaterialLessonRouteSchema)({
      ...baseRoute,
      evidenceUrls: urls,
    });
    const cited = makeMaterialLessonProjection(citedRoute, projection.metadata);
    const canonical = canonicalizeMaterialProjection(cited);

    expect(cited.evidenceUrls).toEqual(urls);
    expect("evidenceUrls" in projection).toBe(false);
    expect(canonicalizeMaterialProjection(projection)).not.toContain(
      "evidenceUrls"
    );
    expect(canonical).toContain(
      '"contentKey":"test:material-a","evidenceUrls":["https://example.edu/source-a","https://example.edu/source-b"],"graph":'
    );
    expect(
      Schema.decodeSync(Schema.fromJsonString(MaterialLessonProjectionSchema))(
        canonical
      )
    ).toEqual(cited);

    const decode = Schema.decodeUnknownExit(MaterialLessonProjectionSchema);
    for (const [evidenceUrls, message] of [
      [[], "Missing key"],
      [["http://example.edu/insecure"], "Invalid lesson evidence URL."],
      [
        ["https://example.edu/a", "https://example.edu/a"],
        "Duplicate lesson evidence URL.",
      ],
      [undefined, "evidenceUrls"],
    ] as const) {
      expectFailure(decode({ ...projection, evidenceUrls }), message);
    }
  });

  it("signs the former paths of retired lessons only when a lesson has them", () => {
    const formerPaths = [
      "subjects/test/material/earlier",
      "subjects/test/material/old",
    ] as const;
    const successor = makeMaterialLessonProjection(
      Schema.decodeSync(MaterialLessonRouteSchema)({
        ...baseRoute,
        formerPaths,
      }),
      projection.metadata
    );
    const canonical = canonicalizeMaterialProjection(successor);

    expect(successor.formerPaths).toEqual(formerPaths);
    expect(canonicalizeMaterialProjection(projection)).not.toContain(
      "formerPaths"
    );
    expect(canonical).toContain(
      '"contentKey":"test:material-a","formerPaths":["subjects/test/material/earlier","subjects/test/material/old"],"graph":'
    );
    expect(
      Schema.decodeSync(Schema.fromJsonString(MaterialLessonProjectionSchema))(
        canonical
      )
    ).toEqual(successor);
  });

  it("rejects former paths that repeat, leave their order or locale, or name the lesson itself", () => {
    const decode = Schema.decodeUnknownExit(MaterialLessonProjectionSchema);
    for (const [formerPaths, message] of [
      [[], "Missing key"],
      [
        ["subjects/test/material/old", "subjects/test/material/old"],
        "Expected strictly ascending former material paths.",
      ],
      [
        ["subjects/test/material/old", "subjects/test/material/earlier"],
        "Expected strictly ascending former material paths.",
      ],
      [["subjects"], "Expected a material lesson path with a parent route."],
      [
        ["materi/test/material/lama"],
        "Expected former material paths in the lesson's own namespace",
      ],
      [
        [projection.publicPath],
        "Expected former material paths in the lesson's own namespace",
      ],
      [undefined, "formerPaths"],
    ] as const) {
      expectFailure(decode({ ...projection, formerPaths }), message);
    }
  });

  it("rejects invalid route namespaces, mismatched locales, bad keys, and incoherent parents or graphs", () => {
    expectFailure(
      Schema.decodeExit(MaterialLessonRouteSchema)({
        ...projection,
        publicPath: "materi/test/material/lesson",
      }),
      "locale-owned namespace"
    );
    expectFailure(
      Schema.decodeExit(MaterialLessonRouteSchema)({
        ...projection,
        appLocale: "id",
      }),
      "Expected public material route and artifact locales to match."
    );
    expectFailure(
      Schema.decodeExit(MaterialKeySchema)("lesson.Test.material"),
      "Invalid material key."
    );
    expectFailure(
      Schema.decodeExit(MaterialLessonProjectionSchema)({
        ...projection,
        parentPath: "subjects/unrelated/material",
      }),
      "Expected the material parent path to match the lesson public path."
    );
    expectFailure(
      Schema.decodeExit(MaterialLessonProjectionSchema)({
        ...projection,
        graph: materialGraph("en", "test", "other", "test-lesson"),
      }),
      "Expected material graph identities"
    );
  });
});
