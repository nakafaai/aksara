import { FIGURE_NAMES } from "@nakafa/aksara-contracts/visual/catalog";
import { HashSet, Predicate } from "effect";
import { issueAtOffset } from "#nakafa-content/math/finding";
import type { EstreeNode, MdxNode } from "#nakafa-content/mdx/parse";
import {
  estreeChildren,
  jsxComponentName,
  visitMdxNodes,
  walkEstreeDeep,
} from "#nakafa-content/mdx/parse";
import { expectShape } from "#nakafa-content/mdx/shape";
import type { LessonVoiceIssue } from "#nakafa-content/voice/types";

/** Every Visual Catalog figure: each one renders inside a `VisualCard`. */
const CATALOG_VISUALS = HashSet.fromIterable(FIGURE_NAMES);

/** The source offset of an ESTree JSX attribute named `footer`, when one is passed. */
function estreeFooterOffset(element: EstreeNode): number | undefined {
  const [opening] = estreeChildren(element.openingElement);
  expectShape(opening !== undefined);
  for (const attribute of estreeChildren(opening.attributes)) {
    if (attribute.type !== "JSXAttribute") {
      continue;
    }
    const [name] = estreeChildren(attribute.name);
    if (name?.name === "footer") {
      expectShape(attribute.start !== undefined);
      return attribute.start;
    }
  }
  return undefined;
}

/**
 * Finds every Visual Catalog figure that passes a `footer` prop, written
 * directly or inside an expression. Nakafa renders no plain-text card footer:
 * what to look for belongs in the card's description, and a readout belongs
 * to the one structured key-value or tabular band the component owns.
 */
export function findVisualFooters(
  source: string,
  tree: MdxNode
): LessonVoiceIssue[] {
  const issues: LessonVoiceIssue[] = [];
  visitMdxNodes(tree, (node) => {
    if (
      (node.type === "mdxJsxFlowElement" ||
        node.type === "mdxJsxTextElement") &&
      Predicate.isString(node.name) &&
      HashSet.has(CATALOG_VISUALS, node.name)
    ) {
      expectShape(node.attributes !== undefined);
      for (const attribute of node.attributes) {
        if (attribute.name === "footer") {
          const offset = attribute.position?.start?.offset;
          expectShape(offset !== undefined);
          issues.push(issueAtOffset(source, offset, "banned-visual-footer"));
        }
      }
      return;
    }
    if (
      (node.type === "mdxFlowExpression" ||
        node.type === "mdxTextExpression") &&
      node.data?.estree !== undefined
    ) {
      walkEstreeDeep(node.data.estree, (inner) => {
        if (inner.type !== "JSXElement") {
          return;
        }
        const name = jsxComponentName(inner);
        if (name === undefined || !HashSet.has(CATALOG_VISUALS, name)) {
          return;
        }
        const offset = estreeFooterOffset(inner);
        if (offset !== undefined) {
          issues.push(issueAtOffset(source, offset, "banned-visual-footer"));
        }
      });
    }
  });
  return issues;
}
