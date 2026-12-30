// Presentation-only: missing grades are not failures or reader-facing statuses.
export const publicGrade = value => /^[A-F](?:[+-])?$/.test(String(value ?? "").trim());
