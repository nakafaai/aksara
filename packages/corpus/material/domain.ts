import type { AppLocale } from "@nakafa/aksara-contracts/locale";
import { APP_LOCALE_CODES } from "@nakafa/aksara-contracts/locale";
import type { MaterialDomain } from "@nakafa/aksara-contracts/material/domain";
import { MaterialDomainSchema } from "@nakafa/aksara-contracts/material/domain";
import { ProgramNavigationIconKeySchema } from "@nakafa/aksara-contracts/program/spec";
import { RendererDomainSchema } from "@nakafa/aksara-contracts/renderer/domain";
import {
  Array as Arr,
  Effect,
  MutableHashMap,
  MutableHashSet,
  Option,
  Schema,
} from "effect";
import {
  localizedSourceMapSchema,
  sourceLocaleValue,
} from "#corpus/locale/source";
import { PublicRouteSegmentSchema } from "#corpus/route/schema";

/** One reviewed material domain and its physical renderer and public routes. */
export const MaterialDomainDescriptorSchema = Schema.Struct({
  key: MaterialDomainSchema,
  navigationIconKey: Schema.optional(ProgramNavigationIconKeySchema),
  rendererDomain: RendererDomainSchema,
  routeSlugs: localizedSourceMapSchema(PublicRouteSegmentSchema),
});
export type MaterialDomainDescriptor =
  typeof MaterialDomainDescriptorSchema.Type;

const materialDomainSources = [
  {
    key: "ai-ds",
    rendererDomain: "ai-ds",
    routeSlugs: {
      de: "ki-und-data-science",
      en: "ai-ds",
      id: "ai-ds",
      ms: "ai-ds",
    },
  },
  {
    key: "biology",
    navigationIconKey: "science",
    rendererDomain: "biology",
    routeSlugs: { de: "biologie", en: "biology", id: "biologi", ms: "biologi" },
  },
  {
    key: "chemistry",
    navigationIconKey: "science",
    rendererDomain: "chemistry",
    routeSlugs: { de: "chemie", en: "chemistry", id: "kimia", ms: "kimia" },
  },
  {
    key: "mathematics",
    navigationIconKey: "mathematics",
    rendererDomain: "mathematics",
    routeSlugs: {
      de: "mathematik",
      en: "mathematics",
      id: "matematika",
      ms: "matematik",
    },
  },
  {
    key: "physics",
    navigationIconKey: "science",
    rendererDomain: "physics",
    routeSlugs: { de: "physik", en: "physics", id: "fisika", ms: "fizik" },
  },
];

/** The material-domain descriptor catalog failed strict schema decoding. */
export class MaterialDomainCatalogError extends Schema.TaggedError<
  MaterialDomainCatalogError,
  { readonly brand: unique symbol }
>()("MaterialDomainCatalogError", { cause: Schema.Unknown }) {}

/** Two material-domain descriptors claim the same key or localized route. */
export class MaterialDomainConflictError extends Schema.TaggedError<
  MaterialDomainConflictError,
  { readonly brand: unique symbol }
>()("MaterialDomainConflictError", {
  code: Schema.Literals(["key", "route"]),
  key: MaterialDomainSchema,
  value: Schema.String,
}) {}

/** Reviewed material or curriculum source references an unknown domain. */
export class MaterialDomainMissingError extends Schema.TaggedError<
  MaterialDomainMissingError,
  { readonly brand: unique symbol }
>()("MaterialDomainMissingError", {
  key: MaterialDomainSchema,
  owner: Schema.String,
}) {}

/** Decodes the reviewed domain catalog and rejects ambiguous ownership. */
export const decodeMaterialDomains = Effect.fn(
  "AksaraCorpus.decodeMaterialDomains"
)(function* (input: unknown = materialDomainSources) {
  const descriptors = yield* Schema.decodeUnknownEffect(
    Schema.Array(MaterialDomainDescriptorSchema)
  )(input, { onExcessProperty: "error" }).pipe(
    Effect.mapError(
      (cause) =>
        new MaterialDomainCatalogError({
          cause,
        })
    )
  );
  const keys = MutableHashSet.empty<string>();
  const routes = MutableHashMap.empty<string, MaterialDomain>();

  for (const descriptor of descriptors) {
    if (MutableHashSet.has(keys, descriptor.key)) {
      return yield* new MaterialDomainConflictError({
        code: "key",
        key: descriptor.key,
        value: descriptor.key,
      });
    }
    MutableHashSet.add(keys, descriptor.key);

    for (const appLocaleCode of APP_LOCALE_CODES) {
      const routeSlug = descriptor.routeSlugs[appLocaleCode];
      if (routeSlug === undefined) {
        continue;
      }
      const identity = `${appLocaleCode}\0${routeSlug}`;
      const owner = routes.pipe(
        MutableHashMap.get(identity),
        Option.getOrUndefined
      );
      if (owner) {
        return yield* new MaterialDomainConflictError({
          code: "route",
          key: descriptor.key,
          value: `${appLocaleCode}:${routeSlug}:${owner}`,
        });
      }
      MutableHashMap.set(routes, identity, descriptor.key);
    }
  }

  return descriptors;
});

/** Resolves one descriptor or preserves the missing source owner as typed data. */
export const requireMaterialDomain = Effect.fn(
  "AksaraCorpus.requireMaterialDomain"
)(function* (
  descriptors: readonly MaterialDomainDescriptor[],
  key: MaterialDomain,
  owner: string
) {
  const descriptor = Arr.findFirst(
    descriptors,
    (candidate) => candidate.key === key
  );
  if (Option.isNone(descriptor)) {
    return yield* new MaterialDomainMissingError({ key, owner });
  }
  return descriptor.value;
});

/** Reads one descriptor's localized public route segment. */
export function materialDomainRoute(
  descriptor: MaterialDomainDescriptor,
  appLocale: AppLocale
) {
  return sourceLocaleValue(descriptor.routeSlugs, appLocale);
}
