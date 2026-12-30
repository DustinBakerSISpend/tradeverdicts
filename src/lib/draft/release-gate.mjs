// Public release includes three sports; MLB stays private.
export const PUBLIC_DRAFT_SPORTS=Object.freeze(["nfl","nba","nhl"]);
export const publicDraftEnabled=sport=>PUBLIC_DRAFT_SPORTS.includes(sport);
export const privateDraftPreview=Boolean(import.meta.env?.DEV&&process.env.NFL_DRAFT_PRIVATE_PREVIEW==="1");
export const draftEnabled=sport=>publicDraftEnabled(sport)||privateDraftPreview&&["nfl","nba","mlb","nhl"].includes(sport);
export const hasDraftFeature=PUBLIC_DRAFT_SPORTS.length>0||privateDraftPreview;
