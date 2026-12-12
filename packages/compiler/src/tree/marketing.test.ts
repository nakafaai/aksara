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

const heading = element("h2", {}, ["See cause and effect directly"]);
const paragraph = element("p", {}, ["Interactive STEM visuals help."]);
const lessonShowcase = element("ProductShowcase", { showcase: "lesson" });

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
    "accepts a marketing page of plain MDX with distinct live showcases",
    () =>
      checkMarketingTree(
        element("fragment", {}, [
          lessonShowcase,
          heading,
          paragraph,
          element("ProductShowcase", { showcase: "tryout" }),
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
          element("fragment", {}, [lessonShowcase]),
          {
            ...sitePage,
            metadata: marketingMetadata,
            rendererDomain: "biology",
          }
        ).pipe(Effect.flip);
        const legal = yield* checkMarketingTree(
          element("fragment", {}, [lessonShowcase]),
          {
            ...sitePage,
            metadata: { presentation: "legal" },
            rendererDomain: "site",
          }
        ).pipe(Effect.flip);

        assert.strictEqual(nonSite.component, "ProductShowcase");
        assert.include(nonSite.issue ?? "", 'domain "biology"');
        assert.strictEqual(legal.component, "ProductShowcase");
        assert.include(legal.issue ?? "", 'presentation: "marketing"');
      })
  );

  it.effect("rejects a live showcase repeated on one page", () =>
    Effect.gen(function* () {
      const repeated = yield* checkMarketingTree(
        element("fragment", {}, [lessonShowcase, heading, lessonShowcase]),
        {
          ...sitePage,
          metadata: marketingMetadata,
          rendererDomain: "site",
        }
      ).pipe(Effect.flip);

      assert.strictEqual(repeated.component, "ProductShowcase");
      assert.include(repeated.issue ?? "", '"lesson" appears more than once');
    })
  );
});
