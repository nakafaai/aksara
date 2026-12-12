import { findBodyHighlightIssues } from "#nakafa-content/body/review";
import {
  findEmphasisArtifactIssues,
  findPhraseEmphasisIssues,
} from "#nakafa-content/emphasis/check";
import { findExerciseAnswerIssues } from "#nakafa-content/exercise/answers";
import { findHeadingOrderIssues } from "#nakafa-content/heading/order";
import { findCorpusOutlineIssues } from "#nakafa-content/heading/outline";
import { findHighlightNestingIssues } from "#nakafa-content/highlight/nesting";
import { findOpeningHighlightIssues } from "#nakafa-content/highlight/opening";
import { findHighlightVariantIssues } from "#nakafa-content/highlight/variant";
import { findExternalLinkPlacementIssues } from "#nakafa-content/link/check";
import { findInternalLinkIssues } from "#nakafa-content/link/internal";
import { findClockMathIssues } from "#nakafa-content/math/clock";
import { findMalformedLatexCommandIssues } from "#nakafa-content/math/command";
import { findDisplayedMathCompositionIssues } from "#nakafa-content/math/compose";
import { findDollarMathIssues } from "#nakafa-content/math/dollar";
import { findPlainMathLabelIssues } from "#nakafa-content/math/label";
import { findPlainNumbers } from "#nakafa-content/math/number";
import { findPlainMathText } from "#nakafa-content/math/plain";
import { findMathStackIssues } from "#nakafa-content/math/stack";
import type { MdxNode } from "#nakafa-content/mdx/parse";
import { findMetadataTitleIssues } from "#nakafa-content/prose/description";
import { findDroppedSpaceIssues } from "#nakafa-content/space/check";
import { findVisualFooters } from "#nakafa-content/voice/footer";
import { findMathBlockFragmentIssues } from "#nakafa-content/voice/fragment";
import { findForbiddenControlCharacterIssue } from "#nakafa-content/voice/heading";
import { documentProfile } from "#nakafa-content/voice/profile";
import { findLearnerFacingSemicolonIssues } from "#nakafa-content/voice/punctuation";
import { findLessonVoiceIssues } from "#nakafa-content/voice/scan";
import type { LessonVoiceLocale } from "#nakafa-content/voice/types";
import { findStringVisualText } from "#nakafa-content/voice/visual";

/**
 * Applies structural checks to assessed prompts and authored voice to
 * explanations. Every document except a public page shares the same math and
 * formula-stack contract: every quantity is written as math, consecutive
 * BlockMath rows belong inside MathContainer, and no catalog visual passes a
 * plain-text footer, across lessons, articles, questions, and answers alike.
 */
export function findDocumentIssues(
  file: string,
  locale: LessonVoiceLocale,
  source: string,
  tree: MdxNode
) {
  const profile = documentProfile(file);
  if (profile === "page") {
    return findLessonVoiceIssues(locale, source, tree, undefined, "page");
  }
  const structural = [
    ...findMathStackIssues(source, tree),
    ...findExternalLinkPlacementIssues(source, tree),
    ...findInternalLinkIssues(source, tree),
    ...findHighlightNestingIssues(source, tree),
    ...findHighlightVariantIssues(source, tree),
    ...findDroppedSpaceIssues(source, tree),
    ...findPlainNumbers(source, tree),
    ...findPlainMathText(source, tree),
    ...findStringVisualText(source, tree),
    ...findVisualFooters(source, tree),
    ...findDollarMathIssues(source, tree),
    ...findClockMathIssues(locale, source, tree),
  ];
  if (profile === "question") {
    return [
      ...structural,
      ...source.split("\n").flatMap((line, index) => {
        const issue = findForbiddenControlCharacterIssue(line);
        return issue ? [{ ...issue, line: index + 1 }] : [];
      }),
      ...findEmphasisArtifactIssues(source, tree),
      ...findPlainMathLabelIssues(source, tree),
      ...findMalformedLatexCommandIssues(source, tree),
      ...findDisplayedMathCompositionIssues(source, tree),
    ];
  }
  if (profile === "article") {
    return [
      ...structural,
      ...findLessonVoiceIssues(locale, source, tree, undefined, "article"),
      ...findPhraseEmphasisIssues(source, tree),
      ...findMathBlockFragmentIssues(source, tree),
      ...findHeadingOrderIssues(source, tree, 2),
    ];
  }
  return [
    ...structural,
    ...findLessonVoiceIssues(
      locale,
      source,
      tree,
      profile === "answer" ? "answer" : undefined
    ),
    ...findPhraseEmphasisIssues(source, tree),
    ...findBodyHighlightIssues(tree, profile === "answer"),
    ...findMathBlockFragmentIssues(source, tree),
    ...findLearnerFacingSemicolonIssues(source, tree),
    ...findHeadingOrderIssues(
      source,
      tree,
      profile === "answer" ? 1 : 2,
      profile === "answer" ? undefined : locale,
      3
    ),
    ...(profile === "answer"
      ? []
      : [
          ...findMetadataTitleIssues(source, tree),
          ...findOpeningHighlightIssues(source, tree),
          ...findExerciseAnswerIssues(source, tree, locale),
          ...findCorpusOutlineIssues(source, tree),
        ]),
  ];
}
