/**
 * MLB public-data integrity gates. Structural checks, not a substitute for historical research.
 * Run from repository root: node scripts/quality/audit-mlb-integrity.mjs
 * Never guesses unresolved terms, changes grades, or rewrites the dataset.
 */
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { historicalLabelCorrection } from './audit-mlb-integrity-era.mjs';
const dir=path.resolve('src/data/mlb');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const files=new Map();
function read(name){
 const file=path.join(dir,name),bytes=fs.readFileSync(file);
 files.set(file,sha(bytes));return JSON.parse(bytes);
}
const raw=read('trades.json'), players=read('players.json'), clubs=read('club-catalog.json'), ledger=read('launch-eligibility.json');
const errors=[],warnings=[];
const check=(condition,message)=>{if(!condition)errors.push(message)};
const publicTrades=raw.filter(t=>t.canonicalAdmission===true&&!t.duplicateOf);
const redirects=raw.filter(t=>t.duplicateOf);
const grades={'A+':13,A:12,'A-':11,'B+':10,B:9,'B-':8,'C+':7,C:6,'C-':5,'D+':4,D:3,'D-':2,F:1};
const allowedGrade=new Set([...Object.keys(grades),'N/A','Held','NOT_ASSESSABLE',null]);
const unallocatedKinds=new Set(['unresolved','unverified_consideration']);
const norm=s=>String(s??'').normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const identity=(a)=>norm(a.playerSlug||a.playerId||a.asset);
const idMap=new Map(),slugMap=new Map(),signatureMap=new Map(),playerBySlug=new Map(),playerById=new Map(),publicByRef=new Map(),sameDayDirection=new Map();
const counts={assets:0,linkedAssets:0,reciprocalLinks:0,qualifiedDate:0,unresolvedDirection:0,knownDisputedTransactions:0,gradeSlots:0,gradeDistribution:{},sourceLinks:0};
const unresolvedEmptyIds=new Set(['mlb-33355d89d4f35d22a514777a9bf0c370']); // Tony Gonzalez: disputed linked vs. separate transfer.
const isUrl=value=>{try{const url=new URL(value);return typeof value==='string'&&['https:','http:'].includes(url.protocol)&&!!url.hostname;}catch{return false}};
for(const t of raw){
 check(typeof t.id==='string'&&!!t.id,'Missing trade ID');
 check(typeof t.slug==='string'&&/^[a-z0-9][a-z0-9._-]*$/i.test(t.slug),'Invalid trade slug '+t.id);
 check(!idMap.has(t.id),'Duplicate trade ID '+t.id);idMap.set(t.id,t);
 check(!slugMap.has(t.slug),'Duplicate trade slug '+t.slug);slugMap.set(t.slug,t);
}
for(const t of publicTrades){publicByRef.set(t.id,t);publicByRef.set(t.slug,t)}
const indexPaths=new Set(ledger.indexPaths);
check(indexPaths.size===ledger.indexPaths.length,'Repeated launch index path');
check(indexPaths.size===ledger.indexPathCount,'Launch index-path count mismatch');
check(publicTrades.length===ledger.qualifiedPublicTradeCount,'Public trade count does not reconcile');
check(redirects.length===ledger.redirectCount,'Redirect count does not reconcile');
check(players.length===ledger.playerCount,'Player directory count does not reconcile');
const indexed=publicTrades.filter(t=>indexPaths.has('/mlb/trades/'+t.slug+'/')).length;
check(indexed===ledger.indexTradeCount,'Indexed trade count does not reconcile');
check(publicTrades.length-indexed===ledger.supportingTradeCount,'Supporting trade count does not reconcile');
for(const t of redirects){
 const dest=idMap.get(t.duplicateOf)||slugMap.get(t.duplicateOf);
 check(dest?.canonicalAdmission===true&&!dest.duplicateOf,'Redirect has invalid public destination '+t.slug);
 check(!indexPaths.has('/mlb/trades/'+t.slug+'/'),'Redirect listed as indexable '+t.slug);
}
for(const p of players){
 check(typeof p.slug==='string'&&!!p.slug&&!playerBySlug.has(p.slug),'Duplicate/empty player slug '+p.slug);
 playerBySlug.set(p.slug,p);
 if(p.playerId!=null){const id=String(p.playerId);check(!playerById.has(id),'Duplicate player ID '+id);playerById.set(id,p)}
 check(Array.isArray(p.tradeIds)&&p.tradeIds.length>0,'Player has no trade history '+p.slug);
 check(new Set(p.tradeIds).size===p.tradeIds.length,'Repeated player trade membership '+p.slug);
}
for(const t of publicTrades){
 const tag=t.slug;
 check(typeof t.title==='string'&&!!t.title.trim()&&typeof t.headline==='string'&&!!t.headline.trim(),'Missing public title '+tag);
 check(!/[\uFFFD]|\w\?\w|(?:\.\.\.|…)$/u.test(t.headline),'Broken or truncated public headline '+tag);
 check(Array.isArray(t.teams)&&t.teams.length>=2&&new Set(t.teams).size===t.teams.length,'Invalid participants '+tag);
 check(Array.isArray(t.archiveTeams)&&t.archiveTeams.length>=2&&t.archiveTeams.every(k=>clubs[k]),'Unknown archive club '+tag);
 check(t.teams.every(k=>typeof t.labels?.[k]==='string'&&t.labels[k].trim()),'Missing team label '+tag);
 for(const k of t.teams)check(historicalLabelCorrection(t,k)===null,'Anachronistic era label '+tag+' / '+k);
 const year=Number(String(t.date??t.dateLabel??'').match(/\b\d{4}\b/)?.[0]);
 if(year>=2016)check(t.labels?.['los-angeles-angels']!=='Los Angeles Angels of Anaheim','Outdated Angels franchise label '+tag);
 if(t.date==null||String(t.date).length<10){counts.qualifiedDate++;check(typeof t.dateLabel==='string'&&!!t.dateLabel.trim(),'Qualified date has no human date label '+tag);}
 else{
  check(/^\d{4}-\d{2}-\d{2}$/.test(t.date)&&Number.isFinite(Date.parse(t.date)),'Malformed exact date '+tag);
  if(Number.isFinite(Date.parse(t.date)))check(new Date(Date.parse(t.date)).toISOString().slice(0,10)===t.date,'Impossible calendar date '+tag);
 }
 check(Array.isArray(t.sources)&&t.sources.length>0,'No documented source '+tag);
 for(const s of t.sources??[]){counts.sourceLinks++;check(isUrl(s),'Invalid source URL '+tag)}
 check(Object.keys(t.grades||{}).every(k=>t.teams.includes(k))&&t.teams.every(k=>Object.hasOwn(t.grades||{},k)),'Grade team mismatch '+tag);
 for(const g of Object.values(t.grades||{})){counts.gradeSlots++;counts.gradeDistribution[String(g)]=(counts.gradeDistribution[String(g)]||0)+1;check(allowedGrade.has(g),'Unknown grade token '+tag+': '+g)}
 if(t.winner){
  check(t.teams.includes(t.winner),'Winner not in trade '+tag);
  if(grades[t.grades?.[t.winner]])check(!Object.entries(t.grades).some(([k,g])=>k!==t.winner&&grades[g]>grades[t.grades[t.winner]]),'Winner graded below other participant '+tag);
 }
 if(!t.assets?.length){counts.knownDisputedTransactions++;check(unresolvedEmptyIds.has(t.id)&&/unresolved/i.test(t.summary||'')&&t.sources.length>1,'Unexplained missing asset list '+tag);}
 const assetKeys=[];
 for(const a of t.assets||[]){
  counts.assets++;
  check(typeof a.asset==='string'&&!!a.asset.trim(),'Empty asset name '+tag);
  if(a.fromTeam==null||a.toTeam==null){counts.unresolvedDirection++;check(unallocatedKinds.has(a.type),'Missing direction on a documented asset '+tag)}
  check(a.fromTeam==null||t.teams.includes(a.fromTeam),'Asset giver is not a participant '+tag);
  check(a.toTeam==null||t.teams.includes(a.toTeam),'Asset receiver is not a participant '+tag);
  check(a.fromTeam==null||a.toTeam==null||a.fromTeam!==a.toTeam,'Self-directed asset '+tag);
  const key=[a.fromTeam,a.toTeam,a.type,norm(a.asset)].join('>');
  assetKeys.push(key);
  if(a.playerSlug){
   counts.linkedAssets++;
   const p=playerBySlug.get(a.playerSlug);
   check(!!p,'Missing player profile '+tag+' / '+a.playerSlug);
   if(a.playerId!=null&&p?.playerId!=null)check(String(a.playerId)===String(p.playerId),'Player ID mismatch '+tag+' / '+a.playerSlug);
   check(p?.tradeIds?.includes(t.id)||p?.tradeIds?.includes(t.slug),'Missing player backlink '+tag+' / '+a.playerSlug);
   if(String(t.date).length===10&&a.fromTeam&&a.toTeam){
    const k=[t.date,a.fromTeam,a.toTeam,a.playerSlug].join('|');
    const prev=sameDayDirection.get(k);
    if(prev&&prev!==t.id)warnings.push('Review same-day same-direction player movement: '+prev+' / '+t.id+' ('+a.playerSlug+')');
    sameDayDirection.set(k,t.id);
   }
  }
 }
 check(new Set(assetKeys).size===assetKeys.length,'Repeated identical asset leg '+tag);
 // Exact participant/date/asset signatures are only safe for definite dates and nonempty terms.
 if(typeof t.date==='string'&&t.date.length===10&&assetKeys.length){
  const sig=[t.date,[...t.teams].sort().join('|'),assetKeys.sort().join('|')].join('::');
  check(!signatureMap.has(sig),'Identical transaction signature '+tag+' / '+signatureMap.get(sig));
  signatureMap.set(sig,tag);
 }
}
for(const p of players)for(const ref of p.tradeIds){
 counts.reciprocalLinks++;
 const t=publicByRef.get(ref);
 check(!!t,'Player history references missing/redirect trade '+p.slug+' / '+ref);
 if(t)check(t.assets?.some(a=>a.playerSlug===p.slug||(a.playerId!=null&&p.playerId!=null&&String(a.playerId)===String(p.playerId))),'Player history points to unrelated trade '+p.slug+' / '+ref);
}
// Regressions for independently verified published fact and duplicate mistakes.
const cab=idMap.get('CHAT-NYY-OWNER-1993');
if(cab?.canonicalAdmission===true){
 const b=cab.sections.map(s=>s.body).join('\n');
 check(!/\b34 RBIs?\b/i.test(b)&&/\b51 RBIs?\b/i.test(b)&&/\b34 stolen bases\b/i.test(b),'Caballero 2026 RBI/stolen-base transposition');
}
const kim=idMap.get('CHAT-PIT-714');
if(kim)check(kim.duplicateOf==='mlb-b0a355f70bc9588ba9340d12697b6c04','Kim Allen duplicate not redirected');
// The 2020 Brash PTBNL was resolved on September 17, not a separate trade.
const brash=idMap.get('CHAT-SEA-84813');
if(brash?.canonicalAdmission===true){
 const asset=brash.assets.find(a=>a.playerId===666374);
 const route='/mlb/trades/'+brash.slug+'/';
 check(asset?.playerSlug==='matt-brash'&&asset.settlementDate==='2020-09-17'&&asset.fromTeam==='san-diego-padres'&&asset.toTeam==='seattle-mariners','Matt Brash PTBNL lost its verified identity or settlement');
 check(playerBySlug.get('matt-brash')?.tradeIds?.includes(brash.id),'Matt Brash player profile lost trade backlink');
 check(brash.seoIndexEligible===true&&indexPaths.has(route)&&brash.gradeNotes?.['seattle-mariners']?.hold===false&&brash.gradeNotes?.['san-diego-padres']?.hold===false,'Resolved Brash trade not eligible for indexing');
}
for(const [file,before] of files)check(sha(fs.readFileSync(file))===before,'Audit unexpectedly modified '+file);
console.log(JSON.stringify({publicTrades:publicTrades.length,redirects:redirects.length,playerProfiles:players.length,...counts,warningCount:warnings.length,warnings,errorCount:errors.length,errors:errors.slice(0,50)},null,2));
if(errors.length)process.exitCode=1;
