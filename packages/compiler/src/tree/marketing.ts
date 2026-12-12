import {
  ContentKeySchema,
  CorpusSourcePathSchema,
} from "@nakafa/aksara-contracts/ids";
import { PagePresentationSchema } from "@nakafa/aksara-contracts/projection/page";
import { RendererDomainSchema } from "@nakafa/aksara-contracts/renderer/domain";
import type { ContentTreeElement } from "@nakafa/aksara-contracts/tree";
import { MARKETING_VISUAL_NAMES } from "@nakafa/aksara-contracts/visual/marketing";
import { Array as Arr, Effect, HashSet, Option, Schema } from "effect";
import type { AssessmentSite } from "#compiler/assessment/error";
import { VisualPropsError } from "#compiler/errors";
import { AuthoredMetadataSchema } from "#compiler/metadata";
import { elementsOf } from "#compiler/tree/catalog";

const MARKETING_COMPONENTS = HashSet.fromIterable<string>(
  MARKETING_VISUAL_NAMES
);
const decodePresentation = Schema.decodeUnknownOption(PagePresentationSchema);

const MarketingTreeContextSchema = Schema.Struct({
  contentKey: ContentKeySchema,
  metadata: AuthoredMetadataSchema,
  rendererDomain: RendererDomainSchema,
  sourcePath: CorpusSourcePathSchema,
});

/** Context checked when validating where marketing components may appear. */
export type MarketingTreeContext = typeof MarketingTreeContextSchema.Type;

/** Builds a typed VisualPropsError for one marketing structure violation. */
function marketingViolation(
  site: AssessmentSite,
  component: string,
  issue: string
) {
  return new VisualPropsError({
    ...site,
    component,
    issue,
    reason: "props",
  });
}

/** Fails when one live product showcase appears twice on the same page. */
const checkDistinctShowcases = Effect.fn(
  "AksaraCompiler.checkDistinctShowcases"
)(function* (
  site: AssessmentSite,
  marketingElements: readonly ContentTreeElement[]
) {
  const showcases = Arr.map(marketingElements, ({ props }) =>
    String(props.showcase)
  );
  const repeated = Arr.findFirst(
    showcases,
    (showcase) =>
      Arr.filter(showcases, (other) => other === showcase).length > 1
  );
  if (Option.isSome(repeated)) {
    return yield* marketingViolation(
      site,
      "ProductShowcase",
      `ProductShowcase "${repeated.value}" appears more than once on this page. Show each live widget once.`
    );
  }
});

/**
 * Enforces Aksara's marketing page guardrails on an evaluated content tree:
 * - Marketing components are forbidden outside the `site` renderer domain and
 *   forbidden on non-marketing pages (protecting lessons, articles, and legal pages).
 * - Each live `ProductShowcase` widget appears at most once on a page.
 *
 * Everything else on a marketing page is plain MDX, and the page draws its
 * hero, FAQ, and closing band from metadata.
 */
export const checkMarketingTree = Effect.fn(
  "AksaraCompiler.checkMarketingTree"
)(function* (tree: ContentTreeElement, context: MarketingTreeContext) {
  const site: AssessmentSite = {
    contentKey: context.contentKey,
    sourcePath: context.sourcePath,
  };
  const marketingElements = Arr.filter(elementsOf(tree), ({ name }) =>
    HashSet.has(MARKETING_COMPONENTS, name)
  );
  const [firstMarketing] = marketingElements;

  if (context.rendererDomain !== "site") {
    if (firstMarketing !== undefined) {
      return yield* marketingViolation(
        site,
        firstMarketing.name,
        `Marketing components may only appear in site pages, not in domain "${context.rendererDomain}".`
      );
    }
    return;
  }

  const presentation = Option.getOrUndefined(
    decodePresentation(context.metadata.presentation)
  );
  if (presentation !== "marketing") {
    if (firstMarketing !== undefined) {
      return yield* marketingViolation(
        site,
        firstMarketing.name,
        'Marketing components require presentation: "marketing" in page metadata.'
      );
    }
    return;
  }

  yield* checkDistinctShowcases(site, marketingElements);
});
