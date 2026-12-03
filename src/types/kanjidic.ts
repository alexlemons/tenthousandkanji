import type { KanjidicFields } from "../schemas/kanji.schema.ts";

// The Kanjidic2 data for one kanji: the fields that are saved with the kanji,
// and the fields that are used only in the prompt.
export type KanjidicProperties = KanjidicFields & {
  meanings: string[];
  // The pre-2010 scale: 4 (most elementary) to 1 (most advanced).
  jlptLevel: number | null;
  // Rank in the 2,500 kanji most used in newspapers. 1 is the most frequent.
  frequency: number | null;
  // Other forms of the same kanji, as characters.
  variants: string[];
};
