import { z } from 'zod';
import { fetchJson } from '../utils';
import { KanjiSchema, type Kanji } from '../schemas/kanji.schema';
import type { Result } from '../types';
import { getKanjiDataPath } from './kanji-index';

// When signal is aborted, the request stops and the result is a failure.
export const loadKanjiData = async (kanji: string, signal: AbortSignal): Promise<Result<Kanji>> => {
  const path = getKanjiDataPath(kanji);

  if (!path) {
    return { success: false, error: `${kanji} is not in the kanji index.` };
  }

  const setFile = await fetchJson(path, signal);

  if (!setFile.success) {
    return setFile;
  }

  const setFileEntries = z.record(z.string(), z.unknown()).safeParse(setFile.data);

  if (!setFileEntries.success) {
    return { success: false, error: `${path} is not a JSON object.` };
  }

  const parsedKanji = KanjiSchema.safeParse(setFileEntries.data[kanji]);

  if (!parsedKanji.success) {
    return { success: false, error: `Invalid data for ${kanji} in ${path}:\n${z.prettifyError(parsedKanji.error)}` };
  }

  return { success: true, data: parsedKanji.data };
};
