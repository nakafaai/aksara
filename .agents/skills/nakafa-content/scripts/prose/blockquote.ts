import { Array as Arr, HashSet, Predicate } from "effect";
import type { HeadingFinding } from "#nakafa-content/heading/finding";
import type { MdxNode } from "#nakafa-content/mdx/parse";
import { visitMdxNodes } from "#nakafa-content/mdx/parse";
import { visibleProse } from "#nakafa-content/prose/flow";

const CONTENT_WORD_PATTERN = /[\p{L}\p{N}]{4,}/gu;
const MIN_OVERLAP_WORDS = 5;
const ECHO_OVERLAP_THRESHOLD = 0.6;

/** Checks whether a node contains visible text or inline math. */
function hasVisibleContent(node: MdxNode): boolean {
  if (node.type === "text" && Predicate.isString(node.value)) {
    return node.value.trim().length > 0;
  }
  if (node.name === "InlineMath" || node.name === "BlockMath") {
    return true;
  }
  return (node.children ?? []).some(hasVisibleContent);
}

/** Extracts normalized content words (4+ characters) from one MDX block. */
function contentWordSet(node: MdxNode): HashSet.HashSet<string> {
  const matches = visibleProse(node).toLowerCase().match(CONTENT_WORD_PATTERN);
  return HashSet.fromIterable(matches ?? []);
}

/** Computes content-word overlap ratio between a blockquote and a neighboring paragraph. */
function overlapRatio(
  quoteWords: HashSet.HashSet<string>,
  neighborWords: HashSet.HashSet<string>
): number {
  const smaller = Math.min(
    HashSet.size(quoteWords),
    HashSet.size(neighborWords)
  );
  if (smaller < MIN_OVERLAP_WORDS) {
    return 0;
  }
  const shared = HashSet.intersection(quoteWords, neighborWords).pipe(
    HashSet.size
  );
  return shared / smaller;
}

/** Checks whether an adjacent node is a plain paragraph echoing the blockquote. */
function echoesNeighbor(
  quoteWords: HashSet.HashSet<string>,
  neighbor: MdxNode | undefined
): boolean {
  if (neighbor?.type !== "paragraph") {
    return false;
  }
  return (
    overlapRatio(quoteWords, contentWordSet(neighbor)) >= ECHO_OVERLAP_THRESHOLD
  );
}

/** Checks whether a parsed MDX tree contains at least one authored blockquote. */
export function hasAuthoredBlockquote(tree: MdxNode): boolean {
  let found = false;
  visitMdxNodes(tree, (node) => {
    if (node.type === "blockquote" && hasVisibleContent(node)) {
      found = true;
    }
  });
  return found;
}

/**
 * Requires at least one core blockquote in a lesson or worked try-out answer
 * holding the key concept, intuition, or warning a learner must remember, and
 * rejects blockquotes that mechanically echo an immediately adjacent paragraph.
 */
export function findBlockquoteFindings(tree: MdxNode): HeadingFinding[] {
  const children = tree.children ?? [];
  if (!hasAuthoredBlockquote(tree)) {
    return [
      {
        blocking: true,
        line: 1,
        message:
          "Include at least one blockquote (> ...) holding a key concept, intuition, or warning a learner must remember, stated directly without any prefix label or colon.",
        rule: "missing-blockquote",
      },
    ];
  }
  return Arr.flatMap(children, (node, index): readonly HeadingFinding[] => {
    if (node.type !== "blockquote" || !hasVisibleContent(node)) {
      return [];
    }
    const quoteWords = contentWordSet(node);
    if (
      !(
        echoesNeighbor(quoteWords, children[index - 1]) ||
        echoesNeighbor(quoteWords, children[index + 1])
      )
    ) {
      return [];
    }
    return [
      {
        blocking: true,
        line: node.position?.start?.line ?? 1,
        message:
          "This blockquote repeats the immediately adjacent paragraph. Keep the blockquote for a distinct core takeaway, rule, or warning instead of echoing the neighboring sentence.",
        rule: "redundant-blockquote-echo",
      },
    ];
  });
}
