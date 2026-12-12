import { PublicPathSchema } from "@nakafa/aksara-contracts/ids";
import type { AppLocale } from "@nakafa/aksara-contracts/locale";
import { MaterialKeySchema } from "@nakafa/aksara-contracts/projection/material";
import { compareCodeUnits } from "@nakafa/aksara-contracts/text/order";
import { Array as Arr, Effect, HashSet, Option, Order, Schema } from "effect";
import { sourceLocaleValue } from "#corpus/locale/source";
import type { MaterialDomainDescriptor } from "#corpus/material/domain";
import { materialTopicPath } from "#corpus/material/route";
import type {
  LessonMaterialSection,
  LessonMaterialSource,
} from "#corpus/material/schema";

/** A retired section names a successor that is not a live section of its lesson. */
export class MaterialSuccessorError extends Schema.TaggedError<
  MaterialSuccessorError,
  { readonly brand: unique symbol }
>()("MaterialSuccessorError", {
  materialKey: MaterialKeySchema,
  retired: Schema.String,
  successor: Schema.String,
}) {}

/** Rejects a retired section whose successor is not a live section of its lesson. */
export function requireSuccessors(source: LessonMaterialSource) {
  const live = HashSet.fromIterable(
    Arr.map(source.sections, ({ slug }) => slug)
  );
  const orphan = Arr.findFirst(
    source.retired ?? [],
    ({ successor }) => !HashSet.has(live, successor)
  );
  if (Option.isNone(orphan)) {
    return Effect.void;
  }
  return Effect.fail(
    new MaterialSuccessorError({
      materialKey: source.key,
      retired: orphan.value.slug,
      successor: orphan.value.successor,
    })
  );
}

/**
 * The public paths that the lesson's retired sections answered in one locale
 * and that now move to `section`, in code-unit order. A retired section that
 * never had this locale moved nothing here.
 */
export const retiredPaths = Effect.fn("AksaraCorpus.retiredPaths")(function* (
  source: LessonMaterialSource,
  descriptor: MaterialDomainDescriptor,
  section: LessonMaterialSection,
  appLocale: AppLocale
) {
  const topicPath = yield* materialTopicPath(source, descriptor, appLocale);
  const moved = Arr.filter(
    source.retired ?? [],
    ({ successor }) => successor === section.slug
  );
  const slugs = Arr.getSomes(
    Arr.map(moved, ({ routeSlugs }) =>
      Option.fromNullishOr(sourceLocaleValue(routeSlugs, appLocale))
    )
  );
  return Arr.sort(
    Arr.map(slugs, (slug) => PublicPathSchema.make(`${topicPath}/${slug}`)),
    Order.make(compareCodeUnits)
  );
});
