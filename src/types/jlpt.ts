// Japanese-Language Proficiency Test (JLPT) Level
// from N5 (easiest) to N1 (most difficult).
export const JLPTLevel = ["N5", "N4", "N3", "N2", "N1"] as const;
export type JLPTLevel = typeof JLPTLevel[number];