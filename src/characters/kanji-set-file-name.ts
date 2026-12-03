// A set file contains the data of one set of kanji in one language.
// Name format: <set>-v<version>-<lang>.json, for example 001-v1-en.json.
// set: exactly 3 digits, 001–999. version: positive integer without leading zeros.
// The set id is the name without the language: 001-v1.

import { LANGS, type Lang } from '../types/lang.ts';
import type { Result } from '../types/result.ts';

export type KanjiSetFileName = {
  setId: string;
  lang: Lang;
};

const FILE_NAME_PATTERN = /^(?<set>\d{3})-v(?<version>[1-9]\d*)-(?<lang>[a-z]+)\.json$/;
const FILE_NAME_FORMAT = '<set>-v<version>-<lang>.json, for example 001-v1-en.json';

const isLang = (value: string): value is Lang => (LANGS as readonly string[]).includes(value);

export const toKanjiSetFileName = ({ setId, lang }: KanjiSetFileName): string => `${setId}-${lang}.json`;

export const parseKanjiSetFileName = (fileName: string): Result<KanjiSetFileName> => {
  const groups = FILE_NAME_PATTERN.exec(fileName)?.groups;

  if (!groups) {
    return { success: false, error: `Invalid file name "${fileName}". Expected ${FILE_NAME_FORMAT}.` };
  }

  const { set, version, lang } = groups;

  if (set === '000') {
    return { success: false, error: `Invalid file name "${fileName}". The set number must be 001–999.` };
  }

  if (!isLang(lang)) {
    return { success: false, error: `Invalid file name "${fileName}". The language must be one of: ${LANGS.join(', ')}.` };
  }

  return { success: true, data: { setId: `${set}-v${version}`, lang } };
};
