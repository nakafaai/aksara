import { BigDecimal, Array as EffectArray, Record as Rec } from "effect";

import type { PlanePoint, SpacePoint } from "#contracts/math/base";
import type { AxisRange } from "#contracts/math/extent";
import type {
  AxisTraversal,
  InfinitePathKind,
} from "#contracts/math/intersection";
import { infinitePathInterval } from "#contracts/math/intersection";
import type { ExactRatio } from "#contracts/math/rational";
import { decimal, makeRatio } from "#contracts/math/rational";

const FLOAT32_RESOLUTION = BigDecimal.fromStringUnsafe(
  "0.00000011920928955078125"
);
const TWO = BigDecimal.fromBigInt(2n);
const FOUR = BigDecimal.fromBigInt(4n);

export type RenderThreshold = BigDecimal.BigDecimal;

/** Returns the exact width of one finite authored axis. */
export function axisSpan(range: AxisRange) {
  return BigDecimal.subtract(decimal(range.max), decimal(range.min));
}

/** Checks one exact axis width against the shared render threshold. */
export function spanUnresolved(range: AxisRange, threshold: RenderThreshold) {
  return BigDecimal.isLessThan(axisSpan(range), threshold);
}

/** Checks one non-zero measurement against the shared render threshold. */
export function measureUnresolved(value: number, threshold: RenderThreshold) {
  return decimalMeasureUnresolved(decimal(value), threshold);
}

/** Checks one exact non-zero measurement against the render threshold. */
function decimalMeasureUnresolved(
  value: BigDecimal.BigDecimal,
  threshold: RenderThreshold
) {
  const measure = BigDecimal.abs(value);
  return (
    !BigDecimal.isZero(measure) && BigDecimal.isLessThan(measure, threshold)
  );
}

/** Resolves 2^-23 of the complete translation-invariant render envelope. */
export function renderThreshold(
  ranges: readonly [AxisRange, AxisRange, ...AxisRange[]],
  padding: number,
  envelopePairs: readonly (readonly [number, number])[] = []
) {
  const [firstRange, ...remainingRanges] = ranges;
  let extent = axisSpan(firstRange);
  for (const range of remainingRanges) {
    extent = BigDecimal.max(extent, axisSpan(range));
  }
  for (const [left, right] of envelopePairs) {
    const externalDelta = decimal(left).pipe(
      BigDecimal.subtract(decimal(right)),
      BigDecimal.abs
    );
    extent = BigDecimal.max(extent, externalDelta);
  }
  const padded = BigDecimal.sum(
    extent,
    BigDecimal.multiply(decimal(padding), TWO)
  );
  return BigDecimal.multiply(padded, FLOAT32_RESOLUTION);
}

/** Includes both view coordinates, their separation, and one frame axis. */
export function axisEnvelopePairs(
  range: AxisRange,
  left: number,
  right: number
): readonly (readonly [number, number])[] {
  return [
    [left, right],
    [left, range.min],
    [left, range.max],
    [right, range.min],
    [right, range.max],
  ];
}

/** Subtracts two exact path parameters without dividing either ratio. */
function ratioDifference(left: ExactRatio, right: ExactRatio) {
  return makeRatio(
    left.numerator.pipe(
      BigDecimal.multiply(right.denominator),
      BigDecimal.subtract(
        BigDecimal.multiply(right.numerator, left.denominator)
      )
    ),
    BigDecimal.multiply(left.denominator, right.denominator)
  );
}

/** Checks that the frame-visible portion of one infinite path remains visible. */
export function visiblePathResolvable(
  kind: InfinitePathKind,
  axes: readonly AxisTraversal[],
  threshold: RenderThreshold
) {
  const interval = infinitePathInterval(kind, axes);
  if (!(interval?.entry && interval.exit)) {
    return false;
  }
  const parameterSpan = ratioDifference(interval.exit, interval.entry);
  let hasVisibleExtent = false;
  for (const axis of axes) {
    const direction = decimal(axis.through).pipe(
      BigDecimal.subtract(decimal(axis.start)),
      BigDecimal.abs
    );
    const visibleNumerator = parameterSpan.numerator.pipe(
      BigDecimal.abs,
      BigDecimal.multiply(direction)
    );
    if (BigDecimal.isZero(visibleNumerator)) {
      continue;
    }
    hasVisibleExtent = true;
    if (
      BigDecimal.isLessThan(
        visibleNumerator,
        BigDecimal.multiply(threshold, parameterSpan.denominator)
      )
    ) {
      return false;
    }
  }
  return hasVisibleExtent;
}

/** Checks whether any non-zero polygon altitude collapses in the renderer. */
export function polygonAltitudeUnresolved(
  vertices: readonly [
    PlanePoint | SpacePoint,
    PlanePoint | SpacePoint,
    PlanePoint | SpacePoint,
    ...(PlanePoint | SpacePoint)[],
  ],
  threshold: RenderThreshold
) {
  const exact = EffectArray.map(vertices, (point) => ({
    x: decimal(point.x),
    y: decimal(point.y),
    z: decimal("z" in point ? point.z : 0),
  }));
  const thresholdSquared = BigDecimal.multiply(threshold, threshold);
  return EffectArray.some(exact, (point, index) => {
    const previous = EffectArray.getUnsafe(
      exact,
      (index + exact.length - 1) % exact.length
    );
    const next = EffectArray.getUnsafe(exact, (index + 1) % exact.length);
    const baseline = {
      x: BigDecimal.subtract(next.x, previous.x),
      y: BigDecimal.subtract(next.y, previous.y),
      z: BigDecimal.subtract(next.z, previous.z),
    };
    const offset = {
      x: BigDecimal.subtract(point.x, previous.x),
      y: BigDecimal.subtract(point.y, previous.y),
      z: BigDecimal.subtract(point.z, previous.z),
    };
    const cross = {
      x: baseline.y.pipe(
        BigDecimal.multiply(offset.z),
        BigDecimal.subtract(BigDecimal.multiply(baseline.z, offset.y))
      ),
      y: baseline.z.pipe(
        BigDecimal.multiply(offset.x),
        BigDecimal.subtract(BigDecimal.multiply(baseline.x, offset.z))
      ),
      z: baseline.x.pipe(
        BigDecimal.multiply(offset.y),
        BigDecimal.subtract(BigDecimal.multiply(baseline.y, offset.x))
      ),
    };
    const crossSquared = BigDecimal.sumAll(
      EffectArray.map(Rec.values(cross), (value) =>
        BigDecimal.multiply(value, value)
      )
    );
    if (BigDecimal.isZero(crossSquared)) {
      return false;
    }
    const baselineSquared = BigDecimal.sumAll(
      EffectArray.map(Rec.values(baseline), (value) =>
        BigDecimal.multiply(value, value)
      )
    );
    return BigDecimal.isLessThan(
      crossSquared,
      BigDecimal.multiply(thresholdSquared, baselineSquared)
    );
  });
}

/** Checks exact quadratic curvature without relying on renderer sampling. */
export function quadraticCurvatureUnresolved(
  coefficient: number,
  domainSpan: BigDecimal.BigDecimal,
  threshold: RenderThreshold
) {
  const curvature = decimal(coefficient).pipe(
    BigDecimal.abs,
    BigDecimal.multiply(BigDecimal.multiply(domainSpan, domainSpan))
  );
  return BigDecimal.isLessThan(curvature, BigDecimal.multiply(threshold, FOUR));
}
