import type { Lang } from '../types/lang';
import { toKanjiSetFileName } from './kanji-set-file-name';
import kanjiIndexJson from './kanji-index.json' with { type: 'json' };

// Key: a kanji. Value: the id of the set that contains its data, for example "001-v1".
// "npm run index" builds the file from the set files in /public.
const kanjiIndex: Record<string, string | undefined> = kanjiIndexJson;

const KANJI_DATA_LANG: Lang = 'en';

export const hasKanjiData = (kanji: string): boolean => kanjiIndex[kanji] !== undefined;

export const getKanjiDataPath = (kanji: string): string | null => {
  const setId = kanjiIndex[kanji];

  return setId === undefined ? null : toKanjiSetFileName({ setId, lang: KANJI_DATA_LANG });
};
