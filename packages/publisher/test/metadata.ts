import type {
  ContentSourceInspection,
  ContentSourceInspectionError,
} from "@nakafa/aksara-compiler/inspect";
import { inspectContentSource } from "@nakafa/aksara-compiler/inspect";
import type { CompileDocumentSource } from "@nakafa/aksara-contracts/content";
import { RENDERER_DOMAINS } from "@nakafa/aksara-contracts/renderer/domain";
import { createRendererManifest } from "@nakafa/aksara-contracts/renderer/manifest";
import { Effect, Path } from "effect";
import { makeCompileSource } from "#publisher/compilation";
import { testRendererDomains } from "#test/renderer";

/** Resolves the repository checkout that holds the authored corpus. */
export const authoredCheckoutRoot = Effect.gen(function* () {
  const path = yield* Path.Path;
  return path.resolve(import.meta.dirname, "..", "..", "..");
});

/** Keeps the leading static metadata export, the only part metadata decoding reads. */
function metadataExport(rawMdx: string) {
  const end = rawMdx.indexOf("\n};\n");
  return end === -1 ? rawMdx : rawMdx.slice(0, end + 4);
}

/** Why one document's metadata could not be inspected. */
type MetadataInspectionError =
  | ContentSourceInspectionError
  | Effect.Error<ReturnType<typeof createRendererManifest>>;

/**
 * Inspects one authored document's metadata export alone, as the compiler
 * inspects a source before publication, to read its metadata. That export renders no component, so a minimal
 * renderer manifest admits it in every domain.
 */
export const inspectMetadata = Effect.fn("PublisherTest.inspectMetadata")(
  function* (
    source: Pick<
      CompileDocumentSource,
      "rawMdx" | "rendererDomain" | "sourcePath"
    > & {
      readonly route: Pick<
        CompileDocumentSource,
        "artifactLocale" | "contentKey"
      >;
    }
  ): Effect.fn.Return<ContentSourceInspection, MetadataInspectionError> {
    const rendererManifest = yield* createRendererManifest({
      base: ["BlockMath"],
      domains: testRendererDomains({}),
      publishedDomains: RENDERER_DOMAINS,
    });
    return yield* inspectContentSource({
      ...makeCompileSource(
        { ...source, rawMdx: metadataExport(source.rawMdx) },
        source.route
      ),
      rendererManifest,
    });
  }
);
