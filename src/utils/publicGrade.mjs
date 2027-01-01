// Letter-only predicate: do not use N/A as a ranked, graded or statistical outcome.
export const publicGrade = value => /^[A-F](?:[+-])?$/.test(String(value ?? "").trim());
// Display fallback for an individual trade's team-side grade box only.
export const tradeGradeLabel = value => publicGrade(value) ? String(value).trim() : 'N/A';
