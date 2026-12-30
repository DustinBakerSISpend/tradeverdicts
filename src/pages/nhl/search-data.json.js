import {isNhlVisible} from "../../lib/nhl/launch-controls.mjs";
import {model,searchRows} from "../../lib/nhl/model.mjs";
import {mergeDraftMasterRows,draftPlayersEnabled} from "../../lib/draft/player-integration.js";
export const prerender=true;
export function GET(){
 const enabled=isNhlVisible();
 return new Response(JSON.stringify(enabled?{rows:draftPlayersEnabled?mergeDraftMasterRows("nhl",searchRows()):searchRows(),pairs:model.pairRows.map(p=>({key:p.key,count:p.count,trades:p.records.map(t=>t.slug)})),dates:model.active.filter(t=>t.datePrecision==="day").map(t=>({slug:t.slug,date:t.date,name:t.headline})),random:model.active.map(t=>t.slug)}:{rows:[],pairs:[],dates:[],random:[]}),{headers:{"Content-Type":"application/json; charset=utf-8","X-Robots-Tag":"noindex"}});
}
