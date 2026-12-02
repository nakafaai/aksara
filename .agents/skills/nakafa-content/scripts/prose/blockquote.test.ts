import { assert, describe, it } from "@effect/vitest";
import { parseLessonMdx } from "#nakafa-content/mdx/parse";
import {
  findBlockquoteFindings,
  hasAuthoredBlockquote,
} from "#nakafa-content/prose/blockquote";

describe("findBlockquoteFindings", () => {
  it("passes when at least one non-empty blockquote is present", () => {
    const withText = parseLessonMdx(
      "## Konsep\n\nTeks biasa.\n\n> Tanda negatif membalik arah gerak benda."
    );
    const withMath = parseLessonMdx(
      '## Konsep\n\n> <InlineMath math="x \\neq 0" />'
    );

    assert.isTrue(hasAuthoredBlockquote(withText));
    assert.isTrue(hasAuthoredBlockquote(withMath));
    assert.deepStrictEqual(findBlockquoteFindings(withText), []);
    assert.deepStrictEqual(findBlockquoteFindings(withMath), []);
  });

  it("blocks when no authored blockquote is present or a blockquote is empty", () => {
    const plain = parseLessonMdx("## Konsep\n\nHanya paragraf biasa.");
    const emptyQuote = {
      children: [{ children: [{ type: "thematicBreak" }], type: "blockquote" }],
      type: "root",
    };

    assert.isFalse(hasAuthoredBlockquote(plain));
    assert.isFalse(hasAuthoredBlockquote(emptyQuote));
    assert.deepStrictEqual(
      findBlockquoteFindings(plain).map(({ blocking, line, rule }) => [
        line,
        blocking,
        rule,
      ]),
      [[1, true, "missing-blockquote"]]
    );
  });

  it("blocks blockquotes that mechanically echo an immediately adjacent paragraph while allowing distinct takeaways", () => {
    const echoingNext = parseLessonMdx(
      [
        "# Penyelesaian",
        "",
        "> Kita hanya bisa memisahkan dua pengaruh kelompok percobaan kalau kedua kelompok percobaan berbeda pada satu perlakuan.",
        "",
        "Dua pengaruh kelompok percobaan hanya bisa dipisahkan kalau kedua kelompok percobaan berbeda pada satu perlakuan saja.",
      ].join("\n")
    );
    assert.deepStrictEqual(
      findBlockquoteFindings(echoingNext).map(({ blocking, line, rule }) => [
        line,
        blocking,
        rule,
      ]),
      [[3, true, "redundant-blockquote-echo"]]
    );

    const echoingPrev = parseLessonMdx(
      [
        "## Intuisi",
        "",
        "Ubah kedua determinan matriks menjadi bentuk persamaan kuadrat biasa supaya jumlah akar langsung terbaca.",
        "",
        "> Ubah kedua determinan matriks menjadi persamaan kuadrat biasa supaya jumlah akar langsung terbaca.",
      ].join("\n")
    );
    assert.deepStrictEqual(
      findBlockquoteFindings(echoingPrev).map(({ blocking, line, rule }) => [
        line,
        blocking,
        rule,
      ]),
      [[5, true, "redundant-blockquote-echo"]]
    );

    const shortQuoteAndDistinct = parseLessonMdx(
      [
        "## Konsep",
        "",
        "Gaya gravitasi selalu menarik benda ke pusat bumi.",
        "",
        "> Ingat satuan massa kilogram.",
        "",
        "Hitung percepatan jatuh bebas dengan membagi gaya terhadap massa.",
      ].join("\n")
    );
    assert.deepStrictEqual(findBlockquoteFindings(shortQuoteAndDistinct), []);

    // Covers synthetic root without children or blockquote without position/content.
    const syntheticEcho = {
      children: [
        { children: [{ type: "thematicBreak" }], type: "blockquote" },
        {
          children: [
            {
              type: "text",
              value:
                "Check determinant matrix roots directly after expanding terms.",
            },
          ],
          type: "blockquote",
        },
        {
          children: [
            {
              type: "text",
              value:
                "Check determinant matrix roots directly after expanding terms cleanly.",
            },
          ],
          type: "paragraph",
        },
      ],
      type: "root",
    };
    assert.deepStrictEqual(
      findBlockquoteFindings(syntheticEcho).map(({ line, rule }) => [
        line,
        rule,
      ]),
      [[1, "redundant-blockquote-echo"]]
    );
    assert.deepStrictEqual(
      findBlockquoteFindings({
        children: [
          {
            children: [{ type: "text", value: "x + y = z" }],
            type: "blockquote",
          },
        ],
        type: "root",
      }),
      []
    );
    assert.deepStrictEqual(
      findBlockquoteFindings({ type: "root" }).map(({ rule }) => rule),
      ["missing-blockquote"]
    );
  });
});
