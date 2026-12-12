# Components and visuals

Choose a representation for its instructional job, not for variety alone.

For assessed content, also apply the
[question-bank assessment review](questions.md#assessment-review).

## One catalog for every content kind

Every visual component lives in the Visual Catalog
(`packages/contracts/src/visual`): its name, the schema of its props, and the
props that hold answer state. No visual is limited to lessons. A lesson, an
article, a try-out or exam prompt, a shared reading, an explanation, and a
School item may all use every catalog visual, labs and three-dimensional scenes
included, with the same props. The compiler checks each component of every
document against its catalog schema and names the file, the component, and the
prop it refuses. Nakafa draws them all through one renderer, so a visual added
to the catalog and to Nakafa's renderer is available in every content kind at
once. A prompt or a reading never shows answer state; an explanation may (see
[questions](questions.md) and [solutions](solutions.md)).

Nothing limits what a visual may be. When no catalog visual models the idea
well, build one: a custom three.js scene, a p5 simulation, or an interactive
lab in Nakafa's design system and renderer, with its entry and props schema in
the catalog here, so it serves lessons and try-outs alike. Biology, chemistry,
and physics expect custom three-dimensional models of their apparatus,
particles, organs, fields, and processes. Content that names a new visual
publishes once Nakafa's production renderer draws it.

- Use prose for explanation, interpretation, uncertainty, and causal reasoning.
- Use a short list for parallel items that do not need cross-column comparison.
- Use a Markdown table for exact mappings or repeated comparisons. Keep cells
  compact and explain nuanced reasoning outside the table.
- Include at least one blockquote (`> ...`) in every lesson and every try-out
  worked answer to call out a key concept, intuition, or warning a learner must
  remember (`missing-blockquote` enforces this on changed lessons and answers).
  State the teaching point straight away with **no editorial prefix and no
  colon** (`blockquote-editorial-label` blocks labels such as `Ingat bahwa:`,
  `Konsep kunci:`, `Catatan:`, `Tips:`, `Cek cepat:`, `Key concept:`, `Note:`,
  `Remember:`, `Quick check:`, `Merke:`, `Hinweis:`, `Wichtig:`, `Tipp:`,
  `Nota:`, and `Ingat:`). Real source quotations also stay valid blockquotes.
- Use Mermaid for a sequence, flow, hierarchy, state change, or relationship
  that is materially harder to understand in prose. Do not convert a simple
  list or one-step process into a diagram. Write the chart as static text in
  a template literal, and quote any label that holds punctuation, such as
  `A["E(C) = 28"]`. The compiler parses every chart with the Mermaid version
  Nakafa draws it with and refuses one it cannot parse, naming its file and
  line.
- Use math components for notation and derivation. Use a domain component such
  as a graph, number line, simulation, or interactive model only when it models
  the concept the learner is studying.
- Compose related block components with the renderer-owned layout primitives.
  Use `<ContentStack>` when a formula and a graph, diagram, number line,
  simulation, or other visual form one teaching unit. Use `<ContentBlock>` for
  one custom visual that needs the standard separation from an adjacent block.
  A blank line in raw MDX improves source readability but does not create DOM
  spacing between two JSX flow components.
- Never repair block spacing with empty paragraphs, repeated `<br />` tags,
  nonbreaking spaces, or content-local margin props. Preserve the semantic
  grouping and let `ContentBlock`, `ContentStack`, or `ContentGrid` own layout.
- Use nearby prose to tell the learner what to notice, how the representation
  connects to the concept, and what conclusion it supports. A visual must not
  carry essential meaning only through color, motion, or position.
- Verify every graph, geometric construction, simulation, and three-dimensional
  component through Nakafa's real renderer. Compilation proves only that the
  source is valid. It does not prove that plotted values, signs, domains,
  discontinuities, asymptotes, labels, axes, legends, camera framing, scale,
  occlusion, or interaction are mathematically and visually correct.
- Recalculate representative plotted points independently from the authored
  equation and compare them with the rendered component. For discontinuous or
  piecewise objects, inspect every branch and boundary. For three-dimensional
  objects, inspect and rotate the rendered scene when interaction is available
  so hidden intersections, incorrect depth, or misleading camera angles are
  not accepted from one static view.
- Mathematical geometry uses Nakafa's shared React Three Fiber foundation:
  `CoordinateSystem` owns the scene, grid, and camera, and `MathVisual`
  adapts authored scene contracts to that foundation, where the owning
  geometry primitives compose its objects. Never
  introduce a custom SVG math renderer, a parallel canvas shell, or a
  content-local implementation. Plane geometry remains in a fixed coordinate
  plane; choose a frontal or oblique camera for the teaching task. Preserve
  useful authored camera positions and targets. Frame the concept at a readable
  scale; distant geometry and grid extents need not fill the initial view.
  Accept the first view only when the learner can read the intended
  relationship without zooming in or out. Fitting every object is not a
  pedagogical goal. Check each default pose on narrow and wide screens, keep
  the teaching subject dominant, and trim unnecessary construction extensions
  without changing the mathematical meaning. Confirm whether the owning
  component preserves the authored pose or explicitly fits finite content.
  The owning card composes its header, an optional toolbar, the scene body,
  an actions band, and at most one optional footer band (structured key-value
  readouts or a table owned by the component), separated by full-width lines.
  The actions band holds the shared scene actions (Play, Pause, Stop, Reset,
  Full screen, and Grid on a coordinate scene). Do not add a gizmo or overlay
  controls on the mathematical subject. The toolbar and the actions band hold
  only controls, each with its own short label: never a legend, a key such as
  "A = {red objects}", a readout or a note. Write what the reader should try
  in the header description, and never pass a plain-text `footer` prop on a
  visual card: see [the card footer](#the-card-footer).
  Use the established EvilCharts components, tables, and diagrams when their
  axes, values, comparisons, or structure explain real data more clearly. The
  chart library's own renderer is a data display, not a hand-drawn
  illustration, so the ban on bespoke SVG does not apply to it.
- Preserve exact straight geometry with `MathVisual`'s `segment`, `polyline`,
  or `polygon` objects. Generate circles, arcs, and curves from their
  mathematical functions under
  [computed and exact visuals](#computed-and-exact-visuals). Do not smooth
  polygon edges or use interpolated points that change the equation being
  taught. A label anchors at the exact coordinates of the point it names,
  never at a nearby vertex.
  A set of isolated observations uses `point` objects, without connecting
  them into an additional curve. Declarative circle, arc, and formula objects
  own their exact sampling.
  Author a balok as one declarative cuboid with positive dimensions:
  `{ id, kind: "cuboid", appearance, center, size: { length, width, height } }`.
  Verify eight vertices, twelve straight edges, four edges of each
  declared dimension, and a camera view that still reads as a cuboid after
  rotation.
- The coordinate world of a `MathVisual` has no edge. The X, Y and Z axes run
  through the true origin and on past every view, the grid fills the whole
  world in mathematical units and re-steps as the learner zooms, and every
  unbounded object, a `line`, `ray`, `region` or `implicit` equation,
  continues past the frame. The `frame` is only the region the first view
  shows: frame what the figure teaches, never where it stops. A function
  without a `domain` spans the frame along its input axis. Never describe a
  figure as drawn up to a value ("drawn up to x = 4"): draw open regions and
  lines whole, and say what they show. Authored frames have no grid override.
  Keep the subject dominant.
- A plane scene that draws a figure, an `arc`, `circle`, `implicit`,
  `parametric` or `polar` curve, `polygon`, `ray` or `vector`, keeps one scale
  on both axes, so its frame is between 0.7 and 2 times as wide as it is tall,
  padding included. Frame the part the figure teaches, not a far point a
  curve reaches: a frame stretched to hold the top of a parabola only shrinks
  the arrows and points that the figure is about. A graph with no figure may
  take any frame, because each of its axes scales on its own.
- Never shade a part of the plane that lines cut out as a `polygon` closed
  near the frame's edge: that edge is invented, and it turns an open region
  into a closed one. Write it as `{ kind: "region", inequalities: [...] }`
  and add a bound only where the mathematics has one, such as `x <= 7` for
  an area under a graph up to 7, or draw the bound as a `segment`. The
  contract rejects a polygon with an edge along a `line` or straight graph
  that closes near the frame's edge on no line, ray, segment, graph or axis.
- Reserve red `#dc2626`, green `#16a34a`, and blue `#2563eb` for the Cartesian
  X, Y, and Z axes respectively. Use other colors for mathematical subject
  objects, and keep each label the same color as its owning object. Keep
  authored color descriptions consistent with the rendered scene.
- Every `MathVisual` label names its owning object's `objectId`. Its color comes
  from that object's appearance. Never duplicate a label color or infer its
  owner from visual proximity. A label anchored in the scene shows at most 32
  visible characters (letters, plus the glyphs of its math), so it names its
  object without covering the figure; the contract refuses a longer one.
  Readout and slider labels sit outside the scene and may say more. Shorten a
  long label to the name the figure needs, `sea phages: nutrients recycled`
  rather than `phages, sea bacteria: nutrients recycled`, and leave the story
  to the card's words.
- Place labels in open regions clear of every subject line, including their
  owning line. An anchor on the correct object does not prove that the rendered
  label is clear. Check the full label bounds, especially equations, against
  neighboring lines and other labels at desktop and mobile widths.
- Every dimension label must identify its segment, arc, radius, face, or angle.
  Attach it to that object or add a mathematically anchored construction line;
  a floating value near several edges is ambiguous. Measure label and control
  overlap at mobile widths and verify the association after rotating the scene.
- Render every locale sibling that changes learner-facing labels or prose around
  a visual. Longer localized text must not clip, overlap, obscure data, or
  detach from the representation it explains.

## The card header talks like a teacher

A card's title and description talk like a warm teacher showing the picture to
one student: informal, plain words, short sentences. Say each idea so simply
first that a young child could follow it, then give the term and the notation.
Accuracy never drops. The voice gate checks this text like any other learning
text.

## The card footer

A `VisualCard` holds at most one optional footer band owned by the component
itself: either structured key-value readouts (`VisualCardFooter` with
`VisualCardFacts` / `VisualFact`, or `MathVisual` `readouts`) or a full-width
`VisualCardTable`. Never stack two footer bands and never pass a plain-text
`footer={<>...</>}` prop on any Visual Catalog figure (`FIGURE_NAMES`): Nakafa
renders none. The [lesson voice gate](verification.md#lesson-voice-gate)
blocks every lesson, article, question, and answer whose visual card passes a
`footer` prop (`banned-visual-footer`). Put what to look for in the card's
`description` and surrounding prose, and keep every footer band strictly
key-value or tabular.

Every `MathVisual` slider declared in `scene.parameters` must visibly drive at
least one object in `scene.objects` (a dynamic `function`, `parametric`,
`marker`, `path`, `loop`, `region`, `implicit`, or `surface`). A slider that
only updates footer readouts without changing the rendered visual is rejected
by `@nakafa/aksara-contracts` (`formulaScopeIssues`).

## Math in visual text

A visual's title, description, labels, facts, and legends are JSX nodes, never
strings, so every mathematical or chemical expression in them renders through
`<InlineMath />`: `title={<>Fungsi <InlineMath math="f(x) = x^2" /></>}`. The
[mathematics rules](math.md) own what counts as math. Lines, number lines,
circles, triangles, inequalities, and vectors are `MathVisual` scenes (D36);
the catalog holds no separate component for them, so the compiler refuses one.
The voice gate reports each string text prop as `string-visual-text` and each
plain-text expression as `plain-math-text`.

## Computed and exact visuals

These rules cover every value a formula draws, because a single wrong or jagged
graph teaches the wrong mathematics on an education platform.

- **Only three.js and p5 draw illustrations.** Geometry, graphs, vectors,
  fields, structures, and simulations render through Nakafa's React Three
  Fiber foundation (`CoordinateSystem`, `MathVisual`, and the owned 3D
  components) or, once the renderer manifest lists it, a p5 sketch.
  Never author hand-written SVG, raw SVG paths, HTML or CSS drawings, canvas
  code, or images. A p5 sketch meets the same bar as a 3D scene: every drawn
  value is computed, the motion teaches, and the still frame reads on its own.
- **Every plotted coordinate is computed from its formula.** In a
  `MathVisual` scene a curve is the formula object that names it, described
  below, and the renderer samples it:

  ```tsx
  { id: "curve", kind: "function", appearance: "primary", formula: "(3x - 1)^2", domain: { min: -1 / 3, max: 1 } }
  ```

  A chart whose props the compiler evaluates, such as `BarChart`, builds its
  data from the formula with `Array.from` or `map` over its inputs.

  Never type a list of coordinates, never paste values an external script
  printed, and never round a computed value into the source. A literal
  coordinate is allowed only for a point the lesson names exactly, such as a
  vertex, an intercept, or the corner of a polygon, and it must equal the
  formula's value. A reader checks a visual by reading its formula, not its
  numbers. Observations are the one thing no formula draws, so a chart of
  observed data such as `ScatterDiagram` keeps its measured values as typed
  data.
- **`MathVisual` holds exact named geometry, written as expressions.** The
  compiler reads its `scene` without running code. It accepts literals and
  constant numeric expressions, such as `Math.sqrt(3)`, `Math.SQRT1_2`,
  `1 / 3`, or `0.63 * Math.cos(Math.PI / 8)`, folds them to check the scene
  against its contract, and rejects `Array.from`, variables, and every other
  expression. An irrational named point is therefore the expression that
  computes it, never a rounded decimal. Write every repeated value, such as the
  mirror image of a coordinate, as the same expression with its sign changed,
  because the contract rejects two coordinates that differ by less than the
  render resolution, and two different trigonometric calls can differ in their
  last digits. A plane scene draws points, lines, rays, segments, vectors,
  polylines, polygons, circles, arcs, and the exact `quadratic` object, which
  draws a parabola without sampling. A space scene draws points, lines, rays,
  segments, vectors, polylines, polygons, and cuboids, plus the formula objects
  below. A `vector` is `{ kind: "vector", from, to }`: a segment that ends in
  an arrowhead at `to`, for a displacement, a force, or a position vector.
- **`MathVisual` draws a formula, not its points.** A formula object names
  what the lesson teaches, and the renderer samples it: at least two hundred
  samples per visible branch, exact samples at the domain ends and at every
  label, a split at every break and asymptote, and only the part inside the
  frame. A scene never builds points with `Array.from`: the compiler reads it
  without running code. A formula is text that the contract parses without running code: numbers,
  `+ - * / ^`, implied multiplication (`2x`, `a sin(t)`), parentheses, the
  constants `pi` and `e`, and the functions `abs acos asin atan cbrt ceil cos
  cosh cot csc exp floor ln log sec sign sin sinh sqrt tan tanh`, plus `min`,
  `max`, and `log_b(x)`. Angles are in radians.

  | Scene | `kind`       | Fields                                                            | Draws                                                                                         |
  | ----- | ------------ | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
  | plane | `function`   | `formula`, optional `domain`, optional `inputAxis: "y"`           | `y = f(x)`, or `x = f(y)`                                                                     |
  | plane | `parametric` | `x`, `y` in `t`, `parameter: { min, max }`                        | a curve traced by `t`                                                                         |
  | plane | `polar`      | `radius` in `theta`, `angle: { min, max }`                        | `r = f(theta)`                                                                                |
  | plane | `implicit`   | `equation`, such as `"x^2 + y^2 = 4"`                             | every point where it holds, such as a conic                                                   |
  | plane | `region`     | `inequalities`, such as `["x + y <= 10", "y > 0"]`                | the shaded part where all hold, past the frame; `<=` and `>=` edges solid, `<` and `>` dashed |
  | space | `function`   | `formula` in `x` and `y`, optional `domain: { x, y }`             | the surface `z = f(x, y)`                                                                     |
  | space | `parametric` | `x`, `y`, `z` in `t`, `parameter`                                 | a space curve, such as a helix                                                                |
  | space | `surface`    | `x`, `y`, `z` in `u` and `v`, `u`, `v`                            | a parametric surface, such as a sphere or torus                                               |
  | space | `revolution` | `axis`, `formula` (the radius, in that axis's variable), `domain` | the solid a profile sweeps around the axis                                                    |
  | space | `prism`      | `base` (coplanar corners), `offset`                               | the base moved along the offset                                                               |
  | space | `pyramid`    | `base`, `apex`                                                    | a pyramid or a cone of straight edges                                                         |
  | plane | `marker`     | `x`, `y` formulas                                                 | a point the sliders move, such as `(cos(a), sin(a))`                                          |
  | plane | `path`       | `points`, at least two `{ x, y }` formula points                  | open segments through them, such as a moving radius                                           |
  | plane | `loop`       | `points`, at least three formula points                           | a closed outline, such as a right triangle of angle `a`                                       |

  A scene's `parameters` add sliders: `{ name, min, max, value, step?,
  label? }`, with a one-letter name other than `e`, `t`, `u`, `v`, `x`, `y`,
  or `z`. Every formula that reads the name redraws as the learner moves its
  slider, such as `a` in `{ kind: "function", formula: "a sin(x)" }`. A
  slider's `label` names a key of the visual's `labels`, so an angle slider
  named `a` can show theta. A plane label's `at` may be a formula point,
  `{ x: "cos(a)", y: "sin(a)" }`, and follows the sliders. A plane scene's
  `readouts`, `[{ key, formula }]`, show values such as `cos(a)` under the
  picture, each beside the rich label its key names. Labels, readouts, and
  slider labels read only the declared slider names. Exact points, segments,
  and polygons keep constant coordinates.
- **A graph is a `function`, never a `parametric` curve.** When x changes at
  one constant rate in t (`x: "t - 6"`, `x: "-2 + 0.02t"`), each x meets the
  curve once: it is the graph `y = f(x)`. Write
  `{ kind: "function", formula: "abs(x)", domain: { min: -6, max: 6 } }`, not
  `{ kind: "parametric", x: "t - 6", y: "abs(t - 6)", parameter: { min: 0, max: 12 } }`.
  A function reads as the graph it is, takes its domain in x, and lets the
  scene scale each axis on its own; a parametric curve keeps one scale for
  both. The contract rejects a parametric curve whose x is affine in t. Keep
  `parametric` for curves that turn back on x, such as a circle, a cycloid or
  a spiral.
- **A strict boundary is dashed everywhere it is drawn.** A `region` draws
  each `<` or `>` edge dashed by itself. A `line`, `ray`, `segment` or
  straight `function` that runs along such an edge, to name it or carry its
  label, takes `stroke: "dashed"`: its points are not solutions, and the
  contract refuses it solid. Lines, rays, segments, polylines and graphs take
  the same field wherever a dashed stroke means "not included"; leave it out
  for a solid stroke.

  ```tsx
  { id: "budget", kind: "line", appearance: "secondary", stroke: "dashed", through: [{ x: 5, y: 0 }, { x: 0, y: 2 }] }
  ```

- **A smooth function renders smooth.** Draw a smooth curve as its formula
  object, which the renderer samples densely and only inside the frame, so no
  corner shows at the largest card size, including full screen.
- **Corners and breaks appear exactly where the mathematics puts them.** The
  renderer splits a formula object at every break and asymptote. Give a
  piecewise function one formula object per piece, each domain ending at the
  exact boundary, so every corner, cusp, and named point, such as the vertex
  of `|x|`, is an exact sample.
- **A revision never removes 3D or animation.** Inventory every interactive
  visual before editing. Fix a visual that is wrong, rebuild it when its
  component cannot carry the job, and add visuals where a main idea has none.
  Never remove, merge, or replace interactive visuals so that the lesson ends
  with fewer than it started with. More well-made 3D scenes and animations
  make a better Nakafa lesson.
- **Fix the component, never the data.** When a component cannot draw a
  concept exactly or smoothly, improve the component in Nakafa's renderer, and
  Aksara's source policy where it rejects the source, with the best
  composition, and ship it in the same change as the content that uses it.
  Never work around a component limit with hard-coded data. A curve that no
  `MathVisual` formula object can draw is such a limit: raise the gap in the
  renderer instead of typing points.
- **The `points` gate enforces this.** Run
  `node --conditions=aksara-source .agents/skills/nakafa-content/scripts/points/check.ts <directory or file>`
  on every changed lesson and article, or `bun run points` for both corpus roots.
  It reports `file:line:column` for three findings. `literal-points` means one
  series holds more than eight typed points, either `{ x, y }` objects or
  tuples of two or three numbers, counted through the arrays it spreads into
  itself and the pieces `concat` joins. `long-decimal` means an `x`, `y`, or
  `z` property, or a number in a tuple that an array lists, is a literal with
  four or more fractional digits, such as `0.707107`, in every component
  including `MathVisual`. A tuple that stands alone, such as a label `offset`
  or a `cameraPosition`, places something and plots nothing, so only a list of
  tuples counts. `interactive-visuals-fell` means a file has fewer interactive
  visuals than the same file at its merge base with `--base` (default
  `origin/main`), counted wherever the element is written, and a renamed file
  is compared with the path Git pairs it with. A changed lesson section is
  compared as its whole lesson in that locale: every section the lesson had
  at the base against every section it has now, so a split or a visual moved
  to a sibling section keeps its count. Text, notation, code, emphasis,
  layout, `Mermaid`, and video components never count, and a new file has
  nothing to compare with. The gate skips `ScatterDiagram`, because
  observations are data. It reads coordinates and typed lists, so a printed
  constant that code turns into a coordinate, such as
  `parameters.push(1.9700042649107503)`, and the density of a computed series
  stay review items. The gate also lists every lesson folder with a locale
  file below the [visual bar](#interactive-visual-in-every-lesson), fewer
  than three interactive visual cards, with their count, and fails while any
  lesson is below it. No allowlist or baseline file holds a lesson back. The local verification runs the gate on both corpus
  roots against `origin/main`, its default base, before a pull request merges.

When removing an external visual or interactive resource, inspect the existing
lesson and renderer manifest first. Reuse a Nakafa-owned visual that already
performs the teaching job. Add a new owned component only for a verified gap.
Preserve the shared scene actions: grid, play, reset, and full screen. Camera
perspective never changes the mathematical dimension of an authored object.

Lessons and articles should not become uninterrupted walls of text when a
meaningful structure or representation would reduce search and comparison
effort. Every lesson and try-out worked answer carries at least one core
blockquote stating a key concept, intuition, or warning directly without a
prefix label; tables and Mermaid diagrams remain review decisions chosen for
their teaching job rather than added as decoration. A worked answer follows the
visual-first rule of [solutions](solutions.md). Lessons also follow the
interactive visual rule below.

## Interactive visual in every lesson

Nakafa's lesson standard requires rich interactive visuals in every lesson,
usually one for each main idea a learner can see, because learners understand
and remember a concept they can see and change, and they skim long text. The
research in the [evidence basis](research.md) governs how the visual is
designed: it carries a teaching job and never decorates.

- Every lesson folder in every subject carries at least three distinct custom
  scenes across its sections in every locale, and aims for five. A custom
  scene is a Visual Catalog figure that Nakafa draws for a concept: a 3D
  scene, a p5 sketch, or an animated lab, inside its renderer-owned card. Each
  models part of the lesson's concept. `MathVisual`, the charts, Mermaid
  diagrams, tables, code blocks, and videos come on top: they teach, but they
  never count toward the three and are never added as filler. A learner never
  meets a lesson of only text and formulas. The
  [points gate](verification.md#points-gate) holds every changed lesson to
  this bar.

- The interaction answers a question the lesson asks: change a parameter and
  watch the result, step through a process, rotate a structure, or run a
  random experiment many times. A picture that only illustrates does not count.
- **Zero cross-lesson visual reuse and zero within-lesson filler repetition.**
  Every lesson owns its own unique custom visual components. Never reuse a
  custom 3D, p5, or animated lab component across two different lessons
  (`duplicate-scene-across-lessons`), and never repeat the same custom lab
  component more than once inside a single lesson as filler
  (`repeated-scene-in-lesson`). When another lesson already owns a lab
  component, build a new component designed specifically for this lesson's
  concept and question.
- **Plot true units directly, with zero axis-scaling hacks.** Never divide axis
  values by `10`, `2`, or `100` and explain in prose or a caption that values
  are "in tens", "dalam puluhan", "dalam satuan 2 kPa", or "satu kotak tegak
  bernilai 10" (`unit-scaling-hack`). Plot the real physical or mathematical
  quantities directly on properly framed axes so learners never convert grid
  units mentally.
- **Anchor every visual into the narrative.** Surround every visual with a
  lead-in sentence that raises the exact question the visual answers
  (`visual-missing-intro`) and a concrete takeaway paragraph right after it
  interpreting what the learner saw (`visual-missing-takeaway`). Never stack
  two visuals back-to-back with no bridging prose between them
  (`back-to-back-visuals`).
- Choose the technology by the teaching job. Geometry, graphs, vectors, fields,
  and 3D structures use the shared three.js foundation described above. Data
  exploration uses the established EvilCharts components. When no component in
  the current renderer manifest can carry the teaching job, such as a random
  experiment, a step-by-step algorithm, or a particle simulation, that is a
  renderer gap: the component is built in Nakafa's renderer, and a lesson uses
  it only in the same change that adds it to the manifest.
- Build component families, not one-off pictures. A new component takes the
  parameters its lessons need, computes every drawn value from the governing
  formula in a data module with complete unit tests, and cites the source of
  every scientific constant. Scientific structures such as cells, viruses,
  molecules, and machines must match their cited references in parts,
  proportions where stated, labels, and motion.
- Every visual renders inside its renderer-owned card: a header with a title
  and description, an optional toolbar, the scene with its Play, Pause, Stop,
  Reset, and Full screen actions, and at most one component-owned structured
  key-value or tabular footer band ([the card footer](#the-card-footer)).
- **Single-focus `VisualCardBody` (never mix 3D + charts or p5 + charts).**
  `VisualCardBody` holds exactly one focused visual representation: a pure 3D
  scene, a pure p5 simulation, a pure diagram, or a pure chart. Never draw a 2D
  chart, graph, or curve panel inside a 3D WebGL scene or inside a p5 canvas,
  and never hand-code bespoke `<svg>` mini-charts. When a 3D or p5 lab needs a
  synchronized supporting chart (such as a p-V diagram, Boltzmann distribution,
  reaction-rate curve, or SIR curve), render it with Nakafa's shared EvilCharts
  components inside `VisualCardFooter` alongside structured readouts so learners
  always know where to focus.
- **Sharp GeoGebra-3D clarity for mathematical `CoordinateSystem` vs real-world
  photorealism for science labs.** Keep mathematical `CoordinateSystem` and
  `MathVisual` scenes crisp, bright, high-contrast, and easy to read in both
  light and dark modes with **zero drop shadows** (`shadows={false}` on
  `CoordinateSystem`): never cast fuzzy grey shadows behind curves, asymptotes,
  vectors, or points, and never invent half-done manual XYZ axes instead of
  `CoordinateSystem`. By contrast, every Chemistry, Physics, Biology, and
  physical tabletop 3D scene or p5 simulation must look like real-world
  scientific apparatus, anatomy, wildlife, flora, or physical phenomena, never
  cartoonish toy shapes or raw spheres, cylinders, boxes, cones, or pills. Use
  verified open-source `.glb`/`.gltf` assets (with provenance and license files)
  or sculpted PBR geometry with procedural textures, seamless distance-faded
  horizons (`useHorizonFade`, never a hard cut horizon edge), realistic
  translucent borosilicate glassware with liquid meniscus and crisp labeled
  reagent bottles (proper KaTeX or Unicode subscripts, never unlabeled mystery
  bottles), balanced non-overlapping labels, and labeled curves in `MathVisual`.
- **Absolute ban on raw 2D photographs or image planes inside 3D and p5 visuals.**
  Never place raw `.jpg`, `.jpeg`, `.png`, `.webp`, `<img>`, picture frames, or
  photo-textured planes inside a Three.js scene or p5 canvas (`useTexture`,
  `TextureLoader`, `ImageLoader`, `loadImage`, or `data:image/` are banned in
  content visuals outside the existing NASA Blue Marble Earth globe map). Web
  reference photos exist strictly for studying real-world anatomy, proportions,
  and coloration so you build real 3D models (verified open-source `.glb` meshes
  or multi-part sculpted 3D PBR geometry).
- **Body-scoped error isolation, zero retry flicker, and multi-loop visual
  verification.** Runtime errors stay isolated inside `VisualCardBody` (never
  replacing the card header, toolbar, actions, or footer and never causing
  layout shift or flicker on Retry), and narrow mobile viewports (`320px` to
  `412px`) fall back cleanly instead of throwing uncaught label-fit errors.
  Follow deep-module and Vercel composition patterns with zero copy-paste
  redundancy, and run multiple Playwright visual inspection loops across
  desktop and mobile in light and dark modes until every frame is sharp, alive,
  and error-free with working Play, Pause, Stop, and Reset controls.
- The still frame teaches on its own, because a learner may pause the motion
  or read the page with reduced motion.
- Be creative inside these limits. A good visual surprises the learner with a
  relationship they can discover by playing, and every frame stays exact.
- Verify every visual as described above, and additionally in every locale
  that changes its labels.

During a humanization pass, compare the representation inventory before and
after editing. Do not flatten a useful list, table, blockquote, Mermaid diagram,
math block, graph, or custom component into prose just to shorten or smooth the
lesson. A removal is valid only when the representation no longer has a
teaching job or when every locale sibling carries the same job more clearly in
another form.

For an article, author-written charts, tables, diagrams, and data displays are
part of the argument and source record. Preserve them unless the underlying
data is wrong or the source can no longer support them. A clean scientific
article remains rich in evidence; it does not become prose-only during editing.

Keep the teaching structure equivalent across locale siblings. If a diagram,
table, example, warning, or worked model is necessary in one authored locale,
preserve the same instructional evidence in the others while localizing its
labels and explanation naturally.

Structural parity applies to the teaching representation and its information.
A list keeps the same ordered steps, a table keeps the same comparisons, and a
displayed derivation keeps the same mathematical work in every sibling.
Sentence boundaries and inline-math wrappers may follow each language's grammar
and do not need a byte-for-byte match.

Do not use raw HTML, manual React renderers, decorative component wrappers, or
content-local component implementations. Verify every nonstandard component
against the current route-domain renderer manifest before authoring with it.
