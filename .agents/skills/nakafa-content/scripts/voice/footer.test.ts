import { assert, it } from "@effect/vitest";
import { parseLessonMdx } from "#nakafa-content/mdx/parse";
import { findVisualFooters } from "#nakafa-content/voice/footer";

/** The rule, line, and column of every visual footer in one source. */
function found(source: string) {
  return findVisualFooters(source, parseLessonMdx(source)).map(
    ({ column, line, rule }) => `${rule} ${line}:${column}`
  );
}

it("passes catalog figures without a footer prop and ignores every other element", () => {
  const source = [
    "<MathVisual title={<>Line</>} description={<>Slope.</>} scene={{}} />",
    "<YogurtLab title={<>Yogurt</>} description={<>Fermentation.</>} />",
    '<Youtube videoId="abc123" />',
    '<ContentBlock footer="ok">',
    "<Mermaid title={<>Flow</>} description={<>Steps.</>} chart={`graph LR; A-->B`} />",
    "</ContentBlock>",
    "{<UnknownWidget footer={<>Allowed</>} />}",
    "{<CellCutawayLab {...props} title={<>Cell</>} />}",
    "{[1, 2].length}",
  ].join("\n");
  assert.deepEqual(found(source), []);
});

it("refuses a footer prop on a direct or expression-wrapped catalog figure", () => {
  const source = [
    "<MathVisual title={<>Line</>} footer={<>Watch the steepness rise.</>} scene={{}} />",
    '<YogurtLab title={<>Yogurt</>} footer="Slide temperature." />',
    'Text with <BarChart footer="" /> inline.',
    "{<HeartCycleLab title={<>Heart</>} footer={<>Watch valves.</>} />}",
    '{<FunctionMachine {...props} footer="Each input maps once." />}',
  ].join("\n");
  assert.deepEqual(found(source), [
    "banned-visual-footer 1:31",
    "banned-visual-footer 2:32",
    "banned-visual-footer 3:21",
    "banned-visual-footer 4:36",
    "banned-visual-footer 5:30",
  ]);
});
