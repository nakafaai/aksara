import type {
  BlockNode,
  ListItemNode,
  ParagraphNode,
  TableCellNode,
  TableRowNode,
} from "@nakafa/aksara-contracts/assessment/document";
import type {
  ContentTreeChild,
  ContentTreeElement,
} from "@nakafa/aksara-contracts/tree";
import { Array as Arr, Effect, Option, Predicate } from "effect";
import type { BlockSite } from "#compiler/assessment/error";
import { sourceError } from "#compiler/assessment/error";
import { blockField, FIELD_COMPONENT } from "#compiler/assessment/field";
import { figureComponent, figureNode } from "#compiler/assessment/figure";
import { inlineContent } from "#compiler/assessment/inline";
import {
  codeBlockNode,
  mathBlockNode,
  mathContainerNode,
} from "#compiler/assessment/math";

type BlockError = ReturnType<typeof sourceError>;

/** Elements that sit inside a line of text; any other element is a block. */
const INLINE_ELEMENTS = [
  "Highlight",
  "InlineMath",
  "a",
  "br",
  "code",
  "em",
  "strong",
  "sub",
  "sup",
];

/** Authored heading elements and the document level each one is. */
const HEADING_LEVELS = { h1: 1, h2: 2, h3: 3 } as const;

/** Headings deeper than a document holds. */
const DEEP_HEADING_PATTERN = /^h[4-6]$/u;

/** Checks whether a child belongs inside a line of text. */
function isInline(child: ContentTreeChild) {
  return Predicate.isString(child) || Arr.contains(INLINE_ELEMENTS, child.name);
}

/** Checks whether a child is text that holds nothing but space. */
function isBlank(child: ContentTreeChild) {
  return Predicate.isString(child) && child.trim().length === 0;
}

/** Builds one paragraph, leaving out the content of an empty one. */
function paragraph(content: Effect.Success<ReturnType<typeof inlineContent>>) {
  return Arr.isReadonlyArrayNonEmpty(content)
    ? ({ content, type: "paragraph" } satisfies ParagraphNode)
    : ({ type: "paragraph" } satisfies ParagraphNode);
}

/**
 * Splits children into runs: each run of inline children is one paragraph,
 * and each other child stands alone. Space between blocks is left out.
 */
function runsOf(children: readonly ContentTreeChild[]) {
  return Arr.reduce(
    children,
    Arr.empty<readonly ContentTreeChild[]>(),
    (runs, child) => {
      const last = Arr.last(runs);
      if (
        isInline(child) &&
        Option.isSome(last) &&
        Arr.every(last.value, isInline)
      ) {
        return Arr.append(
          Arr.dropRight(runs, 1),
          Arr.append(last.value, child)
        );
      }
      return Arr.append(runs, [child]);
    }
  );
}

/** Converts one run: a paragraph of inline children, or one block element. */
function blocksOfRun(
  run: readonly ContentTreeChild[],
  site: BlockSite
): Effect.Effect<readonly BlockNode[], BlockError> {
  const [first] = run;
  if (first === undefined || Arr.every(run, isBlank)) {
    return Effect.succeed([]);
  }
  if (Predicate.isString(first) || Arr.every(run, isInline)) {
    return Effect.map(inlineContent(run, site), (content) =>
      Arr.isReadonlyArrayNonEmpty(content) ? [paragraph(content)] : []
    );
  }
  return blockElement(first, site);
}

/** Tells whether two bare formulas sit side by side instead of in one MathContainer. */
function stacksBareMath(blocks: readonly BlockNode[]) {
  return Arr.some(
    Arr.zip(blocks, Arr.drop(blocks, 1)),
    ([left, right]) => left.type === "mathBlock" && right.type === "mathBlock"
  );
}

/**
 * Converts the children of an element into the blocks of a document, refusing
 * two bare formulas side by side: a stack of formulas is one MathContainer, so
 * a renderer never has to group them.
 */
export function blockChildren(
  children: readonly ContentTreeChild[],
  site: BlockSite
): Effect.Effect<readonly BlockNode[], BlockError> {
  return Effect.forEach(runsOf(children), (run) => blocksOfRun(run, site)).pipe(
    Effect.map(Arr.flatten),
    Effect.filterOrFail(
      (blocks) => !stacksBareMath(blocks),
      () => sourceError(site, "BlockMath", "stack")
    )
  );
}

/** The failure of a list, table, row, or quote that holds nothing. */
function emptyError(element: ContentTreeElement, site: BlockSite) {
  return () => sourceError(site, element.name, "document");
}

/** Returns the element children of one element, leaving out the space between them. */
function elementChildren(element: ContentTreeElement) {
  return Arr.filter(
    element.children,
    (child): child is ContentTreeElement => !Predicate.isString(child)
  );
}

/** Converts one list item: it opens with a paragraph, then holds any blocks. */
function listItem(
  element: ContentTreeElement,
  site: BlockSite
): Effect.Effect<ListItemNode, BlockError> {
  return Effect.map(blockChildren(element.children, site), (blocks) => {
    const [first, ...rest] = blocks;
    if (first?.type === "paragraph") {
      return { content: [first, ...rest], type: "listItem" };
    }
    return { content: [{ type: "paragraph" }, ...blocks], type: "listItem" };
  });
}

/** Converts the items of one list, refusing a list without one. */
function listItems(
  element: ContentTreeElement,
  site: BlockSite
): Effect.Effect<readonly [ListItemNode, ...ListItemNode[]], BlockError> {
  return Effect.forEach(elementChildren(element), (item) =>
    item.name === "li"
      ? listItem(item, site)
      : Effect.fail(sourceError(site, item.name, "placement"))
  ).pipe(Effect.filterOrFail(Arr.isArrayNonEmpty, emptyError(element, site)));
}

/** Reads the first number of an ordered list, one unless the author set it. */
function listStart(element: ContentTreeElement) {
  const start = Number(element.props.start);
  return Number.isInteger(start) && start > 0 ? start : 1;
}

/**
 * Converts one cell of a Markdown table row, a `th` or a `td`, as GFM writes
 * every cell: its inline content is one paragraph.
 */
function tableCell(
  element: ContentTreeElement,
  site: BlockSite
): Effect.Effect<TableCellNode, BlockError> {
  const type = element.name === "th" ? "tableHeader" : "tableCell";
  return Effect.map(inlineContent(element.children, site), (content) => ({
    attrs: { colspan: 1, rowspan: 1 },
    content: [paragraph(content)],
    type,
  }));
}

/** Converts one table row, refusing a row without a cell. */
function tableRow(
  element: ContentTreeElement,
  site: BlockSite
): Effect.Effect<TableRowNode, BlockError> {
  return Effect.forEach(elementChildren(element), (cell) =>
    tableCell(cell, site)
  ).pipe(
    Effect.filterOrFail(Arr.isArrayNonEmpty, emptyError(element, site)),
    Effect.map((cells) => ({ content: cells, type: "tableRow" }))
  );
}

/**
 * Converts a table: its rows in order. A Markdown document writes them inside
 * its head and body, as GFM does; a label writes them directly.
 */
function table(
  element: ContentTreeElement,
  site: BlockSite
): Effect.Effect<BlockNode, BlockError> {
  const rows = Arr.flatMap(elementChildren(element), (section) =>
    section.name === "tr" ? [section] : elementChildren(section)
  );
  return Effect.forEach(rows, (row) => tableRow(row, site)).pipe(
    Effect.filterOrFail(Arr.isArrayNonEmpty, emptyError(element, site)),
    Effect.map((converted) => ({ content: converted, type: "table" }))
  );
}

/** The node each layout component of a lesson becomes in a document. */
const GROUP_NODES = {
  ContentBlock: "contentBlock",
  ContentGrid: "contentGrid",
  ContentStack: "contentStack",
} as const;

/** Checks whether an element is a layout component that groups blocks. */
function isGroup(name: string): name is keyof typeof GROUP_NODES {
  return (
    name === "ContentBlock" || name === "ContentGrid" || name === "ContentStack"
  );
}

/** Converts one block element into the blocks it stands for. */
function blockElement(
  element: ContentTreeElement,
  site: BlockSite
): Effect.Effect<readonly BlockNode[], BlockError> {
  if (element.name === "fragment") {
    return blockChildren(element.children, site);
  }
  if (element.name === FIELD_COMPONENT) {
    return blockField(element, site.fields).pipe(
      Effect.mapError((error) =>
        sourceError(site, error.element, error.reason)
      ),
      Effect.map((node) => [node])
    );
  }
  const component = figureComponent(element);
  if (Option.isSome(component)) {
    return Effect.map(figureNode(element, component.value, site), (figure) => [
      figure,
    ]);
  }
  if (element.name === "p") {
    return Effect.map(inlineContent(element.children, site), (content) =>
      Arr.isReadonlyArrayNonEmpty(content) ? [paragraph(content)] : []
    );
  }
  if (element.name === "h1" || element.name === "h2" || element.name === "h3") {
    const level = HEADING_LEVELS[element.name];
    return Effect.map(inlineContent(element.children, site), (content) => [
      Arr.isReadonlyArrayNonEmpty(content)
        ? { attrs: { level }, content, type: "heading" }
        : { attrs: { level }, type: "heading" },
    ]);
  }
  if (DEEP_HEADING_PATTERN.test(element.name)) {
    return Effect.fail(sourceError(site, element.name, "heading"));
  }
  if (element.name === "BlockMath") {
    return Effect.map(mathBlockNode(element, site), (node) => [node]);
  }
  if (element.name === "MathContainer") {
    return Effect.map(mathContainerNode(element, site), (node) => [node]);
  }
  if (element.name === "pre") {
    return Effect.map(codeBlockNode(element, site), (node) => [node]);
  }
  if (element.name === "ul") {
    return Effect.map(listItems(element, site), (content) => [
      { content, type: "bulletList" },
    ]);
  }
  if (element.name === "ol") {
    return Effect.map(listItems(element, site), (content) => [
      { attrs: { start: listStart(element) }, content, type: "orderedList" },
    ]);
  }
  if (element.name === "blockquote") {
    return blockChildren(element.children, site).pipe(
      Effect.filterOrFail(
        Arr.isReadonlyArrayNonEmpty,
        emptyError(element, site)
      ),
      Effect.map((content) => [{ content, type: "blockquote" }])
    );
  }
  if (element.name === "table") {
    return Effect.map(table(element, site), (node) => [node]);
  }
  if (isGroup(element.name)) {
    const type = GROUP_NODES[element.name];
    return blockChildren(element.children, site).pipe(
      Effect.filterOrFail(
        Arr.isReadonlyArrayNonEmpty,
        emptyError(element, site)
      ),
      Effect.map((content) => [{ content, type }])
    );
  }
  return Effect.fail(sourceError(site, element.name, "element"));
}
