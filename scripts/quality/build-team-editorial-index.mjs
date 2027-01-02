import fs from 'node:fs';
import path from 'node:path';
const dir=path.join('src','data','editorial');
const leagues=['nfl','nba','mlb','nhl'];
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
const trades=Object.fromEntries(leagues.map(l=>[l,new Map(read(path.join('src','data',l,'trades.json')).filter(t=>t.slug).map(t=>[t.slug,t]))]));
const out=Object.fromEntries(leagues.map(l=>[l,{}]));
function* links(value){
 if(Array.isArray(value)){for(const v of value)yield* links(v)}
 else if(value&&typeof value==='object'){for(const [k,v] of Object.entries(value)){if((k==='href'||k==='tradeHref')&&typeof v==='string')yield v;else yield* links(v)}}
}
for(const f of fs.readdirSync(dir).sort()){
 if(!f.endsWith('.json')||['photo-library.json','team-article-index.json'].includes(f))continue;
 const a=read(path.join(dir,f));
 if(!a.entries||!a.path||!a.hero)continue;
 const matched=new Set(),seen=new Set();
 for(const e of [...a.entries,...(Array.isArray(a.researchTradeHrefs)?a.researchTradeHrefs.map(href=>({href})):[])]){
  if(e.teamSlug)matched.add((a.league||'nfl')+'|'+e.teamSlug);
  for(const href of new Set(links(e))){
   if(!href.startsWith('/'))continue;
   const parts=href.split('/').filter(Boolean);
   if(!parts.includes('trades')||parts.length<2)continue;
   const l=parts[0]==='trades'?'nfl':parts[0],key=parts.at(-1);
   if(!trades[l]||seen.has(l+'|'+key))continue;seen.add(l+'|'+key);
   const trade=trades[l].get(key);
   if(!trade)throw Error('Unresolved editorial trade '+a.slug+' '+href);
   for(const team of trade.teams)matched.add(l+'|'+team);
  }
 }
 if(!matched.size)continue; // Not every editorial article names a specific transaction/team.
 const card=Object.fromEntries(['title','slug','path','hero','date','teaser'].map(k=>[k,a[k]]));
 if(!fs.existsSync(path.join('public','articles',a.slug,a.hero.name+'.jpg')))throw Error('Missing editorial hero '+a.slug);
 for(const key of [...matched].sort()){const [l,team]=key.split('|');if(!out[l])throw Error('Invalid article league '+l);(out[l][team]??=[]).push(card)}
 console.log(a.slug,matched.size,'teams');
}
for(const teams of Object.values(out))for(const items of Object.values(teams))items.sort((a,b)=>b.date.localeCompare(a.date)||Number(['worst-nfl-trades-2026','best-nba-trades-2026'].includes(b.slug))-Number(['worst-nfl-trades-2026','best-nba-trades-2026'].includes(a.slug))||b.slug.localeCompare(a.slug));
fs.writeFileSync(path.join(dir,'team-article-index.json'),JSON.stringify(out,null,2)+'\n');
console.log('Team editorial placements: '+Object.values(out).flatMap(x=>Object.values(x)).reduce((n,items)=>n+items.length,0));
