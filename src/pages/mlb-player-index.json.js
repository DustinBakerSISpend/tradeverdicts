import {playerDisplayName} from "../lib/mlb/identity-display.mjs";
import {mlbDraftDirectory as playerCatalog} from "../lib/draft/mlb-directory.js";
export const prerender=true;
export function GET(){
 const rows=[...playerCatalog].sort((a,b)=>(b.tradeCount||0)-(a.tradeCount||0)||a.name.localeCompare(b.name)).map(p=>({name:p.name,displayName:(p.displayName||playerDisplayName(p))+(p.disambiguation?" ("+p.disambiguation+")":""),slug:p.slug,aliases:p.aliases||[],tradeCount:p.tradeCount||0,draftCount:p.draftCount||0,draftYears:p.draftYears||[],draftTeams:p.draftTeams||[]}));
 return new Response(JSON.stringify(rows),{headers:{"content-type":"application/json; charset=utf-8","x-robots-tag":"noindex"}});
}
