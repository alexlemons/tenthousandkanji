import type { Result } from '../types/result.ts';

export type TextSegment = {
  text: string;
  // true when the segment was in braces in the source text.
  marked: boolean;
};

// A marked phrase, a run of text without braces, or a brace that is not part of a pair.
const SEGMENT_PATTERN = /\{(?<marked>[^{}]*)\}|(?<plain>[^{}]+)|(?<unpaired>[{}])/g;

// Splits text into segments. Braces mark a phrase: "The verb {to go out} covers…".
// The braces are not included in the segments. Nested, unpaired and empty braces are errors.
export const parseMarkedText = (text: string): Result<TextSegment[]> => {
  const segments: TextSegment[] = [];

  for (const { groups } of text.matchAll(SEGMENT_PATTERN)) {
    if (groups?.unpaired !== undefined) {
      return { success: false, error: `Braces must be in pairs and must not be nested.` };
    }

    if (groups?.marked !== undefined) {
      if (groups.marked.trim() === '') {
        return { success: false, error: `Braces must contain a phrase.` };
      }

      segments.push({ text: groups.marked, marked: true });
    } else if (groups?.plain !== undefined) {
      segments.push({ text: groups.plain, marked: false });
    }
  }

  return { success: true, data: segments };
};
