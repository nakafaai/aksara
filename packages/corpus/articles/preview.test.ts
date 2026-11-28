import { NodeServices } from "@effect/platform-node";
import { expect, layer } from "@effect/vitest";
import { CorpusSourcePathSchema } from "@nakafa/aksara-contracts/ids";
import { Array as Arr, Effect, Option } from "effect";

import {
  decodeArticlePreviewEntries,
  decodeArticlePreviewEntry,
} from "#corpus/articles/preview";
import { selectArticle } from "#corpus/preview/public";
import { articleSource } from "#corpus/test/article";
import { corpusRoot } from "#corpus/test/root";

const englishPath = CorpusSourcePathSchema.make(
  "packages/corpus/articles/politics/dynastic-politics/asian-values/en.mdx"
);
const germanPath = CorpusSourcePathSchema.make(
  "packages/corpus/articles/politics/dynastic-politics/asian-values/de.mdx"
);

layer(NodeServices.layer)("article preview projection", (it) => {
  it.effect("projects every selected body through one source owner", () =>
    Effect.gen(function* () {
      const entries = yield* decodeArticlePreviewEntries(
        [englishPath, germanPath],
        [articleSource()]
      );

      expect(Arr.map(entries, ({ route }) => route.appLocale)).toEqual([
        "en",
        "de",
      ]);
      expect(
        Option.getOrUndefined(
          Arr.findFirst(entries, ({ route }) => route.appLocale === "de")
        )
      ).toMatchObject({
        categoryTitle: "Politik",
        route: {
          contentKey: "articles/politics/dynastic-politics-asian-values",
          publicPath:
            "articles/politik/dynastische-politik-und-asiatische-werte",
        },
      });
    })
  );

  it.effect(
    "returns one exact selected entry and no invented unselected body",
    () =>
      Effect.gen(function* () {
        const selected = yield* decodeArticlePreviewEntry(germanPath, [
          articleSource(),
        ]);
        const empty = yield* decodeArticlePreviewEntries([], [articleSource()]);

        expect(selected).toBeDefined();
        if (selected === undefined) {
          return;
        }

        const selection = yield* selectArticle(yield* corpusRoot, germanPath);

        expect(selected.sourcePath).toBe(germanPath);
        expect(empty).toEqual([]);
        expect(selection.source.dependencies).toContainEqual(
          "packages/corpus/articles/politics/dynastic-politics/asian-values/source.ts"
        );
      })
  );
});
