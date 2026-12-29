/** Scores a query found exactly as typed: higher at the start of a word, near the front and in short text. 0 means no match. */
export function directScore(query: string, text: string): number {
  const hay = text.toLowerCase();
  const at = hay.indexOf(query.toLowerCase().trim());
  if (at < 0) return 0;
  const atWord = at === 0 || /[^a-z0-9]/.test(hay.charAt(at - 1));
  return 100 + (atWord ? 50 : 0) - Math.min(at, 40) - Math.min(hay.length / 20, 10);
}

/**
 * Like directScore, but forgives missing letters as long as the rest are in order.
 * Runs of letters and letters at the start of a word score higher.
 */
export function fuzzyScore(query: string, text: string): number {
  const needle = query.toLowerCase().replace(/\s+/g, "");
  if (!needle) return 1;
  const direct = directScore(query, text);
  if (direct) return direct;

  const hay = text.toLowerCase();
  let score = 0;
  let from = 0;
  let run = 0;
  for (const letter of needle) {
    const at = hay.indexOf(letter, from);
    if (at < 0) return 0;
    const starts = at === 0 || /[^a-z0-9]/.test(hay.charAt(at - 1));
    run = at === from ? run + 1 : 0;
    score += 1 + run * 2 + (starts ? 4 : 0) - Math.min((at - from) * 0.15, 2);
    from = at + 1;
  }
  // Scattered single letters aren't what anyone meant.
  return score / needle.length > 1.6 ? score : 0;
}

/**
 * How well an entry answers a search. Every word has to match something, in any order.
 * Missing letters are forgiven in the label only. Nobody sees the keywords, so a loose
 * match there would look random.
 */
export function searchScore(query: string, entry: { label: string; keywords?: string; hint?: string }): number {
  const words = query.split(/\s+/).filter(Boolean);
  let total = 0;
  for (const word of words) {
    const score = Math.max(
      fuzzyScore(word, entry.label),
      directScore(word, entry.keywords ?? "") * 0.6,
      directScore(word, entry.hint ?? "") * 0.4,
    );
    if (!score) return 0;
    total += score;
  }
  return total / words.length;
}
