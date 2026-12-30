import {playerCatalog} from "../mlb/archive-data.mjs";
import {playerDisplayName} from "../mlb/identity-display.mjs";
import {mergeDraftDirectoryRows} from "./player-integration.js";
export const mlbDraftDirectory=mergeDraftDirectoryRows("mlb",playerCatalog.map(p=>({...p,tradeCount:p.tradeIds.length,displayName:playerDisplayName(p)}))).map(p=>({...p,tradeIds:p.tradeIds||[],displayName:p.displayName||p.name}));
