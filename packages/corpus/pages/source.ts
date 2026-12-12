import {
  CorpusSourcePathSchema,
  GitCommitShaSchema,
} from "@nakafa/aksara-contracts/ids";
import { Effect, FileSystem, Path, Schema } from "effect";
import { marketingPageSources } from "#corpus/pages/marketing";
import type { PageEntry } from "#corpus/pages/registry";
import type { PageSourceInput } from "#corpus/pages/schema";
import { definePageSource, PageSourceSchema } from "#corpus/pages/schema";

/** Reviewed Nakafa implementation that must be live before developer publication. */
export const NAKAFA_AGENT_IMPLEMENTATION_SHA = GitCommitShaSchema.make(
  "927d7f681a43acb205d8abcbd63101a8ecd31b41"
);

/** Stable source-owned identity of Nakafa's public developer page. */
const DEVELOPER_PAGE_KEY = "developers";

const pageSourceInputs: readonly PageSourceInput[] = [
  {
    pageKey: "about",
    publicPaths: {
      de: "ueber-uns",
      en: "about",
      id: "tentang",
      ms: "tentang-kami",
    },
    sourceRoot: "pages/about",
  },
  {
    pageKey: "data-processing-agreement",
    publicPaths: {
      de: "data-processing-agreement",
      en: "data-processing-agreement",
      id: "data-processing-agreement",
      ms: "data-processing-agreement",
    },
    sourceRoot: "pages/data-processing",
  },
  {
    pageKey: DEVELOPER_PAGE_KEY,
    publicPaths: {
      de: "developers",
      en: "developers",
      id: "developers",
      ms: "developers",
    },
    sourceRoot: "pages/developers",
  },
  {
    pageKey: "imprint",
    publicPaths: {
      de: "impressum",
      en: "legal-notice",
      id: "informasi-perusahaan",
      ms: "maklumat-syarikat",
    },
    sourceRoot: "pages/imprint",
  },
  {
    pageKey: "privacy-policy",
    publicPaths: {
      de: "privacy-policy",
      en: "privacy-policy",
      id: "privacy-policy",
      ms: "privacy-policy",
    },
    sourceRoot: "pages/privacy-policy",
  },
  {
    pageKey: "security-policy",
    publicPaths: {
      de: "security-policy",
      en: "security-policy",
      id: "security-policy",
      ms: "security-policy",
    },
    sourceRoot: "pages/security-policy",
  },
  {
    pageKey: "terms-of-service",
    publicPaths: {
      de: "terms-of-service",
      en: "terms-of-service",
      id: "terms-of-service",
      ms: "terms-of-service",
    },
    sourceRoot: "pages/terms",
  },
  ...marketingPageSources,
];

/** An injected public page source catalog failed strict decoding. */
export class PageCatalogError extends Schema.TaggedError<
  PageCatalogError,
  { readonly brand: unique symbol }
>()("PageCatalogError", { cause: Schema.Unknown }) {}

/** Composes every reviewed source program into one public page catalog. */
export const decodePageSources = Effect.fn("AksaraCorpus.decodePageSources")(
  function* (input?: unknown) {
    if (input !== undefined) {
      return yield* Schema.decodeUnknownEffect(Schema.Array(PageSourceSchema))(
        input,
        { onExcessProperty: "error" }
      ).pipe(Effect.mapError((cause) => new PageCatalogError({ cause })));
    }

    return yield* Effect.forEach(pageSourceInputs, definePageSource);
  }
);

/** Reading one reviewed public page body failed through Effect Platform. */
export class PageReadError extends Schema.TaggedError<
  PageReadError,
  { readonly brand: unique symbol }
>()("PageReadError", {
  cause: Schema.Unknown,
  sourcePath: CorpusSourcePathSchema,
}) {}

/** The authored MDX body that a public page document adds to its registry entry. */
const PageDocumentBodySchema = Schema.Struct({ rawMdx: Schema.String });

/** Complete authored public page document passed to release preparation. */
export type PageDocumentSource = Omit<PageEntry, "sourceRoot"> &
  typeof PageDocumentBodySchema.Type;

/** Reads one registry-owned public page without escaping the checkout root. */
export const readPageDocument = Effect.fn("AksaraCorpus.readPageDocument")(
  function* (corpusRoot: string, entry: PageEntry) {
    const fileSystem = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const absolutePath = path.join(corpusRoot, entry.sourcePath);
    const rawMdx = yield* fileSystem
      .readFileString(absolutePath, "utf8")
      .pipe(
        Effect.mapError(
          (cause) => new PageReadError({ cause, sourcePath: entry.sourcePath })
        )
      );
    const { sourceRoot: _sourceRoot, ...document } = entry;
    return {
      ...document,
      rawMdx,
    } satisfies PageDocumentSource;
  }
);
