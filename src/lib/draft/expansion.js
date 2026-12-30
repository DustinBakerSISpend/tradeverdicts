import {draftEnabled,hasDraftFeature} from "./release-gate.mjs";
import fs from "node:fs";
import {expansionRevision} from "./expansion-revision.js";
import path from "node:path";
const root=path.join(process.cwd(),"src","data","draft");
export const expansionPreviewEnabled=hasDraftFeature;
const empty={years:[],profiles:[],bySelection:{},byTrade:{},pickLinks:{},report:{}};
// These are local private preview files, not public client assets. Read JSON on demand
// instead of asking Vite to transform many megabytes of data into JavaScript.
const cache=new Map(),yearCache=new Map();
// Revision is generated from the two compact indexes to invalidate Astro route caches.
export {expansionRevision};
function cachedRead(file,map,limit=4){
 const info=fs.statSync(file),old=map.get(file);
 if(old?.mtime===info.mtimeMs&&old?.size===info.size)return old.value;
 const value=JSON.parse(fs.readFileSync(file,"utf8").replace(/^\uFEFF/,""));
 map.delete(file);map.set(file,{mtime:info.mtimeMs,size:info.size,value});
 if(map.size>limit)map.delete(map.keys().next().value);
 return value;
}
export const expansionIndex=sport=>{
 if(!draftEnabled(sport)||!["mlb","nhl"].includes(sport))return empty;
 const file=path.join(root,"expansion-index",sport+".json");
 return fs.existsSync(file)?cachedRead(file,cache):empty;
};
export const expansionYears=sport=>expansionIndex(sport).years;
export const expansionReady=sport=>expansionYears(sport).length>0;
export const yearKey=d=>d.edition||String(d.year);
export const pickPath=(sport,d,p)=>"/"+sport+"/draft/"+yearKey(d)+"/"+p.slug+"/";
export const classPath=(sport,d,p)=>"/"+sport+"/teams/"+p.teamSlug+"/draft/"+yearKey(d)+"/";
export const gradeText=g=>g||"N/A";
export async function expansionDocument(sport,edition){
 if(!draftEnabled(sport)||!["mlb","nhl"].includes(sport)||!/^\d{4}(?:-[a-z-]+)?$/.test(edition))throw Error("Invalid private draft edition");
 const file=path.join(root,sport,edition+".json");
 if(!fs.existsSync(file))throw Error("Missing draft edition "+sport+" "+edition);
 return {...cachedRead(file,yearCache,8),edition};
}
export function expansionDraftPaths(sport){
 if(!expansionReady(sport))return [];
 return [{params:{path:undefined},props:{sport,kind:"hub"}},...expansionYears(sport).flatMap(d=>[
  {params:{path:yearKey(d)},props:{sport,kind:"year",edition:yearKey(d)}},
  ...d.picks.map(p=>({params:{path:yearKey(d)+"/"+p.slug},props:{sport,kind:"pick",edition:yearKey(d),pickSlug:p.slug}}))
 ])];
}
export function expansionTeamPaths(sport){
 if(!expansionReady(sport))return [];
 const years=expansionYears(sport),all=[...new Set(years.flatMap(d=>d.classes.map(c=>c.teamSlug)))];
 return [...all.map(team=>({params:{team,year:undefined},props:{sport,kind:"team",teamSlug:team}})),
 ...years.flatMap(d=>d.classes.map(c=>({params:{team:c.teamSlug,year:yearKey(d)},props:{sport,kind:"class",edition:yearKey(d),teamSlug:c.teamSlug}})))];
}
export const expansionTradePicks=(sport,slug)=>expansionIndex(sport).byTrade[slug]||[];
export const expansionPickLinks=(sport,selectionId)=>expansionIndex(sport).pickLinks[selectionId]||[];
export const expansionPickPlayer=(sport,p)=>expansionIndex(sport).bySelection[p.selectionId]?"/"+sport+"/players/"+encodeURIComponent(expansionIndex(sport).bySelection[p.selectionId])+"/":null;
