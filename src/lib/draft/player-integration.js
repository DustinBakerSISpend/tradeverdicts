import {draftEnabled,hasDraftFeature} from "./release-gate.mjs";
import fs from "node:fs";
import path from "node:path";
import {expansionIndex} from "./expansion.js";
export const draftPlayersEnabled=hasDraftFeature;
const empty={profiles:[],bySelection:{},legacyAmbiguities:{},mergedAliases:{}};
let legacyCache=null,legacyMtime=0;
const legacyFile=path.join(process.cwd(),"src","data","draft","player-integration.json");
function sportData(sport){
 if(!draftEnabled(sport))return empty;
 if(sport==="mlb"||sport==="nhl")return expansionIndex(sport);
 if(sport!=="nfl"&&sport!=="nba")return empty;
 const info=fs.statSync(legacyFile);
 if(!legacyCache||info.mtimeMs!==legacyMtime){
  legacyCache=JSON.parse(fs.readFileSync(legacyFile,"utf8").replace(/^\uFEFF/,""));
  legacyMtime=info.mtimeMs;
 }
 return legacyCache[sport]||empty;
}
const lookupCache=new WeakMap();
function profilesBySlug(sport){
 const data=sportData(sport);
 if(!lookupCache.has(data))lookupCache.set(data,new Map(data.profiles.map(p=>[p.slug,p])));
 return lookupCache.get(data);
}
export const draftPlayerProfile=(sport,slug)=>draftPlayersEnabled?profilesBySlug(sport).get(slug):undefined;
export const ambiguousDraftPlayer=(sport,slug)=>{const a=draftPlayersEnabled&&sportData(sport).legacyAmbiguities?.[slug];return a?{...a,profiles:a.choices.map(s=>profilesBySlug(sport).get(s)).filter(Boolean)}:undefined};
export const draftProfiles=(sport)=>draftPlayersEnabled?(sportData(sport).profiles||[]):[];
export const draftOnlyProfiles=(sport,existing)=>draftProfiles(sport).filter(p=>!existing.has(p.slug));
export const draftPlayerHref=(sport,p)=>{const slug=sportData(sport).bySelection[p.selectionId];return draftPlayersEnabled&&slug?(sport==="nfl"?"":"/"+sport)+"/players/"+encodeURIComponent(slug)+"/":null};
export function mergeDraftDirectoryRows(sport,rows){
 if(!draftEnabled(sport))return rows;
 const archive=sportData(sport);
 const map=new Map(rows.filter(r=>!archive.legacyAmbiguities?.[r.slug]).map(r=>[r.slug,{...r}]));
 for(const [alias,target] of Object.entries(sportData(sport).tradeAliases||{})){
  const a=map.get(alias),t=map.get(target);
  if(!a||!t)continue;
  const tradeIds=[...new Set([...(t.tradeIds||[]),...(a.tradeIds||[])])];
  map.set(target,{...t,tradeIds,tradeCount:tradeIds.length||Math.max(t.tradeCount||0,a.tradeCount||0),aliases:[...new Set([...(t.aliases||[]),a.name,...(a.aliases||[])])]});
  map.delete(alias);
 }
 for(const p of draftProfiles(sport)){
  const old=map.get(p.slug);
  if(old){map.set(p.slug,{...old,draftCount:p.draftCount,draftYear:p.firstDraftYear,draftYears:[...new Set(p.drafts.map(x=>x.year))],draftTeams:p.draftTeams,disambiguation:p.disambiguation,aliases:[...new Set([...(old.aliases||[]),...p.aliases]) ]});}
  else map.set(p.slug,{name:p.name,slug:p.slug,lastInitial:p.lastInitial,tradeCount:p.tradeLinks?.length||0,draftCount:p.draftCount,draftYear:p.firstDraftYear,draftYears:[...new Set(p.drafts.map(x=>x.year))],draftTeams:p.draftTeams,disambiguation:p.disambiguation,aliases:p.aliases});
 }
 return [...map.values()].sort((a,b)=>a.name.localeCompare(b.name)||a.slug.localeCompare(b.slug));
}
export function mergeDraftMasterRows(sport,rows){
 if(!draftEnabled(sport))return rows;
 const map=new Map(rows.filter(r=>r.type==="player").map(r=>[r.slug,r]));
 const teams=rows.filter(r=>r.type!=="player");
 const players=mergeDraftDirectoryRows(sport,[...map.values()].map(r=>({...r,tradeCount:r.count}))).map(r=>({league:sport,type:"player",name:r.name,slug:r.slug,count:r.tradeCount||0,draftCount:r.draftCount||0,draftYear:r.draftYear,disambiguation:r.disambiguation,aliases:r.aliases||[]}));
 return [...players,...teams];
}

export const draftMergedAliases=(sport,existing)=>draftPlayersEnabled?Object.entries(sportData(sport).mergedAliases||{}).filter(([alias,target])=>!existing.has(alias)&&alias!==target):[];

export const draftTradeAliases=(sport)=>draftPlayersEnabled?(sportData(sport).tradeAliases||{}):{};
