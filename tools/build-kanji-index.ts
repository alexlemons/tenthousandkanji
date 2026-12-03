// Builds src/characters/kanji-index.json from the set files in /public.
// The set files are the one source of the data, so the index can always be built again.

import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { parseKanjiSetFileName, toKanjiSetFileName } from "../src/characters/kanji-set-file-name.ts";
import type { Lang } from "../src/types/lang.ts";
import type { Result } from "../src/types/result.ts";
import { attempt, attemptAsync } from "../src/utils/attempt.ts";
import { PUBLIC_DIR } from "./kanji-store.ts";

const KANJI_INDEX_PATH = fileURLToPath(new URL("../src/characters/kanji-index.json", import.meta.url));

// The index is built from the set files in this language.
// The set files in other languages must contain the same kanji.
const INDEX_LANG: Lang = "en";

const SetFileSchema = z.record(z.string(), z.unknown());

export type KanjiIndexSummary = {
  kanjiCount: number;
  setFileCount: number;
};

// Gives the kanji in one set file.
// Only the keys are read: the browser validates the data when it loads a kanji.
const readSetFileKanji = async (fileName: string): Promise<Result<string[]>> => {
  const text = await attemptAsync(() => readFile(path.join(PUBLIC_DIR, fileName), "utf8"));

  if (!text.success) {
    return { success: false, error: `Cannot read ${fileName}: ${text.error}` };
  }

  const json = attempt((): unknown => JSON.parse(text.data));

  if (!json.success) {
    return { success: false, error: `${fileName} is not valid JSON: ${json.error}` };
  }

  const setFile = SetFileSchema.safeParse(json.data);

  if (!setFile.success) {
    return { success: false, error: `${fileName} is not a JSON object.` };
  }

  return { success: true, data: Object.keys(setFile.data) };
};

// Writes the index: each kanji points to the id of the set that contains its data.
// Fails if a kanji is in more than one set file. The index file then does not change.
export const buildKanjiIndex = async (): Promise<Result<KanjiIndexSummary>> => {
  const fileNames = await attemptAsync(() => readdir(PUBLIC_DIR));

  if (!fileNames.success) {
    return { success: false, error: `Cannot read ${PUBLIC_DIR}: ${fileNames.error}` };
  }

  // Key: a kanji. Value: the id of the set that contains its data.
  const setIdByKanji = new Map<string, string>();
  const duplicates: string[] = [];
  let setFileCount = 0;

  for (const fileName of fileNames.data.sort()) {
    const parsedFileName = parseKanjiSetFileName(fileName);

    // Other files, and set files in other languages, are not part of the index.
    if (!parsedFileName.success || parsedFileName.data.lang !== INDEX_LANG) {
      continue;
    }

    const kanjiInSetFile = await readSetFileKanji(fileName);

    if (!kanjiInSetFile.success) {
      return kanjiInSetFile;
    }

    for (const kanji of kanjiInSetFile.data) {
      const firstSetId = setIdByKanji.get(kanji);

      if (firstSetId === undefined) {
        setIdByKanji.set(kanji, parsedFileName.data.setId);
      } else {
        const firstFileName = toKanjiSetFileName({ setId: firstSetId, lang: INDEX_LANG });
        duplicates.push(`${kanji} is in ${firstFileName} and ${fileName}.`);
      }
    }

    setFileCount += 1;
  }

  if (duplicates.length > 0) {
    return { success: false, error: `A kanji must be in only one set file.\n${duplicates.join("\n")}` };
  }

  const content = `${JSON.stringify(Object.fromEntries(setIdByKanji), null, 4)}\n`;
  const written = await attemptAsync(() => writeFile(KANJI_INDEX_PATH, content));

  if (!written.success) {
    return { success: false, error: `Cannot write ${KANJI_INDEX_PATH}: ${written.error}` };
  }

  return { success: true, data: { kanjiCount: setIdByKanji.size, setFileCount } };
};
