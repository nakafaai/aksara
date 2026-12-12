import { Schema } from "effect";

import {
  hasUniquePositions,
  MathAxisRangeSchema,
  MathViewPaddingSchema,
  mathVisualIdentityIssues,
  PositiveMeasureSchema,
  SpacePointSchema,
  sameSpacePoint,
} from "#contracts/math/base";
import { spaceBoundsIssues } from "#contracts/math/bounds";
import { FormulaParameterSchema } from "#contracts/math/formula/field";
import {
  formulaScopeIssues,
  parameterScope,
  spaceFormulaFields,
} from "#contracts/math/formula/scope";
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
import { spaceResolutionIssues } from "#contracts/math/resolution";
import { SpaceSolidObjectSchemas } from "#contracts/math/solid";
import { hasCoplanarArea } from "#contracts/math/vector";

const SpacePointObjectSchema = Schema.Struct({
  ...MathObjectFields,
  at: SpacePointSchema,
  kind: Schema.Literal("point"),
});

const SpacePathSchema = Schema.TupleWithRest(
  Schema.Tuple([SpacePointSchema, SpacePointSchema]),
  [SpacePointSchema]
);

const SpaceShapeSchema = Schema.TupleWithRest(
  Schema.Tuple([SpacePointSchema, SpacePointSchema, SpacePointSchema]),
  [SpacePointSchema]
);

const SpaceLineObjectSchema = Schema.Struct({
  ...MathObjectFields,
  ...MathStrokeFields,
  kind: Schema.Literal("line"),
  through: Schema.Tuple([SpacePointSchema, SpacePointSchema]),
}).pipe(
  Schema.check(
    Schema.makeFilter(({ through: [from, to] }) => !sameSpacePoint(from, to), {
      message: MATH_LINE_MESSAGE,
    })
  )
);

const SpaceRayObjectSchema = Schema.Struct({
  ...MathObjectFields,
  ...MathStrokeFields,
  from: SpacePointSchema,
  kind: Schema.Literal("ray"),
  through: SpacePointSchema,
}).pipe(
  Schema.check(
    Schema.makeFilter(({ from, through }) => !sameSpacePoint(from, through), {
      message: MATH_RAY_MESSAGE,
    })
  )
);

const SpaceSegmentObjectSchema = Schema.Struct({
  ...MathObjectFields,
  ...MathStrokeFields,
  from: SpacePointSchema,
  kind: Schema.Literal("segment"),
  to: SpacePointSchema,
}).pipe(
  Schema.check(
    Schema.makeFilter(({ from, to }) => !sameSpacePoint(from, to), {
      message: MATH_SEGMENT_MESSAGE,
    })
  )
);

/**
 * An arrow from its tail to its head, such as a displacement, a force, or a
 * position vector: a segment that ends in an arrowhead.
 */
const SpaceVectorObjectSchema = Schema.Struct({
  ...MathObjectFields,
  from: SpacePointSchema,
  kind: Schema.Literal("vector"),
  to: SpacePointSchema,
}).pipe(
  Schema.check(
    Schema.makeFilter(({ from, to }) => !sameSpacePoint(from, to), {
      message: MATH_VECTOR_MESSAGE,
    })
  )
);

const SpacePolylineObjectSchema = Schema.Struct({
  ...MathObjectFields,
  ...MathStrokeFields,
  kind: Schema.Literal("polyline"),
  vertices: SpacePathSchema,
}).pipe(
  Schema.check(
    Schema.makeFilter(
      ({ vertices }) => hasUniquePositions(vertices, sameSpacePoint),
      { message: MATH_POLYLINE_MESSAGE }
    )
  )
);

const SpacePolygonObjectSchema = Schema.Struct({
  ...MathObjectFields,
  kind: Schema.Literal("polygon"),
  vertices: SpaceShapeSchema,
}).pipe(
  Schema.check(
    Schema.makeFilter(
      ({ vertices }) =>
        hasUniquePositions(vertices, sameSpacePoint) &&
        hasCoplanarArea(vertices),
      {
        message:
          "Expected unique, coplanar vertices forming a non-degenerate polygon.",
      }
    )
  )
);

/**
 * Axis-aligned cuboid whose length spans x, height spans y, and width spans z.
 */
const SpaceCuboidObjectSchema = Schema.Struct({
  ...MathObjectFields,
  center: SpacePointSchema,
  kind: Schema.Literal("cuboid"),
  size: Schema.Struct({
    height: PositiveMeasureSchema,
    length: PositiveMeasureSchema,
    width: PositiveMeasureSchema,
  }),
});

/** Mathematical objects supported by a Cartesian space scene. */
export const SpaceMathObjectSchema = Schema.Union([
  ...SpaceSolidObjectSchemas,
  SpaceCuboidObjectSchema,
  SpaceLineObjectSchema,
  SpacePointObjectSchema,
  SpacePolygonObjectSchema,
  SpacePolylineObjectSchema,
  SpaceRayObjectSchema,
  SpaceSegmentObjectSchema,
  SpaceVectorObjectSchema,
]);
export type SpaceMathObject = typeof SpaceMathObjectSchema.Type;

/** Exact Cartesian frame presented behind a space construction. */
export const SpaceMathFrameSchema = Schema.Struct({
  kind: Schema.Literal("cartesian"),
  x: MathAxisRangeSchema,
  y: MathAxisRangeSchema,
  z: MathAxisRangeSchema,
});
export type SpaceMathFrame = typeof SpaceMathFrameSchema.Type;

const SpaceFitViewSchema = Schema.Struct({
  kind: Schema.Literal("fit"),
  padding: Schema.optionalKey(MathViewPaddingSchema),
});

const SpaceIsometricViewSchema = Schema.Struct({
  kind: Schema.Literal("isometric"),
  target: Schema.optionalKey(SpacePointSchema),
});

const SpaceCameraViewSchema = Schema.Struct({
  kind: Schema.Literal("camera"),
  position: SpacePointSchema,
  target: SpacePointSchema,
}).pipe(
  Schema.check(
    Schema.makeFilter(
      ({ position, target }) => !sameSpacePoint(position, target),
      { message: "Expected distinct camera position and target." }
    )
  )
);

/** Minimal semantic views supported by one space scene. */
export const SpaceMathViewSchema = Schema.Union([
  SpaceCameraViewSchema,
  SpaceFitViewSchema,
  SpaceIsometricViewSchema,
]);
export type SpaceMathView = typeof SpaceMathViewSchema.Type;

/** One coordinate anchor resolved against a separate rich-label map. */
export const SpaceLabelAnchorSchema = SpacePointSchema.pipe(
  mathLabelAnchorFields,
  Schema.Struct
);
export type SpaceLabelAnchor = typeof SpaceLabelAnchorSchema.Type;

/** Complete stable space visual before rich labels are attached. */
export const SpaceMathVisualSchema = Schema.Struct({
  frame: SpaceMathFrameSchema,
  labels: SpaceLabelAnchorSchema.pipe(Schema.Array, Schema.optionalKey),
  objects: Schema.NonEmptyArray(SpaceMathObjectSchema),
  parameters: FormulaParameterSchema.pipe(Schema.Array, Schema.optionalKey),
  space: Schema.Literal("space"),
  view: SpaceMathViewSchema,
}).pipe(
  Schema.check(
    Schema.makeFilter(
      ({ frame, labels = [], objects, parameters = [], view }) => [
        ...mathVisualIdentityIssues(objects, labels),
        ...formulaScopeIssues(objects, spaceFormulaFields, parameters),
        ...spaceBoundsIssues(
          frame,
          objects,
          labels,
          view,
          parameterScope(parameters)
        ),
        ...spaceResolutionIssues(frame, objects, labels, view),
      ]
    )
  )
);
