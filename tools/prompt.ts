// Builds the prompt for one kanji.

import type { KanjidicProperties } from "../src/types/kanjidic.ts";
import { formatKanjidicProperties } from "./kanjidic.ts";

const TARGET_WORD_COUNT = 250;

// properties: the Kanjidic2 properties of the kanji, or null if the kanji is not in Kanjidic2.
export const buildPrompt = (kanji: string, properties: KanjidicProperties | null): string => {
  const task = `Explain the Japanese kanji ${kanji}. Aim for a length of ${TARGET_WORD_COUNT} words overall, allowing shorter explanations when useful material is limited.`;

  if (!properties) {
    return task;
  }

  return `${task}

<kanjidic>
${formatKanjidicProperties(properties)}
</kanjidic>

This is the Kanjidic2 dictionary entry for ${kanji}. Use it to check facts, not as an outline for the explanation.
- The entry is exhaustive and has no order of importance. It includes rare readings and meanings together with common ones. Choose what to cover from your knowledge of everyday Japanese, and leave out items that a learner will rarely meet.
- Use the readings to check your reading annotations. In kun-yomi, "." comes before okurigana and "-" marks a prefix or suffix.
- Grade, JLPT level and frequency show how common the kanji is. Use them to set the level of the vocabulary and examples.
- Radicals and variants can help you find related characters.
- Do not state the grade, JLPT level, frequency, radicals or variants in the explanation.`;
};
