import {
  ContentKeySchema,
  CorpusSourcePathSchema,
} from "@nakafa/aksara-contracts/ids";
import {
  PageAudienceSchema,
  PagePresentationSchema,
} from "@nakafa/aksara-contracts/projection/page";
import { RendererDomainSchema } from "@nakafa/aksara-contracts/renderer/domain";
import type { ContentTreeElement } from "@nakafa/aksara-contracts/tree";
import {
  AUDIENCE_CLOSING_NINA_ACT,
  MARKETING_VISUAL_NAMES,
  MarketingShowcaseSchema,
  SHOWCASE_NINA_ACTS,
} from "@nakafa/aksara-contracts/visual/marketing";
import type { NinaAct } from "@nakafa/aksara-contracts/visual/nina";
import { NinaActSchema } from "@nakafa/aksara-contracts/visual/nina";
import {
  Array as Arr,
  Effect,
  HashSet,
  MutableHashMap,
  Option,
  Schema,
} from "effect";
import type { AssessmentSite } from "#compiler/assessment/error";
import { VisualPropsError } from "#compiler/errors";
import { AuthoredMetadataSchema } from "#compiler/metadata";
import { elementsOf } from "#compiler/tree/catalog";

const MARKETING_COMPONENTS = HashSet.fromIterable<string>(
  MARKETING_VISUAL_NAMES
);
const decodePresentation = Schema.decodeUnknownOption(PagePresentationSchema);
const decodeAudience = Schema.decodeUnknownOption(PageAudienceSchema);
const decodeNinaAct = Schema.decodeUnknownOption(NinaActSchema);
const decodeShowcase = Schema.decodeUnknownOption(MarketingShowcaseSchema);

const MarketingTreeContextSchema = Schema.Struct({
  contentKey: ContentKeySchema,
  metadata: AuthoredMetadataSchema,
  rendererDomain: RendererDomainSchema,
  sourcePath: CorpusSourcePathSchema,
});

/** Context checked when validating marketing page structure and Nina act uniqueness. */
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

/** Records one Nina act for a page and fails when the same act appears twice. */
function claimNinaAct(
  seen: MutableHashMap.MutableHashMap<NinaAct, string>,
  site: AssessmentSite,
  component: string,
  act: NinaAct,
  source: string
) {
  const existing = MutableHashMap.get(seen, act);
  if (Option.isSome(existing)) {
    return Effect.fail(
      marketingViolation(
        site,
        component,
        `Nina act "${act}" is already used on this page by ${existing.value}. Choose a distinct act for every section.`
      )
    );
  }
  MutableHashMap.set(seen, act, source);
  return Effect.void;
}

/** Checks that a marketing page declares exactly one MarketingHero and at least one MarketingSection. */
const checkMarketingStructure = Effect.fn(
  "AksaraCompiler.checkMarketingStructure"
)(function* (
  site: AssessmentSite,
  marketingElements: readonly ContentTreeElement[]
) {
  const heroes = Arr.filter(
    marketingElements,
    ({ name }) => name === "MarketingHero"
  );
  if (heroes.length !== 1) {
    return yield* marketingViolation(
      site,
      "MarketingHero",
      heroes.length === 0
        ? "Marketing pages must include one MarketingHero."
        : "Marketing pages may include only one MarketingHero."
    );
  }
  const sections = Arr.filter(
    marketingElements,
    ({ name }) => name === "MarketingSection"
  );
  if (sections.length === 0) {
    return yield* marketingViolation(
      site,
      "MarketingSection",
      "Marketing pages must include at least one MarketingSection."
    );
  }
});

/** Checks that no Nina act repeats across hero, sections, CTAs, showcases, or the closing band. */
const checkUniqueNinaActs = Effect.fn("AksaraCompiler.checkUniqueNinaActs")(
  function* (
    site: AssessmentSite,
    context: MarketingTreeContext,
    marketingElements: readonly ContentTreeElement[]
  ) {
    const seenActs = MutableHashMap.empty<NinaAct, string>();
    const audience = Option.getOrUndefined(
      decodeAudience(context.metadata.audience)
    );
    if (audience !== undefined) {
      MutableHashMap.set(
        seenActs,
        AUDIENCE_CLOSING_NINA_ACT[audience],
        `${audience} closing band`
      );
    }

    for (const element of marketingElements) {
      const act = decodeNinaAct(element.props.ninaAct);
      if (Option.isSome(act)) {
        yield* claimNinaAct(
          seenActs,
          site,
          element.name,
          act.value,
          element.name
        );
      }
      if (element.name !== "ProductShowcase") {
        continue;
      }
      const showcase = decodeShowcase(element.props.showcase);
      if (Option.isNone(showcase)) {
        continue;
      }
      for (const builtInAct of SHOWCASE_NINA_ACTS[showcase.value]) {
        yield* claimNinaAct(
          seenActs,
          site,
          "ProductShowcase",
          builtInAct,
          `ProductShowcase(${showcase.value})`
        );
      }
    }
  }
);

/**
 * Enforces Aksara's marketing page guardrails on an evaluated content tree:
 * - Marketing components are forbidden outside the `site` renderer domain and
 *   forbidden on non-marketing pages (protecting lessons, articles, and legal pages).
 * - Marketing pages must declare exactly one centered `MarketingHero` and at
 *   least one `MarketingSection`.
 * - Every Nina act on a marketing page must be unique across hero, sections,
 *   CTAs, embedded `ProductShowcase` widgets, and the audience closing band.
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

  yield* checkMarketingStructure(site, marketingElements);
  yield* checkUniqueNinaActs(site, context, marketingElements);
});
