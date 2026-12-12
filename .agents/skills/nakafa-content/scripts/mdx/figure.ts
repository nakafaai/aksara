import { Array as Arr, Option } from "effect";
import type { MdxNode } from "#nakafa-content/mdx/parse";
import { visitMdxNodes } from "#nakafa-content/mdx/parse";
import { expectShape } from "#nakafa-content/mdx/shape";

/** Matches the top-level metadata export block of an MDX document. */
const METADATA_EXPORT_PATTERN = /^\s*export\s+const\s+metadata\s*=/u;

/** One version of a document: its source and the tree parsed from it. */
interface DocumentVersion {
  readonly source: string;
  readonly tree: MdxNode;
}

/** Cuts the given non-overlapping forward offset ranges from source text. */
function cutRanges(
  source: string,
  ranges: readonly (readonly [start: number, end: number])[]
): string {
  const cut = Arr.reduce(ranges, { at: 0, text: "" }, (kept, [start, end]) => ({
    at: end,
    text: kept.text + source.slice(kept.at, start),
  }));
  return cut.text + source.slice(cut.at);
}

/**
 * The source of one document with the scene data of every MathVisual cut out:
 * the whole `scene` attribute of each MathVisual element. A title, a
 * description, a label or a footer is text the learner reads, so it stays.
 */
export function withoutSceneData({ source, tree }: DocumentVersion): string {
  const ranges: (readonly [start: number, end: number])[] = [];
  visitMdxNodes(tree, (node) => {
    if (node.name !== "MathVisual") {
      return;
    }
    expectShape(node.attributes);
    for (const attribute of node.attributes) {
      const start = attribute.position?.start?.offset;
      const end = attribute.position?.end?.offset;
      expectShape(start !== undefined && end !== undefined);
      if (attribute.name === "scene") {
        ranges.push([start, end]);
      }
    }
  });
  // The parser visits elements in document order, so the ranges run forward.
  return cutRanges(source, ranges);
}

/**
 * The source of one document with its top-level `export const metadata = ...`
 * block cut out, keeping every heading, sentence, formula, and visual intact.
 */
export function withoutMetadataExport({
  source,
  tree,
}: DocumentVersion): string {
  expectShape(tree.children);
  const ranges = Arr.getSomes(
    Arr.map(tree.children, (child) => {
      if (child.type !== "mdxjsEsm") {
        return Option.none<readonly [start: number, end: number]>();
      }
      const start = child.position?.start?.offset;
      const end = child.position?.end?.offset;
      expectShape(start !== undefined && end !== undefined);
      return METADATA_EXPORT_PATTERN.test(source.slice(start, end))
        ? Option.some([start, end] as const)
        : Option.none<readonly [start: number, end: number]>();
    })
  );
  return cutRanges(source, ranges);
}

/**
 * Whether a change to one document only corrects its figures (D26): both
 * versions read the same once every MathVisual's scene data is left out, so
 * the change moved a frame, an object or a view and nothing the learner
 * reads.
 */
export function correctsFiguresOnly(
  base: DocumentVersion,
  head: DocumentVersion
): boolean {
  return withoutSceneData(base) === withoutSceneData(head);
}

/**
 * Whether a change to one document only edits its `export const metadata`
 * block, leaving every heading, paragraph, formula, and visual untouched.
 */
export function correctsMetadataOnly(
  base: DocumentVersion,
  head: DocumentVersion
): boolean {
  return withoutMetadataExport(base) === withoutMetadataExport(head);
}

/**
 * Whether a change to one document leaves its prose, headings, and visual
 * structure untouched: either a figure-only scene correction (D26) or a
 * metadata-only SEO edit (`export const metadata`). Any edit to body text,
 * headings, formulas, or visual wording makes it a revision.
 */
export function isNonRevisionEdit(
  base: DocumentVersion,
  head: DocumentVersion
): boolean {
  return correctsFiguresOnly(base, head) || correctsMetadataOnly(base, head);
}
