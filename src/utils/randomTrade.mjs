// Draw without replacement until the available archive has been exhausted.
export function chooseRandomTrade(rows, previous = [], rng = Math.random) {
  if (!Array.isArray(rows)) throw new Error("Invalid random trade pool");
  const slugs = [...new Set(rows.map(row => typeof row === "string" ? row : row?.slug)
    .filter(slug => typeof slug === "string" && slug.length > 0 && !/[/?#\\\\]/u.test(slug)))];
  if (!slugs.length) throw new Error("Empty random trade pool");
  const valid = new Set(slugs);
  let history = Array.isArray(previous) ? [...new Set(previous.filter(slug => valid.has(slug)))] : [];
  const seen = new Set(history);
  let candidates = slugs.filter(slug => !seen.has(slug));
  if (!candidates.length) {
    // Start a new cycle, but avoid immediately repeating the previous draw.
    const last = history.at(-1);
    history = [];
    candidates = slugs.length > 1 ? slugs.filter(slug => slug !== last) : slugs;
  }
  const slug = candidates[Math.min(candidates.length - 1, Math.max(0, Math.floor(rng() * candidates.length)))];
  return { slug, history: [...history, slug] };
}
