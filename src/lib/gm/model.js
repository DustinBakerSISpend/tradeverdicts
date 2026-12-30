import {draftEnabled,hasDraftFeature} from "../draft/release-gate.mjs";
import fs from 'node:fs';
import path from 'node:path';
import {visibleGmIndex} from './visibility.mjs';
export const gmPreviewEnabled=hasDraftFeature;
const blank=league=>({league,people:[],tenures:[],teams:[],ranking:[],byTrade:{},byPick:{},byClass:{},report:{}});
const cache=new Map(),indexes=new WeakMap();
export function gmIndex(league){
 if(!draftEnabled(league)||!['nfl','nba','mlb','nhl'].includes(league))return blank(league);
 const file=path.resolve(process.cwd(),'src/data/gm',league+'-index.json');
 let st;try{st=fs.statSync(file)}catch{return blank(league)}
 const old=cache.get(league);
 if(old&&old.mtime===st.mtimeMs&&old.size===st.size)return old.d;
 const d=visibleGmIndex(JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')));
 cache.set(league,{mtime:st.mtimeMs,size:st.size,d});
 indexes.set(d,new Map(d.tenures.map(t=>[t.id,t])));
 return d;
}
const prefix=l=>l==='nfl'?'':'/'+l;
export const gmHubPath=l=>prefix(l)+'/gms/';
export const gmTeamPath=(l,team)=>gmHubPath(l)+'team/'+(gmIndex(l).aliases?.find(x=>x.slug===team)?.canonical||team)+'/';
export const gmPersonPath=(l,id)=>gmHubPath(l)+id+'/';
export const gmTenurePath=(l,pid,id)=>gmPersonPath(l,pid)+id+'/';
export const gmTenuresFor=(l,ids=[])=>{const d=gmIndex(l);const byId=indexes.get(d)||new Map(d.tenures.map(t=>[t.id,t]));return ids.map(id=>byId.get(id)).filter(Boolean)};
export const gmTradeLinks=(l,slug)=>Object.entries(gmIndex(l).byTrade?.[slug]||{}).flatMap(([team,ids])=>gmTenuresFor(l,ids).map(t=>({team,t,href:t.href})));
export const gmPickLinks=(l,selectionId)=>gmTenuresFor(l,gmIndex(l).byPick?.[selectionId]||[]).map(t=>({team:t.teamSlug,t,href:t.href}));
export const gmClassLinks=(l,team,edition)=>gmTenuresFor(l,gmIndex(l).byClass?.[team+'/'+edition]||[]).map(t=>({team,t,href:t.href}));
export function gmPaths(l){
 if(!draftEnabled(l))return [];
 const d=gmIndex(l);
 if(!d.people.length)return [];
 return [{params:{path:undefined},props:{league:l,kind:'hub'}},...d.people.map(p=>({params:{path:p.id},props:{league:l,kind:'person',id:p.id}})),...d.tenures.map(t=>({params:{path:t.personId+'/'+t.id},props:{league:l,kind:'tenure',id:t.id}})),...d.teams.filter(t=>t.tenureIds.length).map(t=>({params:{path:'team/'+t.slug},props:{league:l,kind:'team',id:t.slug}})),...d.teams.flatMap(t=>(t.executives||[]).filter(p=>p.tenureIds.length>1).map(p=>({params:{path:'team/'+t.slug+'/'+p.personId},props:{league:l,kind:'team-person',id:p.personId,teamSlug:t.slug}})))];
}
