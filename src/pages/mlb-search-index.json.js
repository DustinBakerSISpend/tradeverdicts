import {activeTrades,getYear} from "../lib/mlb/archive-data.mjs";
export const prerender=true;
export function GET(){
 const rows=activeTrades.map(t=>({slug:t.slug,headline:t.headline,date:t.date,year:getYear(t),terms:[t.headline,...Object.values(t.labels||{}),...t.assets.flatMap(a=>[a.asset,a.selectedPlayer||""])].join(" ").normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase(),category:t.privateCoverageCategory,grades:t.grades}));
 return new Response(JSON.stringify(rows),{headers:{"content-type":"application/json; charset=utf-8","x-robots-tag":"noindex"}});
}
