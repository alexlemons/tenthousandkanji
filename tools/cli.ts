// CLI: npm run gen -- <output filename> <kanji set>
// eg. npm run gen -- 001-v1-en 気 力 水 人 森 休 出 千 本
// Prints each kanji when it is saved. At the end, prints the successful kanji, the unsuccessful kanji and the errors.
// Then builds kanji-index.json again, also when the run stopped with an error.

import { buildKanjiIndex } from "./build-kanji-index.ts";
import { generateKanjiSet } from "./generate-kanji.ts";
import { createKanjiSetFileStore } from "./kanji-store.ts";

const [fileName, ...set] = process.argv.slice(2);

if (!fileName || set.length === 0) {
  console.error("Usage: npm run gen -- <output filename> <kanji set>\nExample: npm run gen -- 001-v1-en 気 力 水");
  process.exit(1);
}

const store = createKanjiSetFileStore(`${fileName}.json`);

if (!store.success) {
  console.error(store.error);
  process.exit(1);
}

const formatList = (kanji: string[]): string => (kanji.length > 0 ? kanji.join(" ") : "none");

console.log(`Generating ${set.length} kanji into ${fileName}.json`);

let savedCount = 0;

const { successful, unsuccessful, error } = await generateKanjiSet(set, store.data, (kanji) => {
  savedCount += 1;
  console.log(`${kanji} (${savedCount}/${set.length})`);
});

console.log(`\nSuccessful (${successful.length}): ${formatList(successful)}`);
console.log(`Unsuccessful (${unsuccessful.length}): ${formatList(unsuccessful)}`);
console.log(`Errors: ${error ?? "none"}`);

const index = await buildKanjiIndex();

console.log(
  index.success
    ? `Index: ${index.data.kanjiCount} kanji in ${index.data.setFileCount} set files`
    : `Index error: ${index.error}`,
);

process.exitCode = error || !index.success ? 1 : 0;
