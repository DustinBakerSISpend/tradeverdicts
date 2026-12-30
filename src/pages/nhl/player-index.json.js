import {isNhlVisible} from "../../lib/nhl/launch-controls.mjs";
import {model} from "../../lib/nhl/model.mjs";
import {nhlPlayerDirectoryRows} from "../../lib/nhl/player-directory.mjs";
import {draftPlayersEnabled} from "../../lib/draft/player-integration.js";
import {nhlDraftDirectory} from "../../lib/draft/nhl-directory.js";
export const prerender=true;
export function GET(){
 return new Response(JSON.stringify(isNhlVisible()?(draftPlayersEnabled?nhlDraftDirectory.map(p=>({type:"player",name:p.name+(p.disambiguation?" ("+p.disambiguation+")":""),slug:p.slug,count:p.count,aliases:p.aliases||[],lastInitial:p.lastInitial,surname:p.surname,draftCount:p.draftCount||0})):nhlPlayerDirectoryRows(model)):[]),{headers:{"Content-Type":"application/json; charset=utf-8","X-Robots-Tag":"noindex"}});
}
