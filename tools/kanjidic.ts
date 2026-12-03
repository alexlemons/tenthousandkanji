// Reads Kanjidic2 (jmdict-simplified format) and gives the data for one kanji.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Kanjidic2, Kanjidic2Character } from "@scriptin/jmdict-simplified-types";
import type { KanjiRadical } from "../src/schemas/kanji.schema.ts";
import type { KanjidicProperties } from "../src/types/kanjidic.ts";
import type { Result } from "../src/types/result.ts";
import { attempt } from "../src/utils/attempt.ts";

const KANJIDIC_PATH = fileURLToPath(new URL("../dict/kanjidic2-en-3.6.2.json", import.meta.url));

type KanjidicIndex = {
  byLiteral: Map<string, Kanjidic2Character>;
  // Key: "<codepoint type>:<value>", for example "jis208:1-61-70". Value: the kanji.
  byCodepoint: Map<string, string>;
};

let kanjidicIndex: KanjidicIndex | undefined;

// The file is large. It is read one time and the indexes are kept in memory.
const getKanjidicIndex = (): Result<KanjidicIndex> => {
  if (kanjidicIndex) {
    return { success: true, data: kanjidicIndex };
  }

  const dict = attempt(() => JSON.parse(readFileSync(KANJIDIC_PATH, "utf8")) as Kanjidic2);

  if (!dict.success) {
    return { success: false, error: `Cannot read ${KANJIDIC_PATH}: ${dict.error}` };
  }

  const byLiteral = new Map<string, Kanjidic2Character>();
  const byCodepoint = new Map<string, string>();

  for (const character of dict.data.characters) {
    byLiteral.set(character.literal, character);

    for (const { type, value } of character.codepoints) {
      byCodepoint.set(`${type}:${value}`, character.literal);
    }
  }

  kanjidicIndex = { byLiteral, byCodepoint };

  return { success: true, data: kanjidicIndex };
};

// Kangxi radical number → its character, for example 84 → 气.
const radicalCharacter = (radicalNumber: number): string =>
  String.fromCodePoint(0x2f00 + radicalNumber - 1).normalize("NFKC");

// Gives the Kanjidic2 properties of one kanji, or null if the kanji is not in Kanjidic2.
// Fails if the Kanjidic2 file cannot be read.
export const getKanjidicProperties = (kanji: string): Result<KanjidicProperties | null> => {
  const index = getKanjidicIndex();

  if (!index.success) {
    return index;
  }

  const { byLiteral, byCodepoint } = index.data;
  const character = byLiteral.get(kanji);

  if (!character) {
    return { success: true, data: null };
  }

  const { misc, radicals, readingMeaning } = character;
  const groups = readingMeaning?.groups ?? [];
  const readings = groups.flatMap((group) => group.readings);
  const readingsOfType = (type: string) => readings.flatMap((reading) => (reading.type === type ? [reading.value] : []));

  // Kanjidic2 gives variants as codes. Only codes that identify a character in Kanjidic2 are kept.
  const variants = misc.variants.flatMap(({ type, value }) => {
    const variant = type === "ucs" ? String.fromCodePoint(parseInt(value, 16)) : byCodepoint.get(`${type}:${value}`);

    return variant && variant !== kanji ? [variant] : [];
  });

  const properties: KanjidicProperties = {
    meanings: groups.flatMap((group) => group.meanings.map((meaning) => meaning.value)),
    onYomi: readingsOfType("ja_on"),
    kunYomi: readingsOfType("ja_kun"),
    grade: misc.grade,
    jlptLevel: misc.jlptLevel,
    frequency: misc.frequency,
    radicals: radicals.map(({ type, value }) => ({
      system: type === "classical" ? "classical" : "nelson",
      number: value,
      character: radicalCharacter(value),
    })),
    strokeCount: misc.strokeCounts[0] ?? null,
    variants: [...new Set(variants)],
  };

  return { success: true, data: properties };
};

const listOrNone = (values: string[]): string => (values.length > 0 ? values.join(", ") : "none");

const describeGrade = (grade: number | null): string => {
  if (grade === null) return "none";
  if (grade <= 6) return `${grade} (Kyōiku kanji, taught in elementary school grade ${grade})`;
  if (grade === 8) return "8 (Jōyō kanji, taught in secondary school)";
  if (grade === 9) return "9 (Jinmeiyō kanji)";
  if (grade === 10) return "10 (Jinmeiyō kanji, a variant of a Jōyō kanji)";

  return String(grade);
};

const describeJlptLevel = (jlptLevel: number | null): string =>
  jlptLevel === null ? "none" : `${jlptLevel} (pre-2010 scale: 4 = most elementary, 1 = most advanced)`;

const describeFrequency = (frequency: number | null): string =>
  frequency === null ? "none" : `${frequency} (rank in the 2,500 kanji most used in newspapers, 1 = most frequent)`;

const describeRadical = ({ system, number, character }: KanjiRadical): string =>
  `${number} ${character} (${system === "classical" ? "classical" : "Nelson"})`;

// Turns the properties into text for a prompt: one property on each line.
export const formatKanjidicProperties = (properties: KanjidicProperties): string =>
  [
    `Meanings: ${listOrNone(properties.meanings)}`,
    `On-yomi: ${listOrNone(properties.onYomi)}`,
    `Kun-yomi: ${listOrNone(properties.kunYomi)}`,
    `Grade: ${describeGrade(properties.grade)}`,
    `JLPT level: ${describeJlptLevel(properties.jlptLevel)}`,
    `Frequency: ${describeFrequency(properties.frequency)}`,
    `Radicals: ${listOrNone(properties.radicals.map(describeRadical))}`,
    `Variants: ${listOrNone(properties.variants)}`,
  ]
    .map((line) => `- ${line}`)
    .join("\n");
