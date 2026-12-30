import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {masterResultUrl, matchMasterSearch} from '../../src/utils/masterSearch.mjs';
import {chooseRandomTrade} from '../../src/utils/randomTrade.mjs';
const root=process.argv[2]||'dist',reportPath=process.argv[3]||'reports/search-routes-audit.json';
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8').replace(/^\uFEFF/,''));
const fileSet=new Set(fs.readdirSync(root,{recursive:true}).map(x=>x.replaceAll('\\','/')));
const htmlExists=url=>fileSet.has(decodeURIComponent(url).replace(/^\//,'')+'index.html');
const errors=[],add=(...msg)=>errors.push(msg.join(' '));
const check=(value,...msg)=>{if(!value)add(...msg);};
const setOf=(arr,extract=x=>x.slug)=>new Set(arr.map(extract));
const equal=(a,b)=>a.size===b.size&&[...a].every(x=>b.has(x));
const master=read('master-search-index.json');
const nd=read('nhl/search-data.json');
const rowPrivate=x=>x.type==='executive'||Number(x.draftCount)>0||Boolean(x.draftYear)||x.draftYears?.length>0||x.draftTeams?.length>0||/(?:^|\/)gms\/|(?:^|\/)draft\//.test(x.path||x.href||x.url||'');
const endpoints={nfl:['api/player-search.json','nfl-search-data.json','api/random-trade.json'],nba:['api/nba-player-search.json','nba/search/data.json','nba/random-trade.json'],mlb:['mlb-player-index.json','mlb/search-data.json','mlb/random-trade.json'],nhl:['nhl/player-index.json','nhl/search-data.json','nhl/random-trade.json']};
const totals={};
for(const l of ['nfl','nba','mlb','nhl']){
 const pre=l==='nfl'?'':'/'+l,groups=master[l]||[],playerRows=read(endpoints[l][0]),tradeData=l==='nhl'?nd:read(endpoints[l][1]),tradeRows=l==='mlb'?tradeData.rows.map(r=>({slug:r[0]})):l==='nhl'?tradeData.rows.filter(r=>r.type==='trade'):tradeData;
 let rand;
 if(l==='nhl'&&!fileSet.has(endpoints[l][2])){add('missing shared NHL random endpoint');rand=nd.random;}else rand=read(endpoints[l][2]).map(x=>typeof x==='string'?x:x.slug);
 const allSlugs=new Set(),playerSlug=setOf(playerRows),masterPlayer=setOf(groups.filter(r=>r.type==='player'));
 check(groups.length>0,l,'master missing results');
 check(equal(playerSlug,masterPlayer),l,'master vs league player mismatch',playerSlug.size,masterPlayer.size);
 check(playerSlug.size===playerRows.length,l,'duplicate player endpoint identities');
 check(setOf(tradeRows).size===tradeRows.length,l,'duplicate trade endpoint identities');
 check(new Set(rand).size===rand.length,l,'duplicate random endpoint trade slugs');
 check(equal(new Set(rand),setOf(tradeRows)),l,'random pool vs trade search mismatch',rand.length,tradeRows.length);
 for(const r of groups){
   check(r.league===l&&(r.type==='player'||r.type==='team'||(l!=='mlb'&&r.type==='executive'))&&typeof r.name==='string'&&r.name.trim().length>0&&typeof r.slug==='string'&&r.slug.length>0,l,'malformed search record',r.type,r.slug);
   const key=r.type+':'+r.slug;check(!allSlugs.has(key),l,'duplicate master identity',key);allSlugs.add(key);
   check(l!=='mlb'||!rowPrivate(r),l,'private MLB record exposed by Master Search',key);
   check(htmlExists(masterResultUrl(r)),l,'master target missing',masterResultUrl(r));
 }
 for(const r of playerRows){check(l!=='mlb'||!rowPrivate(r),l,'private MLB player data exposed',r.slug);check(htmlExists(pre+'/players/'+r.slug+'/'),l,'player target missing',r.slug)}
 for(const r of tradeRows){check(!rowPrivate(r),l,'private trade data exposed',r.slug);check(htmlExists(pre+'/trades/'+r.slug+'/'),l,'trade target missing',r.slug)}
 for(const s of rand)check(htmlExists(pre+'/trades/'+s+'/'),l,'random target missing',s);
 // Exhaust representative pools, including duplicate/invalid history and cycle boundary.
 const sample=rand.slice(0,32),seen=new Set();let history=[];
 for(let i=0;i<sample.length;i++){const d=chooseRandomTrade(sample,history,()=>.42);check(!seen.has(d.slug),l,'random repeated within cycle');seen.add(d.slug);history=d.history}
 if(sample.length){const n=chooseRandomTrade(sample,history,()=>0);check(sample.length===1||n.slug!==history.at(-1),l,'random repeated at cycle reset')}
 totals[l]={master:groups.length,players:playerRows.length,trades:tradeRows.length,random:rand.length};
}
const rawNhlTrades=setOf(nd.rows.filter(r=>r.type==='trade'));
for(const p of nd.pairs){check(p.count===p.trades.length&&new Set(p.trades).size===p.trades.length&&p.trades.every(x=>rawNhlTrades.has(x)),'NHL pair malformed',p.key);check(htmlExists('/nhl/team-to-team-trade-history/'+p.key+'/'),'NHL pair missing',p.key)}
for(const d of nd.dates)check(/^\d{4}-\d{2}-\d{2}$/.test(d.date)&&rawNhlTrades.has(d.slug),'NHL date index malformed',d.slug);
check(equal(new Set(nd.random),rawNhlTrades),'NHL inline search random pool mismatch');
// Astro prerenders static JSON files; the hosted response headers come from _headers.
const headers=fs.readFileSync(path.join(root,'_headers'),'utf8');
const blocks=[...headers.matchAll(/^(\/[^\r\n]+)\r?\n((?:[ \t][^\r\n]*\r?\n?)+)/gm)];
const headerMap=new Map(blocks.map(m=>[m[1].trim(),m[2]]));
const discoveryJson=['master-search-index.json','mlb-search-index.json','mlb-date-index.json','mlb/team-to-team-trade-history/pair-index.json','api/on-this-day.json','api/team-trade-history.json','api/trades-by-year.json',...Object.values(endpoints).flat()];
for(const p of new Set(discoveryJson)){const h=headerMap.get('/'+p)||'';check(/X-Robots-Tag:\s*noindex/i.test(h)&&/Cache-Control:\s*public,\s*max-age=3600/i.test(h),'Static JSON lacks cache/noindex response headers',p)}
const sitemapText=fs.readFileSync(path.join(root,'sitemap-index.xml'),'utf8');
const sitemapFiles=[...sitemapText.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]));
const sitemapNames=new Set(sitemapFiles.map(u=>u.pathname.replace(/^\//,'')));
for(const u of sitemapFiles){check(u.origin==='https://tradeverdicts.com'&&fileSet.has(u.pathname.replace(/^\//,'')),'sitemap index references missing or off-site XML',u.href)}
check(sitemapNames.size===sitemapFiles.length,'sitemap index duplicate child');
for(const p of fileSet)if(/^sitemap.*[.]xml$/.test(p)&&p!=='sitemap-index.xml')check(sitemapNames.has(p),'unreferenced sitemap XML',p);
const out={totals,nhlPairs:nd.pairs.length,nhlExactDates:nd.dates.length,discoveryHeaderRules:new Set(discoveryJson).size,sitemapFiles:sitemapFiles.length,errors};fs.mkdirSync(path.dirname(reportPath),{recursive:true});fs.writeFileSync(reportPath,JSON.stringify(out,null,2));console.log(JSON.stringify({...out,errors:errors.slice(0,20)},null,2));if(errors.length)process.exitCode=1;

