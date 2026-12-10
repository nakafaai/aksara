import { assert, describe, it } from "@effect/vitest";
import {
  correctsFiguresOnly,
  correctsMetadataOnly,
  isNonRevisionEdit,
  withoutMetadataExport,
  withoutSceneData,
} from "#nakafa-content/mdx/figure";
import { parseLessonMdx } from "#nakafa-content/mdx/parse";
import { lesson, lineFigure } from "#nakafa-content/points/test/lesson";

/** One version of a lesson made of the given blocks. */
function version(...blocks: readonly string[]) {
  const source = lesson(...blocks);
  return { source, tree: parseLessonMdx(source) };
}

/** One version of a lesson with explicit source text. */
function rawVersion(source: string) {
  return { source, tree: parseLessonMdx(source) };
}

describe("figure corrections", () => {
  it("cuts a figure's scene data and keeps every word around it", () => {
    const cut = withoutSceneData(version(lineFigure(1)));

    assert.notInclude(cut, "objects");
    assert.include(cut, 'title="A line"');
    assert.include(cut, "The graph of");
  });

  it("calls a change that only moves a figure's scene data a correction", () => {
    assert.isTrue(
      correctsFiguresOnly(version(lineFigure(1)), version(lineFigure(2)))
    );
    assert.isTrue(
      isNonRevisionEdit(version(lineFigure(1)), version(lineFigure(2)))
    );
  });

  it("calls a change to a figure's words or to the text a revision", () => {
    assert.isFalse(
      correctsFiguresOnly(
        version(lineFigure(1)),
        version(lineFigure(1, "A ramp"))
      )
    );
    assert.isFalse(
      correctsFiguresOnly(
        version(lineFigure(1)),
        version(lineFigure(2), "One more line.")
      )
    );
  });

  it("treats metadata-only edits as non-revisions while rejecting body edits", () => {
    const base = rawVersion(
      'import { Foo } from "./foo";\n\nexport const metadata = {\n  title: "A",\n  description: "Old description",\n};\n\n## Section\n\nBody text.\n'
    );
    const metaOnly = rawVersion(
      'import { Foo } from "./foo";\n\nexport const metadata = {\n  title: "A",\n  searchTitle: "A: Specific",\n  description: "Tighter description",\n};\n\n## Section\n\nBody text.\n'
    );
    const bodyChanged = rawVersion(
      'import { Foo } from "./foo";\n\nexport const metadata = {\n  title: "A",\n  description: "Tighter description",\n};\n\n## Section\n\nEdited body text.\n'
    );

    assert.notInclude(withoutMetadataExport(metaOnly), "Tighter description");
    assert.include(withoutMetadataExport(metaOnly), "import { Foo }");
    assert.include(withoutMetadataExport(metaOnly), "Body text.");
    assert.isTrue(correctsMetadataOnly(base, metaOnly));
    assert.isTrue(isNonRevisionEdit(base, metaOnly));
    assert.isFalse(correctsMetadataOnly(base, bodyChanged));
    assert.isFalse(isNonRevisionEdit(base, bodyChanged));
  });
});
