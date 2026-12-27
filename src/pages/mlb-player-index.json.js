import {playerDisplayName} from "../lib/mlb/identity-display.mjs";
import {playerCatalog} from "../lib/mlb/archive-data.mjs";
export const prerender=true;
export function GET(){
 const rows=[...playerCatalog].sort((a,b)=>b.tradeIds.length-a.tradeIds.length||a.name.localeCompare(b.name)).map(p=>({name:p.name,displayName:playerDisplayName(p),slug:p.slug,aliases:p.aliases||[],tradeCount:p.tradeIds.length}));
 return new Response(JSON.stringify(rows),{headers:{"content-type":"application/json; charset=utf-8","x-robots-tag":"noindex"}});
}
