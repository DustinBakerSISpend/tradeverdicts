import {isNhlVisible} from "../../lib/nhl/launch-controls.mjs";
import {model} from "../../lib/nhl/model.mjs";
import {nhlPlayerDirectoryRows} from "../../lib/nhl/player-directory.mjs";
export const prerender=true;
export function GET(){
 return new Response(JSON.stringify(isNhlVisible()?nhlPlayerDirectoryRows(model):[]),{headers:{"Content-Type":"application/json; charset=utf-8","X-Robots-Tag":"noindex"}});
}
