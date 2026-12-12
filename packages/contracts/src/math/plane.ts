import { Array as Arr, Schema } from "effect";
import type { PlanePoint } from "#contracts/math/base";
import {
  ArcStartDegreesSchema,
  ArcSweepDegreesSchema,
  GEOMETRY_TOLERANCE,
  hasUniquePositions,
  MathAxisRangeSchema,
  MathViewPaddingSchema,
  mathVisualIdentityIssues,
  PlanePointSchema,
  PositiveMeasureSchema,
  samePlanePoint,
} from "#contracts/math/base";
import { strictBoundaryIssues } from "#contracts/math/boundary";
import { planeBoundsIssues } from "#contracts/math/bounds";
import { PlaneCurveObjectSchemas } from "#contracts/math/curve";
import { inventedEdgeIssues } from "#contracts/math/edge";
import {
  FormulaParameterSchema,
  FormulaReadoutSchema,
  PlaneFormulaPointSchema,
} from "#contracts/math/formula/field";
import {
  formulaScopeIssues,
  parameterScope,
  planeFormulaFields,
} from "#contracts/math/formula/scope";
import { sliderFormulaIssues } from "#contracts/math/formula/slider";
import { graphAsParametricIssues } from "#contracts/math/graph";
import {
  MATH_LINE_MESSAGE,
  MATH_POLYLINE_MESSAGE,
  MATH_RAY_MESSAGE,
  MATH_SEGMENT_MESSAGE,
  MATH_VECTOR_MESSAGE,
  MathObjectFields,
  MathStrokeFields,
  mathLabelAnchorFields,
} from "#contracts/math/object";
import { planeResolutionIssues } from "#contracts/math/resolution";
import { figureAspectIssues } from "#contracts/math/shape";

/** Checks a plane polygon has non-zero signed area. */
function hasPlaneArea(
  vertices: readonly [PlanePoint, PlanePoint, PlanePoint, ...PlanePoint[]]
) {
  const offsets = normalizedPlaneOffsets(vertices);
  let twiceArea = 0;
  let termMagnitude = 0;
  let previous: PlanePoint = { x: 0, y: 0 };
  for (const current of Arr.drop(offsets, 1)) {
    const positive = previous.x * current.y;
    const negative = previous.y * current.x;
    twiceArea += positive - negative;
    termMagnitude += Math.abs(positive) + Math.abs(negative);
    previous = current;
  }
  return Math.abs(twiceArea) > GEOMETRY_TOLERANCE * Math.max(1, termMagnitude);
}

/** Translates before scaling so polygon area is independent of its location. */
function normalizedPlaneOffsets(
  vertices: readonly [PlanePoint, PlanePoint, PlanePoint, ...PlanePoint[]]
) {
  const [origin] = vertices;
  let offsets = Arr.map(vertices, ({ x, y }) => ({
    x: x - origin.x,
    y: y - origin.y,
  }));
  if (
    Arr.some(offsets, ({ x, y }) => !(Number.isFinite(x) && Number.isFinite(y)))
  ) {
    let sourceScale = 1;
    for (const { x, y } of vertices) {
      sourceScale = Math.max(sourceScale, Math.abs(x), Math.abs(y));
    }
    offsets = Arr.map(vertices, ({ x, y }) => ({
      x: x / sourceScale - origin.x / sourceScale,
      y: y / sourceScale - origin.y / sourceScale,
    }));
  }
  let extent = 0;
  for (const { x, y } of offsets) {
    extent = Math.max(extent, Math.abs(x), Math.abs(y));
  }
  const divisor = Math.max(extent, Number.MIN_VALUE);
  return Arr.map(offsets, ({ x, y }) => ({ x: x / divisor, y: y / divisor }));
}

const PlanePointObjectSchema = Schema.Struct({
  ...MathObjectFields,
  at: PlanePointSchema,
  kind: Schema.Literal("point"),
});

const PlanePathSchema = Schema.TupleWithRest(
  Schema.Tuple([PlanePointSchema, PlanePointSchema]),
  [PlanePointSchema]
);

const PlaneShapeSchema = Schema.TupleWithRest(
  Schema.Tuple([PlanePointSchema, PlanePointSchema, PlanePointSchema]),
  [PlanePointSchema]
);

const PlaneLineObjectSchema = Schema.Struct({
  ...MathObjectFields,
  ...MathStrokeFields,
  kind: Schema.Literal("line"),
  through: Schema.Tuple([PlanePointSchema, PlanePointSchema]),
}).pipe(
  Schema.check(
    Schema.makeFilter(({ through: [from, to] }) => !samePlanePoint(from, to), {
      message: MATH_LINE_MESSAGE,
    })
  )
);

const PlaneRayObjectSchema = Schema.Struct({
  ...MathObjectFields,
  ...MathStrokeFields,
  from: PlanePointSchema,
  kind: Schema.Literal("ray"),
  through: PlanePointSchema,
}).pipe(
  Schema.check(
    Schema.makeFilter(({ from, through }) => !samePlanePoint(from, through), {
      message: MATH_RAY_MESSAGE,
    })
  )
);

const PlaneSegmentObjectSchema = Schema.Struct({
  ...MathObjectFields,
  ...MathStrokeFields,
  from: PlanePointSchema,
  kind: Schema.Literal("segment"),
  to: PlanePointSchema,
}).pipe(
  Schema.check(
    Schema.makeFilter(({ from, to }) => !samePlanePoint(from, to), {
      message: MATH_SEGMENT_MESSAGE,
    })
  )
);

/**
 * An arrow from its tail to its head, such as a displacement, a force, or a
 * position vector: a segment that ends in an arrowhead.
 */
const PlaneVectorObjectSchema = Schema.Struct({
  ...MathObjectFields,
  from: PlanePointSchema,
  kind: Schema.Literal("vector"),
  to: PlanePointSchema,
}).pipe(
  Schema.check(
    Schema.makeFilter(({ from, to }) => !samePlanePoint(from, to), {
      message: MATH_VECTOR_MESSAGE,
    })
  )
);

const PlanePolylineObjectSchema = Schema.Struct({
  ...MathObjectFields,
  ...MathStrokeFields,
  kind: Schema.Literal("polyline"),
  vertices: PlanePathSchema,
}).pipe(
  Schema.check(
    Schema.makeFilter(
      ({ vertices }) => hasUniquePositions(vertices, samePlanePoint),
      { message: MATH_POLYLINE_MESSAGE }
    )
  )
);

const PlanePolygonObjectSchema = Schema.Struct({
  ...MathObjectFields,
  kind: Schema.Literal("polygon"),
  vertices: PlaneShapeSchema,
}).pipe(
  Schema.check(
    Schema.makeFilter(
      ({ vertices }) =>
        hasUniquePositions(vertices, samePlanePoint) && hasPlaneArea(vertices),
      { message: "Expected unique vertices forming a non-degenerate polygon." }
    )
  )
);

const PlaneCircleObjectSchema = Schema.Struct({
  ...MathObjectFields,
  center: PlanePointSchema,
  kind: Schema.Literal("circle"),
  radius: PositiveMeasureSchema,
});

const PlaneArcObjectSchema = Schema.Struct({
  ...MathObjectFields,
  center: PlanePointSchema,
  kind: Schema.Literal("arc"),
  radius: PositiveMeasureSchema,
  startDegrees: ArcStartDegreesSchema,
  sweepDegrees: ArcSweepDegreesSchema,
});

const PlaneQuadraticObjectSchema = Schema.Struct({
  ...MathObjectFields,
  coefficients: Schema.Struct({
    a: Schema.Finite.pipe(
      Schema.check(
        Schema.makeFilter((value) => value !== 0, {
          message: "Expected a non-zero quadratic coefficient.",
        })
      )
    ),
    b: Schema.Finite,
    c: Schema.Finite,
  }),
  domain: MathAxisRangeSchema,
  inputAxis: Schema.Literals(["x", "y"]),
  kind: Schema.Literal("quadratic"),
});

/** Mathematical objects supported by a Cartesian plane scene. */
export const PlaneMathObjectSchema = Schema.Union([
  ...PlaneCurveObjectSchemas,
  PlaneArcObjectSchema,
  PlaneCircleObjectSchema,
  PlaneLineObjectSchema,
  PlanePointObjectSchema,
  PlanePolygonObjectSchema,
  PlanePolylineObjectSchema,
  PlaneQuadraticObjectSchema,
  PlaneRayObjectSchema,
  PlaneSegmentObjectSchema,
  PlaneVectorObjectSchema,
]);
export type PlaneMathObject = typeof PlaneMathObjectSchema.Type;

/** Exact Cartesian frame presented behind a plane construction. */
export const PlaneMathFrameSchema = Schema.Struct({
  kind: Schema.Literal("cartesian"),
  x: MathAxisRangeSchema,
  y: MathAxisRangeSchema,
});
export type PlaneMathFrame = typeof PlaneMathFrameSchema.Type;

/** Plane visuals use semantic fit instead of renderer camera parameters. */
export const PlaneMathViewSchema = Schema.Struct({
  kind: Schema.Literal("fit"),
  padding: Schema.optionalKey(MathViewPaddingSchema),
});
export type PlaneMathView = typeof PlaneMathViewSchema.Type;

/**
 * One coordinate anchor resolved against a separate rich-label map. Its
 * position is exact, or placed by formulas of the sliders so it follows them.
 */
export const PlaneLabelAnchorSchema = Schema.Union([
  PlanePointSchema,
  PlaneFormulaPointSchema,
]).pipe(mathLabelAnchorFields, Schema.Struct);
export type PlaneLabelAnchor = typeof PlaneLabelAnchorSchema.Type;

/** Complete stable plane visual before rich labels are attached. */
export const PlaneMathVisualSchema = Schema.Struct({
  frame: PlaneMathFrameSchema,
  labels: PlaneLabelAnchorSchema.pipe(Schema.Array, Schema.optionalKey),
  objects: Schema.NonEmptyArray(PlaneMathObjectSchema),
  parameters: FormulaParameterSchema.pipe(Schema.Array, Schema.optionalKey),
  readouts: FormulaReadoutSchema.pipe(Schema.Array, Schema.optionalKey),
  space: Schema.Literal("plane"),
  view: PlaneMathViewSchema,
}).pipe(
  Schema.check(
    Schema.makeFilter(
      ({
        frame,
        labels = [],
        objects,
        parameters = [],
        readouts = [],
        view,
      }) => [
        ...mathVisualIdentityIssues(objects, labels),
        ...formulaScopeIssues(objects, planeFormulaFields, parameters),
        ...sliderFormulaIssues(labels, readouts, parameters),
        ...planeBoundsIssues(
          frame,
          objects,
          labels,
          parameterScope(parameters)
        ),
        ...planeResolutionIssues(frame, objects, labels, view),
        ...strictBoundaryIssues(objects),
        ...graphAsParametricIssues(objects),
        ...inventedEdgeIssues(frame, objects),
        ...figureAspectIssues(frame, objects, view),
      ]
    )
  )
);
