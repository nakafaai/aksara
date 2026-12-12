import { Array as Arr, HashSet, Schema } from "effect";
import { ContentAuthorSchema } from "#contracts/content";
import { withPublicationDates } from "#contracts/date";
import type { LearningGraphIdentity } from "#contracts/graph/spec";
import {
  canonicalizeLearningGraphIdentity,
  LearningGraphIdentitySchema,
} from "#contracts/graph/spec";
import { ContentKeySchema, PublicPathSchema } from "#contracts/ids";
import type { AppLocale, AppLocaleCode } from "#contracts/locale";
import { AppLocaleSchema, ArtifactLocaleSchema } from "#contracts/locale";
import { encodeJsonText } from "#contracts/text/json";
import { compareCodeUnits } from "#contracts/text/order";
import { isHttpsUrl, SINGLE_SPACED_LINE_PATTERN } from "#contracts/text/syntax";

const MATERIAL_KEY_PATTERN =
  /^lesson\.[a-z0-9]+(?:-[a-z0-9]+)*\.[a-z0-9]+(?:-[a-z0-9]+)*$/u;
const SECTION_KEY_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;
const SEARCH_TITLE_MAX_LENGTH = 70;

const MaterialPublicPathSchema = PublicPathSchema.pipe(
  Schema.check(
    Schema.makeFilter((value) => value.includes("/"), {
      message: "Expected a material lesson path with a parent route.",
    })
  )
);

/** Locale-owned root namespace for public material routes. */
export const MaterialPublicNamespaceSchema = Schema.Literals([
  "subjects",
  "materi",
  "faecher",
  "subjek",
]);
export type MaterialPublicNamespace = typeof MaterialPublicNamespaceSchema.Type;

/**
 * The public material namespace of every declared app locale. Declaring a
 * locale fails to compile until it names its own namespace here.
 */
export const MATERIAL_PUBLIC_NAMESPACES = {
  de: "faecher",
  en: "subjects",
  id: "materi",
  ms: "subjek",
} as const satisfies Record<AppLocaleCode, MaterialPublicNamespace>;

/** Resolves the only public material namespace owned by one app locale. */
export function materialPublicNamespace(
  appLocale: AppLocale
): MaterialPublicNamespace {
  return MATERIAL_PUBLIC_NAMESPACES[
    Schema.encodeSync(AppLocaleSchema)(appLocale)
  ];
}

/** Stable reusable material identity preserved from Nakafa's source registry. */
export const MaterialKeySchema = Schema.String.pipe(
  Schema.check(
    Schema.isPattern(MATERIAL_KEY_PATTERN, {
      description: "Stable lesson key with domain and material segments.",
      identifier: "MaterialKey",
      message: "Invalid material key.",
    })
  ),
  Schema.brand("@NakafaAI/AksaraMaterialKey")
);
export type MaterialKey = typeof MaterialKeySchema.Type;

/** Stable lesson-section identity preserved across localized public routes. */
export const MaterialSectionSchema = Schema.String.pipe(
  Schema.check(Schema.isPattern(SECTION_KEY_PATTERN)),
  Schema.brand("@NakafaAI/AksaraMaterialSection")
);
export type MaterialSection = typeof MaterialSectionSchema.Type;

/**
 * Readable HTML title for search results that names the lesson concept in the
 * words its locale's learners search for. It is one trimmed line of single
 * spaces and at most 70 characters, while `title` stays the short navigation
 * name.
 */
export const MaterialSearchTitleSchema = Schema.Trimmed.check(
  Schema.isNonEmpty(),
  Schema.isMaxLength(SEARCH_TITLE_MAX_LENGTH),
  Schema.isPattern(SINGLE_SPACED_LINE_PATTERN, {
    message: "Expected one line of words separated by single spaces.",
  })
);

const MaterialMetadataFields = {
  authors: Schema.Array(ContentAuthorSchema),
  description: Schema.optional(Schema.String),
  searchTitle: Schema.optionalKey(MaterialSearchTitleSchema),
  subject: Schema.optional(Schema.String),
  title: Schema.String,
};

/** Exact metadata contract required from newly authored material sources. */
export const MaterialMetadataSchema = withPublicationDates(
  MaterialMetadataFields
);
export type MaterialMetadata = typeof MaterialMetadataSchema.Type;

const MaterialProjectionMetadataSchema = withPublicationDates(
  MaterialMetadataFields
);

const MaterialEvidenceUrlSchema = Schema.String.pipe(
  Schema.check(
    Schema.makeFilter(isHttpsUrl, {
      description:
        "HTTPS claim-matched evidence URL reviewed for one lesson section.",
      identifier: "MaterialEvidenceUrl",
      message: "Invalid lesson evidence URL.",
    })
  )
);

/** Non-empty unique HTTPS evidence URLs reviewed for one lesson section. */
export const MaterialEvidenceUrlsSchema = Schema.NonEmptyArray(
  MaterialEvidenceUrlSchema
).pipe(
  Schema.check(
    Schema.makeFilter(
      (urls) => HashSet.size(HashSet.fromIterable(urls)) === urls.length,
      {
        description: "Unique evidence URLs reviewed for one lesson section.",
        identifier: "MaterialEvidenceUrls",
        message: "Duplicate lesson evidence URL.",
      }
    )
  )
);

/** Checks that former paths are strictly ascending, which also makes them unique. */
function isAscending(paths: readonly string[]) {
  return Arr.every(
    Arr.zip(paths, Arr.drop(paths, 1)),
    ([left, right]) => compareCodeUnits(left, right) < 0
  );
}

/**
 * The public paths that a retired lesson section answered before it moved into
 * this one, in this lesson's locale: strictly ascending, so each appears once
 * and the signed bytes have one order. A reader answers each with a permanent
 * redirect to this lesson.
 */
export const MaterialFormerPathsSchema = Schema.NonEmptyArray(
  MaterialPublicPathSchema
).pipe(
  Schema.check(
    Schema.makeFilter(isAscending, {
      description: "Strictly ascending public paths of retired lessons.",
      identifier: "MaterialFormerPaths",
      message: "Expected strictly ascending former material paths.",
    })
  )
);

/** Stable route fields shared by material routes and published projections. */
const MaterialLessonRouteFields = {
  appLocale: AppLocaleSchema,
  artifactLocale: ArtifactLocaleSchema,
  contentKey: ContentKeySchema,
  evidenceUrls: Schema.optionalKey(MaterialEvidenceUrlsSchema),
  formerPaths: Schema.optionalKey(MaterialFormerPathsSchema),
  graph: LearningGraphIdentitySchema,
  materialKey: MaterialKeySchema,
  order: Schema.Finite.pipe(
    Schema.check(Schema.isInt()),
    Schema.check(Schema.isGreaterThan(0))
  ),
  publicPath: MaterialPublicPathSchema,
  sectionKey: MaterialSectionSchema,
};

/** Fields shared by the filtered material projection contract. */
const MaterialLessonProjectionFields = {
  ...MaterialLessonRouteFields,
  kind: Schema.Literal("subject-lesson"),
  metadata: MaterialProjectionMetadataSchema,
  parentPath: PublicPathSchema,
  sitemap: Schema.Literal(true),
};

/** Returns the canonical parent route owned by one lesson public path. */
function materialParentPath(publicPath: string) {
  return publicPath.slice(0, publicPath.lastIndexOf("/"));
}

/** Checks that a projection cannot claim an unrelated material parent. */
function hasCoherentParentPath(input: {
  readonly parentPath: string;
  readonly publicPath: string;
}) {
  return input.parentPath === materialParentPath(input.publicPath);
}

/** Checks signed graph identities against stable material source keys. */
function hasCoherentMaterialGraph(input: {
  readonly graph: LearningGraphIdentity;
  readonly appLocale: typeof AppLocaleSchema.Type;
  readonly materialKey: string;
  readonly sectionKey: string;
}) {
  const identity = input.materialKey.slice("lesson.".length);
  const separator = identity.indexOf(".");
  const domain = identity.slice(0, separator);
  const topic = identity.slice(separator + 1);
  const lens = `material:lesson:${domain}`;
  const object = `material-section:${domain}:${topic}:${input.sectionKey}`;
  return (
    input.graph.alignmentId === `alignment:${lens}:${object}` &&
    input.graph.assetId === `asset:${input.appLocale}:${lens}:${object}` &&
    input.graph.conceptId === `concept:${lens}:${topic}` &&
    input.graph.learningObjectId === `lo:${object}` &&
    input.graph.lensId === `lens:${lens}`
  );
}

/** Public material bodies use the same locale for routes and artifacts. */
function hasCoherentMaterialLocales(input: {
  readonly appLocale: string;
  readonly artifactLocale: string;
}) {
  return input.appLocale === input.artifactLocale;
}

/** Checks one signed material route against its locale-owned namespace. */
function hasCoherentMaterialNamespace(input: {
  readonly appLocale: AppLocale;
  readonly publicPath: string;
}) {
  return input.publicPath.startsWith(
    `${materialPublicNamespace(input.appLocale)}/`
  );
}

/**
 * Checks that every former path stays in the lesson's own locale namespace and
 * never names the lesson itself, so a redirect never leaves its locale or loops.
 */
function hasCoherentFormerPaths(input: {
  readonly appLocale: AppLocale;
  readonly formerPaths?: readonly string[];
  readonly publicPath: string;
}) {
  const namespace = `${materialPublicNamespace(input.appLocale)}/`;
  return Arr.every(
    input.formerPaths ?? [],
    (path) => path !== input.publicPath && path.startsWith(namespace)
  );
}

const coherentFormerPaths = Schema.makeFilter(hasCoherentFormerPaths, {
  message:
    "Expected former material paths in the lesson's own namespace, apart from its public path.",
});

/** Non-authored material route fields preserved from Nakafa's registry. */
export const MaterialLessonRouteSchema = Schema.Struct({
  ...MaterialLessonRouteFields,
  topicTitle: Schema.String,
}).pipe(
  Schema.check(
    Schema.makeFilter(hasCoherentMaterialLocales, {
      message: "Expected public material route and artifact locales to match.",
    })
  ),
  Schema.check(
    Schema.makeFilter(hasCoherentMaterialNamespace, {
      message:
        "Expected the material public path to use its locale-owned namespace.",
    })
  ),
  Schema.check(coherentFormerPaths),
  Schema.check(
    Schema.makeFilter(hasCoherentMaterialGraph, {
      message:
        "Expected material graph identities to match its stable source keys.",
    })
  )
);
export type MaterialLessonRoute = typeof MaterialLessonRouteSchema.Type;

/** Canonical route read model for one published material lesson body. */
export const MaterialLessonProjectionSchema = Schema.Struct({
  ...MaterialLessonProjectionFields,
  topicTitle: Schema.String,
}).pipe(
  Schema.check(
    Schema.makeFilter(hasCoherentMaterialLocales, {
      message: "Expected public material route and artifact locales to match.",
    })
  ),
  Schema.check(
    Schema.makeFilter(hasCoherentParentPath, {
      message:
        "Expected the material parent path to match the lesson public path.",
    })
  ),
  Schema.check(
    Schema.makeFilter(hasCoherentMaterialNamespace, {
      message:
        "Expected the material public path to use its locale-owned namespace.",
    })
  ),
  Schema.check(coherentFormerPaths),
  Schema.check(
    Schema.makeFilter(hasCoherentMaterialGraph, {
      message:
        "Expected material graph identities to match its stable source keys.",
    })
  )
);
export type MaterialLessonProjection =
  typeof MaterialLessonProjectionSchema.Type;

/** Combines registry-owned routing with metadata decoded from authored MDX. */
export function makeMaterialLessonProjection(
  route: MaterialLessonRoute,
  metadata: MaterialMetadata
) {
  const parentPath = materialParentPath(route.publicPath);
  return MaterialLessonProjectionSchema.make({
    ...route,
    kind: "subject-lesson",
    metadata,
    parentPath: PublicPathSchema.make(parentPath),
    sitemap: true,
  });
}

/** Serializes one material projection with stable signed field order. */
export function canonicalizeMaterialProjection(
  projection: MaterialLessonProjection
) {
  const metadata = {
    authors: Arr.map(projection.metadata.authors, ({ name }) => ({ name })),
    ...(projection.metadata.dateModified === undefined
      ? {}
      : { dateModified: projection.metadata.dateModified }),
    datePublished: projection.metadata.datePublished,
    ...(projection.metadata.description === undefined
      ? {}
      : { description: projection.metadata.description }),
    ...(projection.metadata.searchTitle === undefined
      ? {}
      : { searchTitle: projection.metadata.searchTitle }),
    ...(projection.metadata.subject === undefined
      ? {}
      : { subject: projection.metadata.subject }),
    title: projection.metadata.title,
  };
  return encodeJsonText({
    appLocale: projection.appLocale,
    artifactLocale: projection.artifactLocale,
    contentKey: projection.contentKey,
    ...(projection.evidenceUrls === undefined
      ? {}
      : { evidenceUrls: projection.evidenceUrls }),
    ...(projection.formerPaths === undefined
      ? {}
      : { formerPaths: projection.formerPaths }),
    graph: canonicalizeLearningGraphIdentity(projection.graph),
    kind: projection.kind,
    materialKey: projection.materialKey,
    metadata,
    order: projection.order,
    parentPath: projection.parentPath,
    publicPath: projection.publicPath,
    sectionKey: projection.sectionKey,
    sitemap: projection.sitemap,
    topicTitle: projection.topicTitle,
  });
}
