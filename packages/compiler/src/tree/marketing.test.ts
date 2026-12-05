import { assert, describe, it } from "@effect/vitest";
import {
  ContentKeySchema,
  CorpusSourcePathSchema,
} from "@nakafa/aksara-contracts/ids";
import type { ContentTreeElement } from "@nakafa/aksara-contracts/tree";
import { Effect } from "effect";
import { checkMarketingTree } from "#compiler/tree/marketing";

const sitePage = {
  contentKey: ContentKeySchema.make("pages/features-3d-labs"),
  sourcePath: CorpusSourcePathSchema.make(
    "packages/corpus/pages/features-3d-labs/en.mdx"
  ),
};

const marketingMetadata = {
  audience: "consumer",
  presentation: "marketing",
};

/** Builds one element of a content tree for compiler policy tests. */
function element(
  name: string,
  props: ContentTreeElement["props"],
  children: ContentTreeElement["children"] = []
): ContentTreeElement {
  return { $node: "element", children, name, props };
}

const validHero = element("MarketingHero", {
  lead: "Spin 3D models inside the lesson.",
  ninaAct: "glowing",
  primaryAction: { label: "Explore curricula", target: "curricula" },
  title: "Understand physics visually",
});

const validSection = element(
  "MarketingSection",
  {
    id: "visual-intuition",
    ninaAct: "searching",
    title: "See cause and effect directly",
  },
  [element("p", {}, ["Interactive STEM visuals help concepts stick."])]
);

describe("checkMarketingTree", () => {
  it.effect(
    "accepts plain lessons and legal pages without marketing visuals",
    () =>
      Effect.gen(function* () {
        yield* checkMarketingTree(
          element("fragment", {}, [element("p", {}, ["Lesson text."])]),
          {
            ...sitePage,
            metadata: {},
            rendererDomain: "physics",
          }
        );
        yield* checkMarketingTree(
          element("fragment", {}, [element("p", {}, ["Legal text."])]),
          {
            ...sitePage,
            metadata: {},
            rendererDomain: "site",
          }
        );
      })
  );

  it.effect(
    "accepts a marketing page with one hero, sections, showcase, and distinct Nina acts",
    () =>
      checkMarketingTree(
        element("fragment", {}, [
          validHero,
          element("ProductShowcase", { showcase: "lesson" }),
          validSection,
          element("MarketingCta", {
            lead: "Open any subject free.",
            ninaAct: "waving",
            primaryAction: { label: "Start learning", target: "curricula" },
            title: "Start calmly today",
          }),
        ]),
        {
          ...sitePage,
          metadata: marketingMetadata,
          rendererDomain: "site",
        }
      )
  );

  it.effect(
    "rejects marketing components in non-site domains and non-marketing site pages",
    () =>
      Effect.gen(function* () {
        const nonSite = yield* checkMarketingTree(
          element("fragment", {}, [validHero]),
          {
            ...sitePage,
            metadata: marketingMetadata,
            rendererDomain: "biology",
          }
        ).pipe(Effect.flip);
        const legal = yield* checkMarketingTree(
          element("fragment", {}, [validHero]),
          {
            ...sitePage,
            metadata: { presentation: "legal" },
            rendererDomain: "site",
          }
        ).pipe(Effect.flip);

        assert.strictEqual(nonSite.component, "MarketingHero");
        assert.include(nonSite.issue ?? "", 'domain "biology"');
        assert.strictEqual(legal.component, "MarketingHero");
        assert.include(legal.issue ?? "", 'presentation: "marketing"');
      })
  );

  it.effect(
    "requires exactly one MarketingHero and at least one MarketingSection",
    () =>
      Effect.gen(function* () {
        const noHero = yield* checkMarketingTree(
          element("fragment", {}, [validSection]),
          {
            ...sitePage,
            metadata: marketingMetadata,
            rendererDomain: "site",
          }
        ).pipe(Effect.flip);
        const twoHeroes = yield* checkMarketingTree(
          element("fragment", {}, [validHero, validHero, validSection]),
          {
            ...sitePage,
            metadata: marketingMetadata,
            rendererDomain: "site",
          }
        ).pipe(Effect.flip);
        const noSection = yield* checkMarketingTree(
          element("fragment", {}, [validHero]),
          {
            ...sitePage,
            metadata: marketingMetadata,
            rendererDomain: "site",
          }
        ).pipe(Effect.flip);

        assert.include(noHero.issue ?? "", "must include one MarketingHero");
        assert.include(twoHeroes.issue ?? "", "only one MarketingHero");
        assert.include(noSection.issue ?? "", "at least one MarketingSection");
      })
  );

  it.effect(
    "rejects duplicate Nina acts across sections, embedded showcases, and closing bands",
    () =>
      Effect.gen(function* () {
        const dupSection = yield* checkMarketingTree(
          element("fragment", {}, [
            validHero,
            element("MarketingSection", {
              id: "repeat",
              ninaAct: "glowing",
              title: "Repeated hero act",
            }),
          ]),
          {
            ...sitePage,
            metadata: marketingMetadata,
            rendererDomain: "site",
          }
        ).pipe(Effect.flip);
        const dupShowcase = yield* checkMarketingTree(
          element("fragment", {}, [
            element("MarketingHero", {
              ...validHero.props,
              ninaAct: "painting",
            }),
            element("ProductShowcase", { showcase: "lesson" }),
            validSection,
          ]),
          {
            ...sitePage,
            metadata: marketingMetadata,
            rendererDomain: "site",
          }
        ).pipe(Effect.flip);
        const dupClosing = yield* checkMarketingTree(
          element("fragment", {}, [
            element("MarketingHero", {
              ...validHero.props,
              ninaAct: "juggling",
            }),
            validSection,
          ]),
          {
            ...sitePage,
            metadata: marketingMetadata,
            rendererDomain: "site",
          }
        ).pipe(Effect.flip);
        const schoolAudienceNoDup = yield* checkMarketingTree(
          element("fragment", {}, [
            validHero,
            element("ProductShowcase", { showcase: "invalid-ignored" }),
            validSection,
          ]),
          {
            ...sitePage,
            metadata: { presentation: "marketing" },
            rendererDomain: "site",
          }
        ).pipe(Effect.as("ok"));

        assert.include(dupSection.issue ?? "", '"glowing"');
        assert.include(dupShowcase.issue ?? "", '"painting"');
        assert.include(dupClosing.issue ?? "", '"juggling"');
        assert.strictEqual(schoolAudienceNoDup, "ok");
      })
  );
});
