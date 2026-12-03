// CLI: npm run index
// Builds kanji-index.json from the set files in /public.
// Use it after you add, change or delete a set file manually.

import { buildKanjiIndex } from "./build-kanji-index.ts";

const index = await buildKanjiIndex();

if (index.success) {
  console.log(`Index: ${index.data.kanjiCount} kanji in ${index.data.setFileCount} set files`);
} else {
  console.error(`Index error: ${index.error}`);
  process.exitCode = 1;
}
