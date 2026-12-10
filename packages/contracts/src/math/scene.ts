import { Array as Arr, BigDecimal } from "effect";

import {
  arcCurvatureUnresolved,
  arcEndpointsUnresolved,
} from "#contracts/math/arc";
import type {
  SceneCoordinate,
  SceneFrame,
  ScenePath,
} from "#contracts/math/coordinate";
import {
  clippedPathCoordinates,
  sceneCoordinate as coordinate,
  frameCoordinates,
  pointCoordinates,
} from "#contracts/math/coordinate";
import {
  cuboidExtents,
  quadraticExtrema,
  radialOffsets,
} from "#contracts/math/extent";
import { isPlaneFormulaPoint } from "#contracts/math/formula/field";
import type {
  PlaneLabelAnchor,
  PlaneMathFrame,
  PlaneMathObject,
} from "#contracts/math/plane";
import type { RenderThreshold } from "#contracts/math/precision";
import {
  axisSpan,
  measureUnresolved,
  quadraticCurvatureUnresolved,
  spanUnresolved,
} from "#contracts/math/precision";
import { decimal, decimalRatio } from "#contracts/math/rational";
import type {
  SpaceLabelAnchor,
  SpaceMathFrame,
  SpaceMathObject,
  SpaceMathView,
} from "#contracts/math/space";

/** Projects exact cardinal extrema from one circle or directed arc. */
function radialCoordinates(
  object: Extract<PlaneMathObject, { readonly kind: "arc" | "circle" }>,
  path: ScenePath,
  threshold: RenderThreshold
): SceneCoordinate[] {
  if (measureUnresolved(object.radius, threshold)) {
    return [];
  }
  if (
    object.kind === "arc" &&
    (arcEndpointsUnresolved(object.radius, object.sweepDegrees, threshold) ||
      arcCurvatureUnresolved(object.radius, object.sweepDegrees, threshold))
  ) {
    return [];
  }
  return Arr.flatMap(radialOffsets(object), (offset) => [
    coordinate(
      "x",
      path,
      decimal(object.center.x).pipe(BigDecimal.sum(offset.x), decimalRatio),
      true,
      offset.error
    ),
    coordinate(
      "y",
      path,
      decimal(object.center.y).pipe(BigDecimal.sum(offset.y), decimalRatio),
      true,
      offset.error
    ),
  ]);
}

/** Owns one stable path for radial geometry-resolution failures. */
export function radialGeometryPath(
  kind: "arc" | "circle",
  index: number
): ScenePath {
  return kind === "arc" ? ["objects", index] : ["objects", index, "radius"];
}

/** Projects the exact endpoints and in-domain vertex of one quadratic. */
function quadraticCoordinates(
  object: Extract<PlaneMathObject, { readonly kind: "quadratic" }>,
  path: ScenePath,
  threshold: RenderThreshold
): SceneCoordinate[] {
  const domainSpan = axisSpan(object.domain);
  if (
    spanUnresolved(object.domain, threshold) ||
    quadraticCurvatureUnresolved(object.coefficients.a, domainSpan, threshold)
  ) {
    return [];
  }
  const { inputAxis } = object;
  const outputAxis = inputAxis === "x" ? "y" : "x";
  return Arr.flatMap(quadraticExtrema(object), ({ input, output }) => [
    coordinate(inputAxis, path, input),
    coordinate(outputAxis, path, output),
  ]);
}

/** Projects the center and exact face coordinates of one cuboid. */
function cuboidCoordinates(
  object: Extract<SpaceMathObject, { readonly kind: "cuboid" }>,
  path: ScenePath
): SceneCoordinate[] {
  return [
    ...pointCoordinates(object.center, [...path, "center"]),
    ...Arr.flatMap(
      cuboidExtents(object),
      ({ axis, center, dimension, extent }) => [
        coordinate(
          axis,
          [...path, "size", dimension],
          decimal(center).pipe(BigDecimal.subtract(extent), decimalRatio)
        ),
        coordinate(
          axis,
          [...path, "size", dimension],
          decimal(center).pipe(BigDecimal.sum(extent), decimalRatio)
        ),
      ]
    ),
  ];
}

/**
 * Projects every finite or frame-clipped coordinate of one scene object. A
 * formula object authors no coordinate: its samples come from its formula.
 */
function objectCoordinates(
  frame: SceneFrame,
  object: PlaneMathObject | SpaceMathObject,
  index: number,
  threshold: RenderThreshold
): SceneCoordinate[] {
  const root: ScenePath = ["objects", index];
  if (object.kind === "point") {
    return pointCoordinates(object.at, [...root, "at"]);
  }
  if (object.kind === "line") {
    const [from, through] = object.through;
    return clippedPathCoordinates(
      frame,
      "line",
      from,
      through,
      root,
      threshold
    );
  }
  if (object.kind === "ray") {
    return clippedPathCoordinates(
      frame,
      "ray",
      object.from,
      object.through,
      root,
      threshold
    );
  }
  if (object.kind === "segment" || object.kind === "vector") {
    return [
      ...pointCoordinates(object.from, [...root, "from"]),
      ...pointCoordinates(object.to, [...root, "to"]),
    ];
  }
  if (object.kind === "polyline" || object.kind === "polygon") {
    return Arr.flatMap(object.vertices, (point, pointIndex) =>
      pointCoordinates(point, [...root, "vertices", pointIndex])
    );
  }
  if (object.kind === "circle" || object.kind === "arc") {
    return [
      ...pointCoordinates(object.center, [...root, "center"]),
      ...radialCoordinates(
        object,
        radialGeometryPath(object.kind, index),
        threshold
      ),
    ];
  }
  if (object.kind === "quadratic") {
    return quadraticCoordinates(object, root, threshold);
  }
  if (object.kind === "prism" || object.kind === "pyramid") {
    return Arr.flatMap(object.base, (point, pointIndex) =>
      pointCoordinates(point, [...root, "base", pointIndex])
    );
  }
  if (object.kind === "cuboid") {
    return cuboidCoordinates(object, root);
  }
  return [];
}

/**
 * Projects all exact label anchors after the objects they annotate. An anchor
 * placed by formulas moves with the sliders, so it holds no exact coordinate.
 */
function labelCoordinates(
  labels: readonly (PlaneLabelAnchor | SpaceLabelAnchor)[]
) {
  return Arr.flatMap(labels, ({ at }, index) =>
    isPlaneFormulaPoint(at) ? [] : pointCoordinates(at, ["labels", index, "at"])
  );
}

/** Projects semantic camera or isometric coordinates before space objects. */
function viewCoordinates(view: SpaceMathView) {
  if (view.kind === "camera") {
    return [
      ...pointCoordinates(view.position, ["view", "position"]),
      ...pointCoordinates(view.target, ["view", "target"]),
    ];
  }
  return view.kind === "isometric" && view.target
    ? pointCoordinates(view.target, ["view", "target"])
    : [];
}

/** Projects one plane scene into a single ordered exact coordinate stream. */
export function planeSceneCoordinates(
  frame: PlaneMathFrame,
  objects: readonly PlaneMathObject[],
  labels: readonly PlaneLabelAnchor[],
  threshold: RenderThreshold
) {
  return [
    ...frameCoordinates(frame),
    ...Arr.flatMap(objects, (object, index) =>
      objectCoordinates(frame, object, index, threshold)
    ),
    ...labelCoordinates(labels),
  ];
}

/** Projects one space scene into a single ordered exact coordinate stream. */
export function spaceSceneCoordinates(
  frame: SpaceMathFrame,
  objects: readonly SpaceMathObject[],
  labels: readonly SpaceLabelAnchor[],
  view: SpaceMathView,
  threshold: RenderThreshold
) {
  return [
    ...frameCoordinates(frame),
    ...viewCoordinates(view),
    ...Arr.flatMap(objects, (object, index) =>
      objectCoordinates(frame, object, index, threshold)
    ),
    ...labelCoordinates(labels),
  ];
}
