import { assert, describe, it } from "@effect/vitest";
import { Array as Arr, Order, Result } from "effect";

import { formulaNames } from "#contracts/math/formula/names";
import { readFormula } from "#contracts/math/formula/parse";

describe("formulaNames", () => {
  it("names every variable and parameter it reads, and no constant", () => {
    const node = readFormula("-a sin(theta) + log_(b)(x) + max(y, 2) - pi e");
    assert.isTrue(Result.isSuccess(node));
    if (Result.isSuccess(node)) {
      assert.deepStrictEqual(
        formulaNames(node.success).pipe(
          Arr.fromIterable,
          Arr.sort(Order.String)
        ),
        ["a", "b", "theta", "x", "y"]
      );
    }
  });
});
