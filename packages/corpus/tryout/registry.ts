import { compareCodeUnits } from "@nakafa/aksara-contracts/text/order";
import {
  Array as Arr,
  Effect,
  MutableHashMap,
  MutableHashSet,
  Option,
  Order,
  Schema,
} from "effect";
import { entranceTryoutSource } from "#corpus/tryout/germany/entrance/source";
import { feststellungspruefungTryoutSource } from "#corpus/tryout/germany/feststellungspruefung/source";
import { snbtTryoutSource } from "#corpus/tryout/indonesia/snbt/source";
import { tkaTryoutSource } from "#corpus/tryout/indonesia/tka/source";
import { spmTryoutSource } from "#corpus/tryout/malaysia/spm/source";
import type { ExamSource } from "#corpus/tryout/schema";
import { ExamSourceSchema } from "#corpus/tryout/schema";

const tryoutPrograms = [
  snbtTryoutSource,
  tkaTryoutSource,
  entranceTryoutSource,
  feststellungspruefungTryoutSource,
  spmTryoutSource,
];

/** An injected try-out registry failed strict source-contract decoding. */
export class TryoutRegistryDecodeError extends Schema.TaggedError<
  TryoutRegistryDecodeError,
  { readonly brand: unique symbol }
>()("TryoutRegistryDecodeError", { cause: Schema.Unknown }) {}

/** Two exam sources claim one stable identity with conflicting ownership. */
export class TryoutRegistryConflictError extends Schema.TaggedError<
  TryoutRegistryConflictError,
  { readonly brand: unique symbol }
>()("TryoutRegistryConflictError", {
  key: Schema.String,
  kind: Schema.Literals(["country", "exam"]),
}) {}

/** Serializes the shared country facts that every exam must agree on. */
function countrySignature(source: ExamSource) {
  return Schema.encodeSync(Schema.fromJsonString(Schema.Unknown))({
    countryCode: source.countryCode,
    countryKey: source.countryKey,
    countryOrder: source.countryOrder,
    countryRevision: source.countryRevision,
    countryRouteSlugs: source.countryRouteSlugs,
    countryTranslations: source.countryTranslations,
  });
}

const codeUnitOrder = Order.make(compareCodeUnits);
/** Orders sources by country, then by exam, with the source-owned keys. */
const tryoutSourceOrder = Order.combineAll([
  Order.mapInput(Order.Number, (source: ExamSource) => source.countryOrder),
  Order.mapInput(codeUnitOrder, (source: ExamSource) => source.countryKey),
  Order.mapInput(Order.Number, (source: ExamSource) => source.examOrder),
  Order.mapInput(codeUnitOrder, (source: ExamSource) => source.examKey),
]);

/** Rejects duplicate exams and conflicting shared-country source facts. */
const validateTryoutRegistry = Effect.fn("AksaraCorpus.validateTryoutRegistry")(
  function* (sources: readonly ExamSource[]) {
    const countries = MutableHashMap.empty<string, string>();
    const countryCodes = MutableHashMap.empty<string, string>();
    const exams = MutableHashSet.empty<string>();

    for (const source of sources) {
      const country = countrySignature(source);
      const priorCountry = countries.pipe(
        MutableHashMap.get(source.countryKey),
        Option.getOrUndefined
      );
      if (priorCountry !== undefined && priorCountry !== country) {
        return yield* new TryoutRegistryConflictError({
          key: source.countryKey,
          kind: "country",
        });
      }
      MutableHashMap.set(countries, source.countryKey, country);

      const priorCountryCode = countryCodes.pipe(
        MutableHashMap.get(source.countryCode),
        Option.getOrUndefined
      );
      if (
        priorCountryCode !== undefined &&
        priorCountryCode !== source.countryKey
      ) {
        return yield* new TryoutRegistryConflictError({
          key: source.countryCode,
          kind: "country",
        });
      }
      MutableHashMap.set(countryCodes, source.countryCode, source.countryKey);

      const exam = `${source.countryKey}\0${source.examKey}`;
      if (MutableHashSet.has(exams, exam)) {
        return yield* new TryoutRegistryConflictError({
          key: exam,
          kind: "exam",
        });
      }
      MutableHashSet.add(exams, exam);
    }

    return Arr.sort(sources, tryoutSourceOrder);
  }
);

/** Decodes the reviewed try-out registry or an explicit test-owned input. */
export const decodeTryoutRegistry = Effect.fn(
  "AksaraCorpus.decodeTryoutRegistry"
)(function* (input?: unknown) {
  const sources =
    input === undefined
      ? yield* Effect.all(tryoutPrograms)
      : yield* Schema.decodeUnknownEffect(Schema.Array(ExamSourceSchema))(
          input,
          { onExcessProperty: "error" }
        ).pipe(
          Effect.mapError(
            (cause) =>
              new TryoutRegistryDecodeError({
                cause,
              })
          )
        );

  return yield* validateTryoutRegistry(sources);
});
