import {pairsByKey} from "../../../lib/mlb/archive-data.mjs";
export const prerender=true;
export function GET(){return new Response(JSON.stringify([...pairsByKey.keys()]),{headers:{"Content-Type":"application/json; charset=utf-8","X-Robots-Tag":"noindex"}});}
