// Saves generated kanji in a set file in /public.

import { existsSync } from "node:fs";
import { rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseKanjiSetFileName } from "../src/characters/kanji-set-file-name.ts";
import type { Kanji } from "../src/schemas/kanji.schema.ts";
import type { Result } from "../src/types/result.ts";
import { attemptAsync } from "../src/utils/attempt.ts";

export const PUBLIC_DIR = fileURLToPath(new URL("../public", import.meta.url));

export type KanjiStore = {
  // Saves one kanji. The kanji that were saved before stay saved.
  save: (kanji: Kanji) => Promise<Result<void>>;
};

// Replaces filePath with content. The content goes to a temporary file, then a rename moves it into place.
// The rename is complete or does not occur, so filePath never contains partial content.
const writeFileAtomic = (filePath: string, content: string): Promise<Result<void>> =>
  attemptAsync(async () => {
    const tempPath = `${filePath}.tmp`;

    await writeFile(tempPath, content);
    await rename(tempPath, filePath);
  });

// Makes a store that writes to the set file /public/<fileName>.
// Fails if the file name is not a set file name, or if the file exists: a set file is never replaced.
export const createKanjiSetFileStore = (fileName: string): Result<KanjiStore> => {
  const parsedFileName = parseKanjiSetFileName(fileName);

  if (!parsedFileName.success) {
    return parsedFileName;
  }

  const filePath = path.join(PUBLIC_DIR, fileName);

  if (existsSync(filePath)) {
    return { success: false, error: `${filePath} already exists.` };
  }

  const savedKanji: Record<string, Kanji> = {};

  const save = async (kanji: Kanji): Promise<Result<void>> => {
    const written = await writeFileAtomic(filePath, JSON.stringify({ ...savedKanji, [kanji.kanji]: kanji }));

    if (written.success) {
      savedKanji[kanji.kanji] = kanji;
    }

    return written;
  };

  return { success: true, data: { save } };
};
