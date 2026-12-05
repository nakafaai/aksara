import { compile } from "@mdx-js/mdx";
import type { CompileDocumentRequest } from "@nakafa/aksara-contracts/content";
import {
  AKSARA_COMPILER_VERSION,
  CompiledContentPayloadSchema,
  canonicalizeCompiledContentPayload,
  decodeCompileDocumentRequest,
  MDX_COMPILER_VERSION,
} from "@nakafa/aksara-contracts/content";
import { hashText } from "@nakafa/aksara-contracts/hash/text";
import type { ContentKey } from "@nakafa/aksara-contracts/ids";
import {
  MAX_CANONICAL_PAYLOAD_BYTES,
  MAX_CONTENT_TREE_BYTES,
  MAX_PLAIN_TEXT_BYTES,
  MAX_RAW_MDX_BYTES,
} from "@nakafa/aksara-contracts/limits";
import type { RendererComponentName } from "@nakafa/aksara-contracts/renderer/component";
import { selectRendererDomainCapability } from "@nakafa/aksara-contracts/renderer/contract";
import { validateRendererManifestHash } from "@nakafa/aksara-contracts/renderer/manifest";
import { canonicalizeContentTree } from "@nakafa/aksara-contracts/tree";
import {
  Array as Arr,
  Effect,
  HashSet,
  MutableHashSet,
  Option,
  Order,
  Predicate,
} from "effect";
import type { Program } from "estree-jsx";
import { visit } from "estree-util-visit";
import type { Nodes, Root } from "mdast";
import { toString as mdastToString } from "mdast-util-to-string";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import type { Plugin } from "unified";
import {
  createCompilerConfigHash,
  MDX_PROVIDER_SOURCE,
} from "#compiler/config";
import {
  ContentByteLimitExceededError,
  MdxCompilationError,
  RendererComponentMissingError,
} from "#compiler/errors";
import {
  createMetadataCollector,
  extractMetadata,
  validateMetadata,
} from "#compiler/metadata";
import { createSourcePolicy } from "#compiler/policy/source";
import { checkTreeVisuals } from "#compiler/tree/catalog";
import { evaluateContentTree } from "#compiler/tree/evaluate";
import { checkMarketingTree } from "#compiler/tree/marketing";

type CompileRequestError =
  | Effect.Error<ReturnType<typeof decodeCompileDocumentRequest>>
  | Effect.Error<ReturnType<typeof validateRendererManifestHash>>;

/** The blocks whose children are one run of inline text. */
const TEXT_BLOCKS: readonly string[] = ["heading", "paragraph", "tableCell"];

/** Reads the text of each block under a node, in document order. */
function readBlockTexts(node: Nodes): readonly string[] {
  if (!("children" in node) || Arr.contains(TEXT_BLOCKS, node.type)) {
    return Arr.filter([mdastToString(node)], (text) => text.length > 0);
  }
  return Arr.flatMap(node.children, readBlockTexts);
}

/**
 * Captures the searchable plain-text projection from the parsed MDX tree, one
 * block to a line, so a heading never runs into the paragraph after it.
 */
function capturePlainText(
  setPlainText: (value: string) => void
): Plugin<[], Root> {
  return () => (tree) => {
    setPlainText(Arr.join(readBlockTexts(tree), "\n"));
  };
}

/** Enforces one compiler-owned UTF-8 field ceiling with a typed failure. */
export function enforceContentByteLimit(
  contentKey: ContentKey,
  field: "rawMdx" | "contentTree" | "plainText" | "canonicalPayload",
  value: string,
  maxBytes: number
) {
  const actualBytes = new TextEncoder().encode(value).byteLength;
  if (actualBytes <= maxBytes) {
    return Effect.succeed(actualBytes);
  }
  return Effect.fail(
    new ContentByteLimitExceededError({
      actualBytes,
      contentKey,
      field,
      maxBytes,
    })
  );
}

/** Captures custom component dependencies emitted as missing references. */
function captureRequiredComponents(
  names: MutableHashSet.MutableHashSet<string>
): Plugin<[], Program> {
  return () => (tree) => {
    visit(tree, (node) => {
      if (node.type !== "CallExpression") {
        return;
      }
      if (
        node.callee.type !== "Identifier" ||
        node.callee.name !== "_missingMdxReference"
      ) {
        return;
      }
      const [name] = node.arguments;
      if (name?.type === "Literal" && Predicate.isString(name.value)) {
        MutableHashSet.add(names, name.value);
      }
    });
  };
}

/** Resolves referenced component names to current renderer names. */
function selectRendererRequirements(
  contentKey: ContentKey,
  names: Iterable<string>,
  components: readonly RendererComponentName[]
) {
  return Effect.forEach(Arr.sort([...names], Order.String), (componentName) => {
    const selected = Arr.findFirst(
      components,
      (name) => name === componentName
    );
    if (Option.isNone(selected)) {
      return Effect.fail(
        new RendererComponentMissingError({ componentName, contentKey })
      );
    }
    return Effect.succeed<RendererComponentName>(selected.value);
  });
}

/** Strictly decodes one request and authenticates its renderer manifest. */
export const validateCompileRequest: (
  input: unknown
) => Effect.Effect<CompileDocumentRequest, CompileRequestError> = Effect.fn(
  "AksaraCompiler.validateCompileRequest"
)((input: unknown) =>
  decodeCompileDocumentRequest(input).pipe(
    Effect.tap((request) =>
      validateRendererManifestHash(request.rendererManifest)
    )
  )
);

/** Compiles one authenticated renderer request without executing its output. */
export const compileValidatedContent = Effect.fn(
  "AksaraCompiler.compileValidatedContent"
)(function* (request: CompileDocumentRequest) {
  const domain = yield* selectRendererDomainCapability(
    request.rendererManifest,
    request.rendererDomain
  );
  const components = [...request.rendererManifest.base, ...domain.components];
  const allowedComponents = HashSet.fromIterable(components);
  const sourcePolicy = createSourcePolicy(
    request.contentKey,
    request.sourcePath,
    allowedComponents
  );
  const requiredComponentNames = MutableHashSet.empty<string>();
  const metadataCollector = createMetadataCollector();
  let plainText = "";

  yield* enforceContentByteLimit(
    request.contentKey,
    "rawMdx",
    request.rawMdx,
    MAX_RAW_MDX_BYTES
  );
  const file = yield* Effect.tryPromise({
    catch: (cause) =>
      new MdxCompilationError({
        cause,
        contentKey: request.contentKey,
        message: String(cause),
      }),
    try: () =>
      compile(request.rawMdx, {
        development: false,
        format: "mdx",
        outputFormat: "function-body",
        providerImportSource: MDX_PROVIDER_SOURCE,
        recmaPlugins: [captureRequiredComponents(requiredComponentNames)],
        remarkPlugins: [
          extractMetadata(metadataCollector),
          ...sourcePolicy.remarkPlugins,
          capturePlainText((value) => {
            plainText = value;
          }),
          remarkGfm,
          [remarkMath, { singleDollarTextMath: false }],
        ],
      }),
  });
  const metadata = yield* validateMetadata(
    request.contentKey,
    metadataCollector
  );

  yield* sourcePolicy.validate();

  const requiredComponents = yield* selectRendererRequirements(
    request.contentKey,
    requiredComponentNames,
    components
  );
  const contentTree = yield* evaluateContentTree({
    compiledCode: String(file),
    componentNames: components,
    contentKey: request.contentKey,
    sourcePath: request.sourcePath,
  });
  yield* checkTreeVisuals(contentTree, {
    contentKey: request.contentKey,
    sourcePath: request.sourcePath,
  });
  yield* checkMarketingTree(contentTree, {
    contentKey: request.contentKey,
    metadata,
    rendererDomain: request.rendererDomain,
    sourcePath: request.sourcePath,
  });
  yield* enforceContentByteLimit(
    request.contentKey,
    "contentTree",
    canonicalizeContentTree(contentTree),
    MAX_CONTENT_TREE_BYTES
  );
  yield* enforceContentByteLimit(
    request.contentKey,
    "plainText",
    plainText,
    MAX_PLAIN_TEXT_BYTES
  );
  const payload = CompiledContentPayloadSchema.make({
    artifactLocale: request.artifactLocale,
    compilerConfigHash: yield* createCompilerConfigHash(
      request.rendererManifest,
      request.rendererDomain
    ),
    compilerVersion: AKSARA_COMPILER_VERSION,
    contentKey: request.contentKey,
    contentTree,
    format: "content-tree",
    mdxCompilerVersion: MDX_COMPILER_VERSION,
    plainText,
    rawMdx: request.rawMdx,
    rendererDomain: request.rendererDomain,
    requiredComponents,
    sourceHash: yield* hashText(request.rawMdx),
  });
  yield* enforceContentByteLimit(
    request.contentKey,
    "canonicalPayload",
    canonicalizeCompiledContentPayload(payload),
    MAX_CANONICAL_PAYLOAD_BYTES
  );
  return { metadata, payload };
});
