  // superRefine checks must come before describe(): a check returns a new schema that does not keep the description.

import { z } from "zod";
import { JLPTLevel } from "../types/jlpt.ts";
import type { Result } from "../types/result.ts";
import { attempt } from "../utils/attempt.ts";
import { parseMarkedText } from "../utils/marked-text.ts";

export const JapaneseTextPartSchema = z
  .strictObject({
    text: z
      .string()
      .describe(`The text of this part, copied from the full text without changes.`),
    readingAnnotation: z
      .string()
      .nullable()
      .describe(`A reading guide displayed alongside this part.
- Use hiragana without spaces.
- Include sound changes that occur in context: 学 in 学校 is がっ.
- Give every part containing kanji an annotation, including common kanji in example sentences. The reader may not know any kanji.
- Use null for kana, punctuation and other text that does not require a reading guide.`),
  })
  .describe(`One part of the text, used to align the written text with its reading annotations.
- A part is either kanji with an annotation, or other text without an annotation.
- Split kanji when their readings can confidently be assigned: 学校 → 学 (がっ) + 校 (こう).
- Keep kanji together when the reading cannot confidently be split: 大人 (おとな), 今日 (きょう), 一人 (ひとり).
- Keep a kanji and its repetition mark 々 together: 人々 (ひとびと).
- Put each unbroken run of kana, punctuation and other text in one part: 取り扱い → 取 (と) + り (null) + 扱 (あつか) + い (null); 水を飲みました。 → 水 (みず) + を (null) + 飲 (の) + みました。 (null).`)

export const JapaneseTextSchema = z
  .strictObject({
    type: z
      .enum(["word", "sentence"])
      .describe(`word: a word or short expression. sentence: one complete sentence.`),
    text: z
      .string()
      .describe(`Japanese text as normally written, without inserted reading guides.`),
    parts: z
      .array(JapaneseTextPartSchema)
      .describe(`Ordered parts that cover the full text.
- The text of all parts, joined in order, must equal text exactly, with nothing added, removed or reordered.`),
    translation: z
      .string()
      .describe(`An English translation of text.
- For a word, give one short gloss that fits the meaning being explained. The explanation text names the word by this exact phrase, in braces.
- For a sentence, translate the complete meaning naturally.`),
  })
  .superRefine(({ text, parts }, ctx) => {
    const joined = parts.map((part) => part.text).join("");

    if (joined !== text) {
      ctx.addIssue({
        code: "custom",
        path: ["parts"],
        message: `The parts must concatenate to text. Expected "${text}" but the parts give "${joined}".`,
      });
    }
  })
  .describe(`A Japanese word or sentence, accompanied by reading annotations and a translation.`)

export const ExplanationParagraphSchema = z
  .strictObject({
    text: z
      .string()
      .describe(`The explanation of this meaning, written only in English.
- Do not include Japanese text or romaji. All Japanese goes in examples.
- Name each Japanese word that the text discusses by the translation of its example of type word, using the identical phrase.
- Put this phrase in braces where it names the word. The braces mark the phrase for highlighting and are not shown to the reader.
- Name every example of type word in braces at least once.
- Only use braces for these phrases. Do not put quotation marks around them.`),
    examples: z
      .array(JapaneseTextSchema)
      .min(1)
      .describe(`Japanese words and sentences that show this meaning in use.
- Every example must contain the kanji being studied.
- Give each Japanese word that the text discusses as an example of type word.
- Use sentences to show these words in context.
- Choose the number of examples. Give at least one.`),
  })
  .superRefine(({ text, examples }, ctx) => {
    const segments = parseMarkedText(text);

    if (!segments.success) {
      ctx.addIssue({ code: "custom", path: ["text"], message: segments.error });
      return;
    }

    const markedPhrases = new Set(segments.data.filter((segment) => segment.marked).map((segment) => segment.text));
    const wordTranslations = new Set(examples.filter((example) => example.type === "word").map((example) => example.translation));

    markedPhrases.forEach((phrase) => {
      if (!wordTranslations.has(phrase)) {
        ctx.addIssue({
          code: "custom",
          path: ["text"],
          message: `Each phrase in braces must equal the translation of an example of type word. No example has the translation "${phrase}".`,
        });
      }
    });

    examples.forEach((example, i) => {
      if (example.type === "word" && !markedPhrases.has(example.translation)) {
        ctx.addIssue({
          code: "custom",
          path: ["examples", i, "translation"],
          message: `The text must name each example of type word in braces. "{${example.translation}}" is not in the text.`,
        });
      }
    });
  })
  .describe(`One meaning of the kanji: an explanation in English, then Japanese examples of this meaning in use.
- Design text and examples together as one unit. The text explains the meaning and the examples show it.
- Every example must illustrate a point that the text makes.
- Words must come in the same order in text and in examples.`);

const KANJI_DESCRIPTION = `An explanation of one kanji for an English-speaker who is learning Japanese.`;

// The model output: the properties that the model writes.
export const KanjiGenerationSchema = z
  .strictObject({
    kanji: z
      .string()
      .describe(`The kanji being studied`),
    jlptLevel: z
      .enum(JLPTLevel)
      .nullable()
      .describe(`The level of the Japanese-Language Proficiency Test (JLPT) at which learners usually study this kanji: N5 (most elementary) to N1 (most advanced).
- The Kanjidic2 entry gives the pre-2010 level, which is a hint only: 4 is N5, 3 is N4, 2 is N3 or N2, 1 is N1.
- Use null when the kanji is not in the usual study lists of any level.`),
    explanation: z
      .array(ExplanationParagraphSchema)
      .describe(`An accessible explanation of what the kanji means and how it appears in everyday Japanese, and the distinctions that best help explain it.
- Develop the explanation enough for a learner to understand how the meaning works across familiar words and situations. Go beyond a definition and a list of translations.
- Choose the most useful material and explain it clearly. Cover everyday uses with enough context to make them understandable, without aiming for exhaustive coverage.
- Avoid talking about the character itself, such as how it's written.
- Avoid addressing the reader, giving study advice, or adding quizzes.
- Omit uncertain claims and examples. Accuracy comes first.`),
    relatedCharacters: z
      .array(z.string().length(1))
      .describe(`A short list of related kanji.
- Find connections based on a shared meaning, a shared component or common vocabulary containing both.
- Each item must contain exactly one kanji, never return a word or kanji compound.
- Order strongest relationships first.
- Exclude duplicates and the current kanji.`),
  })
  .superRefine(({ kanji, relatedCharacters }, ctx) => {
    relatedCharacters.forEach((character, i) => {
      if (character === kanji) {
        ctx.addIssue({
          code: "custom",
          path: ["relatedCharacters", i],
          message: `relatedCharacters must not include the current kanji ${kanji}.`,
        });
      } else if (relatedCharacters.indexOf(character) !== i) {
        ctx.addIssue({
          code: "custom",
          path: ["relatedCharacters", i],
          message: `relatedCharacters must not contain duplicates. ${character} appears more than once.`,
        });
      }
    });
  })
  .describe(KANJI_DESCRIPTION);

export type KanjiGeneration = z.infer<typeof KanjiGenerationSchema>;

export const KanjiRadicalSchema = z.strictObject({
  system: z.enum(["classical", "nelson"]),
  number: z.number().int().min(1).max(214),
  character: z.string(),
});

export type KanjiRadical = z.infer<typeof KanjiRadicalSchema>;

// The properties copied from Kanjidic2. The model does not write them.
// For a kanji that is not in Kanjidic2, the arrays are empty and the other values are null.
export const KanjidicFieldsSchema = z.strictObject({
  onYomi: z.array(z.string()),
  kunYomi: z.array(z.string()),
  grade: z.number().int().nullable(),
  strokeCount: z.number().int().nullable(),
  radicals: z.array(KanjiRadicalSchema),
});

export type KanjidicFields = z.infer<typeof KanjidicFieldsSchema>;

export const KanjiSchema = KanjiGenerationSchema
  .extend(KanjidicFieldsSchema.shape)
  .describe(KANJI_DESCRIPTION);

export type Kanji = z.infer<typeof KanjiSchema>;

export const validateKanjiResponse = (response: unknown): Result<KanjiGeneration> => {
  let value = response;

  if (typeof response === "string") {
    const parsedJson = attempt((): unknown => JSON.parse(response));

    if (!parsedJson.success) {
      return { success: false, error: `Invalid JSON: ${parsedJson.error}` };
    }

    value = parsedJson.data;
  }

  const result = KanjiGenerationSchema.safeParse(value);

  return result.success
    ? { success: true, data: result.data }
    : { success: false, error: z.prettifyError(result.error) };
};