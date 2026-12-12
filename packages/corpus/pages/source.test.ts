import { NodeServices } from "@effect/platform-node";
import { expect, layer } from "@effect/vitest";
import {
  ActiveAppLocaleListSchema,
  ActiveAppLocaleSchema,
} from "@nakafa/aksara-contracts/locale";
import {
  Array as Arr,
  Effect,
  FileSystem,
  HashMap,
  Option,
  Path,
  PlatformError,
} from "effect";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { decodePageRegistry } from "#corpus/pages/registry";
import {
  decodePageSources,
  NAKAFA_AGENT_IMPLEMENTATION_SHA,
  readPageDocument,
} from "#corpus/pages/source";
import { pageSource } from "#corpus/test/page";

const englishIndonesianLocales = ActiveAppLocaleListSchema.make([
  ActiveAppLocaleSchema.make("en"),
  ActiveAppLocaleSchema.make("id"),
]);
/** Resolves the corpus root through the platform-neutral path service. */
const resolveCorpusRoot = Effect.map(Path.Path, (path) =>
  path.resolve(import.meta.dirname, "..", "..", "..")
);

/** Decodes the valid page fixture used by document-read assertions. */
const makePageEntry = Effect.fn("CorpusTest.makePageEntry")(function* () {
  const [entry] = yield* decodePageRegistry(
    [pageSource()],
    englishIndonesianLocales
  );
  if (entry === undefined) {
    return yield* Effect.die("Expected one active public page entry.");
  }
  return entry;
});

const markdown = unified().use(remarkParse).use(remarkGfm).freeze();

/**
 * The top-level Markdown blocks of one page in order, each named by its type,
 * and a heading by its depth as well.
 */
function blockKinds(rawMdx: string) {
  return Arr.map(markdown.parse(rawMdx).children, (block) =>
    block.type === "heading" ? `heading ${block.depth}` : block.type
  );
}

/** Provides one deterministic reviewed page body through Effect Platform. */
function fileLayer(source: string | undefined) {
  return FileSystem.layerNoop({
    readFileString: (path) => {
      if (source !== undefined) {
        return Effect.succeed(source);
      }
      return Effect.fail(
        PlatformError.systemError({
          _tag: "NotFound",
          method: "readFileString",
          module: "FileSystem",
          pathOrDescriptor: path,
        })
      );
    },
  });
}

layer(Path.layer)("public page source", (it) => {
  it.effect(
    "composes every reviewed page family and decodes injected catalogs",
    () =>
      Effect.gen(function* () {
        const defaults = yield* decodePageSources();
        const injected = yield* decodePageSources([pageSource()]);

        expect(Arr.map(defaults, ({ pageKey }) => pageKey)).toEqual([
          "about",
          "data-processing-agreement",
          "developers",
          "imprint",
          "privacy-policy",
          "security-policy",
          "terms-of-service",
          "features-3d-labs",
          "features-ai-tutor",
          "features-curriculum",
          "features-for-parents",
          "features-practice",
          "features-tryout",
          "school-classroom",
          "school-exams",
          "school-insight",
          "school-parents",
          "school-reports",
          "school-security",
          "nakafa-school-vs-google-classroom",
          "nakafa-school-vs-quizizz",
          "nakafa-vs-brilliant",
          "nakafa-vs-cerebrum",
          "nakafa-vs-colearn",
          "nakafa-vs-khan-academy",
          "nakafa-vs-pahamify",
          "nakafa-vs-quipper",
          "nakafa-vs-ruangguru",
        ]);
        expect(injected).toEqual([pageSource()]);
      })
  );

  it.effect("maps one invalid injected catalog to a typed failure", () =>
    Effect.gen(function* () {
      const error = yield* decodePageSources(null).pipe(Effect.flip);

      expect(error._tag).toBe("PageCatalogError");
    })
  );

  it.effect("reads one registry-owned body byte-exactly", () =>
    Effect.gen(function* () {
      const corpusRoot = yield* resolveCorpusRoot;
      const entry = yield* makePageEntry();
      const document = yield* readPageDocument(corpusRoot, entry).pipe(
        Effect.provide(fileLayer("# Privacy Policy\n"))
      );

      expect(document).toMatchObject({
        rawMdx: "# Privacy Policy\n",
        route: entry.route,
        sourcePath: entry.sourcePath,
      });
      expect(document).not.toHaveProperty("sourceRoot");
    })
  );

  it.effect("maps one missing reviewed body to a typed read failure", () =>
    Effect.gen(function* () {
      const corpusRoot = yield* resolveCorpusRoot;
      const entry = yield* makePageEntry();
      const error = yield* readPageDocument(corpusRoot, entry).pipe(
        Effect.provide(fileLayer(undefined)),
        Effect.flip
      );

      expect(error).toMatchObject({
        _tag: "PageReadError",
        sourcePath: entry.sourcePath,
      });
    })
  );

  it.effect(
    "keeps every developer locale complete and on the shared CodeBlock contract",
    () =>
      Effect.gen(function* () {
        const corpusRoot = yield* resolveCorpusRoot;
        const entries = yield* decodePageRegistry().pipe(
          Effect.map((registry) =>
            Arr.filter(registry, ({ route }) => route.pageKey === "developers")
          )
        );
        const documents = yield* Effect.forEach(entries, (entry) =>
          readPageDocument(corpusRoot, entry)
        ).pipe(Effect.provide(NodeServices.layer));

        expect(documents).toHaveLength(4);
        for (const { rawMdx } of documents) {
          expect(rawMdx.length).toBeGreaterThan(3000);
          expect(rawMdx.match(/^# /gmu)).toHaveLength(1);
          expect(rawMdx.match(/^## /gmu)).toHaveLength(6);
          expect(rawMdx.match(/<CodeBlock/gu)).toHaveLength(4);
          expect(rawMdx).toContain(NAKAFA_AGENT_IMPLEMENTATION_SHA);
          expect(rawMdx).toContain("https://api.nakafa.com/openapi.json");
          expect(rawMdx).toContain("https://mcp.nakafa.com/mcp");
          expect(rawMdx.match(/Host: mcp\.nakafa\.com/gu)).toHaveLength(2);
          expect(rawMdx).toContain(
            "Accept: application/json, text/event-stream"
          );
          expect(rawMdx).toContain('"method":"server/discover"');
          expect(rawMdx).toContain("Mcp-Method: tools/list");
          expect(rawMdx).toContain("npm install --global @nakafa/cli");
          expect(rawMdx).toContain('filename: "nakafa.sh"');
          expect(rawMdx).not.toContain("https://nakafa.com/mcp");
          expect(rawMdx).not.toContain("Host: nakafa.com");
          expect(rawMdx).not.toContain("nakafa-cli");
        }
        const expectedTitles = HashMap.make(
          ["de", "Entwicklerressourcen"],
          ["en", "Developer Resources"],
          ["id", "Panduan Developer"],
          ["ms", "Sumber untuk Pembangun"]
        );
        for (const { rawMdx, route } of documents) {
          const expectedTitle = expectedTitles.pipe(
            HashMap.get(route.appLocale),
            Option.getOrUndefined
          );
          expect(expectedTitle).toBeDefined();
          expect(rawMdx).toContain(`title: "${expectedTitle}"`);
          expect(rawMdx).toContain(`# ${expectedTitle}`);
        }
      })
  );

  it.effect(
    "keeps every locale of the about page and each legal page in the English block order",
    () =>
      Effect.gen(function* () {
        const corpusRoot = yield* resolveCorpusRoot;
        const registry = yield* decodePageRegistry();
        for (const pageKey of [
          "about",
          "data-processing-agreement",
          "imprint",
          "privacy-policy",
          "security-policy",
          "terms-of-service",
        ]) {
          const documents = yield* Effect.forEach(
            Arr.filter(registry, ({ route }) => route.pageKey === pageKey),
            (entry) => readPageDocument(corpusRoot, entry)
          ).pipe(Effect.provide(NodeServices.layer));
          const locales = Arr.map(documents, ({ route, rawMdx }) => ({
            appLocale: route.appLocale,
            blocks: blockKinds(rawMdx),
          }));
          const english = Arr.findFirst(
            locales,
            ({ appLocale }) => appLocale === "en"
          );
          if (Option.isNone(english)) {
            return yield* Effect.die("Expected an English legal page.");
          }
          expect(locales).toHaveLength(4);
          for (const locale of locales) {
            expect(locale.blocks).toEqual(english.value.blocks);
          }
        }
      })
  );
});
