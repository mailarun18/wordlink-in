export const normalizeWord = (w: string) => w.trim().toLowerCase();

// Simple memorability scoring: shorter words with common letters score better
export const scoreWord = (w: string): number => {
  const word = normalizeWord(w);
  const len = word.length;
  let score = len;
  if (len > 8) score += 2;
  if (len > 12) score += 4;
  if (/[0-9_\-]/.test(word)) score += 10; // penalize digits/underscores/hyphens
  const rareMatches = word.match(/[qxzj]/gi);
  if (rareMatches) score += rareMatches.length; // lightly penalize rare letters
  return score;
};

// Parse words from text (.txt/.csv). Keeps unicode letters, digits, _ and -
export const parseWordList = (text: string): string[] => {
  const tokens = (text.toLowerCase().match(/[\p{L}0-9_\-]+/gu) || [])
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && t.length <= 24);
  return Array.from(new Set(tokens));
};
