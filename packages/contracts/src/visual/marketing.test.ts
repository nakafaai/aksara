import { describe, expect, it } from "@effect/vitest";
import { decodeStrict, failsStrict } from "#contracts/test/assessment/document";
import { assessmentVisuals } from "#contracts/visual/catalog";
import {
  MARKETING_SHOWCASES,
  MARKETING_VISUAL_NAMES,
} from "#contracts/visual/marketing";

describe("marketing visual catalog", () => {
  it("keeps only the live ProductShowcase widget as a marketing component", () => {
    expect(MARKETING_VISUAL_NAMES).toEqual(["ProductShowcase"]);
    expect(MARKETING_SHOWCASES).toContain("tryout");
  });

  it("accepts a known showcase and refuses unknown widgets or extra props", () => {
    const showcase = { showcase: "lesson" as const };

    expect(
      decodeStrict(assessmentVisuals.ProductShowcase.props, showcase)
    ).toEqual(showcase);
    expect(
      failsStrict(assessmentVisuals.ProductShowcase.props, {
        showcase: "carousel",
      })
    ).toBe(true);
    expect(
      failsStrict(assessmentVisuals.ProductShowcase.props, {
        ...showcase,
        ninaAct: "waving",
      })
    ).toBe(true);
  });
});
