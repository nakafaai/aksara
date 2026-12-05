import { describe, expect, it } from "@effect/vitest";
import { Array as Arr, Record as Rec } from "effect";
import {
  decodeStrict,
  failsStrict,
  text,
} from "#contracts/test/assessment/document";
import { assessmentVisuals } from "#contracts/visual/catalog";
import {
  AUDIENCE_CLOSING_NINA_ACT,
  MARKETING_SHOWCASES,
  MARKETING_VISUAL_NAMES,
  SHOWCASE_NINA_ACTS,
} from "#contracts/visual/marketing";
import { NINA_ACTS } from "#contracts/visual/nina";

describe("marketing visual catalog", () => {
  it("accepts centered MarketingHero props and refuses split layouts or eyebrows", () => {
    const hero = {
      lead: "Spin 3D molecules and test trajectories inside the lesson itself.",
      ninaAct: "exploring" as const,
      primaryAction: { label: "Explore curricula", target: "curricula" },
      secondaryAction: { anchor: "#lesson-showcase", label: "Try a lab" },
      title: [text("Understand the physics before memorizing formulas")],
    };
    const validHero = { ...hero, ninaAct: "glowing" as const };

    expect(
      decodeStrict(assessmentVisuals.MarketingHero.props, validHero)
    ).toEqual(validHero);
    expect(failsStrict(assessmentVisuals.MarketingHero.props, hero)).toBe(true);
    expect(
      failsStrict(assessmentVisuals.MarketingHero.props, {
        ...validHero,
        layout: "split",
      })
    ).toBe(true);
    expect(
      failsStrict(assessmentVisuals.MarketingHero.props, {
        ...validHero,
        eyebrow: "3D Labs",
      })
    ).toBe(true);
    expect(
      failsStrict(assessmentVisuals.MarketingHero.props, {
        ...validHero,
        primaryAction: {
          anchor: "#demo",
          label: "Both destinations",
          target: "curricula",
        },
      })
    ).toBe(true);
    expect(
      failsStrict(assessmentVisuals.MarketingHero.props, {
        ...validHero,
        primaryAction: { label: "Neither destination" },
      })
    ).toBe(true);
  });

  it("validates ComparisonTable, FitVerdict, MarketingSection, ProductShowcase, and MarketingCta", () => {
    const table = {
      competitorLabel: "Competitor",
      dimensionLabel: "Dimension",
      methodologyNote: "Figures come from public pricing pages.",
      nakafaLabel: "Nakafa",
      rows: [
        {
          competitor: "Subscription required",
          dimension: "Lesson access",
          nakafa: "Free in 4 languages",
        },
        {
          competitor: "Pre-recorded videos",
          dimension: "STEM visuals",
          nakafa: "Interactive 3D labs",
        },
        {
          competitor: "Separate bundles",
          dimension: "Pricing",
          nakafa: "One transparent tier",
        },
      ],
    };
    const verdict = {
      competitorPoints: ["Point one", "Point two"],
      competitorSummary: "Choose them for live classes.",
      competitorTitle: "When Competitor fits better",
      nakafaPoints: ["Point one", "Point two"],
      nakafaSummary: "Choose Nakafa for calm self-study.",
      nakafaTitle: "When Nakafa fits better",
    };
    const section = {
      id: "deep-dive",
      lead: "Calm structured reading.",
      ninaAct: "searching" as const,
      title: "Why visual intuition lasts longer",
      tone: "dark" as const,
    };
    const showcase = { showcase: "lesson" as const };
    const cta = {
      lead: "Open any subject without a card.",
      ninaAct: "waving" as const,
      primaryAction: { label: "Start learning", target: "curricula" as const },
      title: "Ready to learn calmly?",
    };

    expect(
      decodeStrict(assessmentVisuals.ComparisonTable.props, table)
    ).toEqual(table);
    expect(
      failsStrict(assessmentVisuals.ComparisonTable.props, {
        ...table,
        rows: Arr.take(table.rows, 2),
      })
    ).toBe(true);
    expect(decodeStrict(assessmentVisuals.FitVerdict.props, verdict)).toEqual(
      verdict
    );
    expect(
      failsStrict(assessmentVisuals.FitVerdict.props, {
        ...verdict,
        nakafaPoints: ["Only one"],
      })
    ).toBe(true);
    expect(
      decodeStrict(assessmentVisuals.MarketingSection.props, section)
    ).toEqual(section);
    expect(
      decodeStrict(assessmentVisuals.ProductShowcase.props, showcase)
    ).toEqual(showcase);
    expect(decodeStrict(assessmentVisuals.MarketingCta.props, cta)).toEqual(
      cta
    );
    expect(NINA_ACTS).toHaveLength(135);
    expect(MARKETING_VISUAL_NAMES).toHaveLength(6);
    expect(Rec.keys(SHOWCASE_NINA_ACTS)).toEqual([...MARKETING_SHOWCASES]);
    expect(AUDIENCE_CLOSING_NINA_ACT).toEqual({
      consumer: "juggling",
      school: "ringing",
    });
  });
});
