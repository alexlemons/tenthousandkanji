// Generates kanji explanations. The CLI is in ./cli.ts.

import { z } from "zod";
import Anthropic from "@anthropic-ai/sdk";
import { jsonSchemaOutputFormat } from "@anthropic-ai/sdk/helpers/json-schema";
import { KanjiGenerationSchema, KanjiSchema, validateKanjiResponse, type Kanji } from "../src/schemas/kanji.schema.ts";
import type { Result } from "../src/types/result.ts";
import { attemptAsync } from "../src/utils/attempt.ts";
import type { KanjiStore } from "./kanji-store.ts";
import { getKanjidicProperties } from "./kanjidic.ts";
import { buildPrompt } from "./prompt.ts";

const MODEL = "claude-fable-5-2";
const MAX_TOKENS = 64000;

type OutputSchema = Parameters<typeof jsonSchemaOutputFormat>[0];

// The helper removes constraints that structured outputs do not support (for example minLength).
const outputFormat = jsonSchemaOutputFormat(z.toJSONSchema(KanjiGenerationSchema) as OutputSchema);

const createClient = (): Result<Anthropic> => {
  const apiKey = process.env.CLAUDE_API_KEY;

  if (!apiKey) {
    return { success: false, error: "CLAUDE_API_KEY is not set." };
  }

  return { success: true, data: new Anthropic({ apiKey }) };
};

export const generateKanji = async (client: Anthropic, kanji: string): Promise<Result<Kanji>> => {
  const properties = getKanjidicProperties(kanji);

  if (!properties.success) {
    return properties;
  }

  const message = await attemptAsync(() =>
    client.beta.messages
      .stream({
        max_tokens: MAX_TOKENS,
        messages: [{
          role: "user",
          content: buildPrompt(kanji, properties.data),
        }],
        model: MODEL,
        output_config: { effort: "high", format: outputFormat },
      })
      .finalMessage(),
  );

  if (!message.success) {
    return { success: false, error: `Request failed: ${message.error}` };
  }

  if (message.data.stop_reason !== "end_turn") {
    return { success: false, error: `Generation stopped early: ${message.data.stop_reason}` };
  }

  const text = message.data.content
    .flatMap((block) => (block.type === "text" ? [block.text] : []))
    .join("");

  const generation = validateKanjiResponse(text);

  if (!generation.success) {
    return { success: false, error: `Invalid response:\n${generation.error}` };
  }

  if (generation.data.kanji !== kanji) {
    return { success: false, error: `The response is for ${generation.data.kanji}.` };
  }

  // The model writes the explanation and the JLPT level. The other properties come from Kanjidic2.
  const parsedKanji = KanjiSchema.safeParse({
    ...generation.data,
    onYomi: properties.data?.onYomi ?? [],
    kunYomi: properties.data?.kunYomi ?? [],
    grade: properties.data?.grade ?? null,
    strokeCount: properties.data?.strokeCount ?? null,
    radicals: properties.data?.radicals ?? [],
  });

  if (!parsedKanji.success) {
    return { success: false, error: `Invalid kanji data:\n${z.prettifyError(parsedKanji.error)}` };
  }

  return { success: true, data: parsedKanji.data };
};

export type KanjiSetResult = {
  // Kanji that were saved in the store, in the order they were generated.
  successful: string[];
  // Kanji that were not saved: the kanji that failed, then the kanji that were not attempted.
  unsuccessful: string[];
  // The error that stopped the run. null when all kanji were generated.
  error: string | null;
};

// Generates each kanji in order and saves it in the store. onSaved is called after each save.
// Stops at the first failure. The kanji that were saved before the failure stay in the store.
export const generateKanjiSet = async (
  set: string[],
  store: KanjiStore,
  onSaved?: (kanji: string) => void,
): Promise<KanjiSetResult> => {
  const successful: string[] = [];

  const toResult = (error: string | null): KanjiSetResult => ({
    successful,
    unsuccessful: set.filter((kanji) => !successful.includes(kanji)),
    error,
  });

  // This check costs nothing. A failure here occurs before the first request.
  const client = createClient();

  if (!client.success) {
    return toResult(client.error);
  }

  for (const kanji of set) {
    const generated = await generateKanji(client.data, kanji);

    if (!generated.success) {
      return toResult(`${kanji}: ${generated.error}`);
    }

    const saved = await store.save(generated.data);

    if (!saved.success) {
      return toResult(`${kanji}: ${saved.error}`);
    }

    successful.push(kanji);
    onSaved?.(kanji);
  }

  return toResult(null);
};
