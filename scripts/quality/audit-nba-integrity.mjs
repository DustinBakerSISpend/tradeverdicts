import fs from 'node:fs';
import assert from 'node:assert/strict';
const base=new URL('../../src/data/nba/',import.meta.url);
const read=name=>JSON.parse(fs.readFileSync(new URL(name,base),'utf8'));
const t=read('trades.json'),e=read('trade-editorial-coverage.json'),p=read('players.json');
const unique=(arr,k)=>assert.equal(new Set(arr.map(x=>x[k])).size,arr.length,k+' duplicate');
unique(t,'id');unique(t,'slug');unique(p,'id');unique(p,'slug');unique(e,'tradeSlug');
const active=t.filter(x=>!x.archiveWithdrawn&&!(x.archiveSuppressed&&x.supersededBy));
const slugs=new Set(active.map(x=>x.slug)),ids=new Set(active.map(x=>x.id));
assert.ok(active.every(x=>typeof x.canonicalKey==='string'&&x.canonicalKey.trim()),'Missing canonical trade identity');
unique(active,'canonicalKey');
for(let x of t.filter(x=>x.archiveWithdrawn)){assert.ok(x.withdrawalReason&&x.withdrawalSources?.length,x.slug);assert.ok(!slugs.has(x.slug));}
for(let x of t.filter(x=>x.archiveSuppressed&&x.supersededBy))assert.ok(ids.has(x.supersededBy)||t.some(y=>y.id===x.supersededBy&&(y.archiveSuppressed||y.archiveWithdrawn)),x.slug+' redirect target');
const em=new Map(e.map(x=>[x.tradeSlug,x]));
const urls=o=>JSON.stringify(o??[]).includes('https://')||JSON.stringify(o??[]).includes('http://');
const bad=/O\?Neal|O\?Bryant|Da\?Sean|E\?Twaun|De\?Aaron|De\?Andre|Schr\?der|Fox\?LaVine|\(\?-\?\)|\ufffd/u;
let seen=new Map(),missingGrade=0;
for(let x of active){
 assert.ok(!/\p{L}\?\p{L}|\uFFFD/u.test(x.seoTitle??""),x.slug+" title encoding");
 assert.ok(!/Record Superseded/i.test(x.verdict??''),x.slug+' superseded active');
 assert.ok(urls(x.sources)||urls(em.get(x.slug)?.sources),x.slug+' no sources');
 assert.ok(!/\bPartner\b/.test(x.verdict??''),x.slug+' anonymous verdict');
 for(let k of ['summary','analysis','seoTitle'])assert.ok(!bad.test(x[k]??''),x.slug+' '+k);
 for(let a of x.assetLedger??[]) assert.ok(!bad.test(a.displayText??''),x.slug+' asset text');
 let key=JSON.stringify([x.tradeDate,[...x.teams].sort(),(x.assetLedger??[]).map(a=>[a.type,a.displayText,a.fromTeam,a.toTeam].join('|')).sort()]);
 assert.ok(!seen.has(key),x.slug+' exact asset duplicates '+seen.get(key));seen.set(key,x.slug);
 for(let team of x.teams)if(!x.grades?.[team])missingGrade++;
}
for(let s of ['future-draft-considerations-418e1831bc','future-draft-pick-f1a16caca1','player-to-be-named-later-f8db3bb4aa','future-draft-considerations-in-1973-draft']) assert.equal(p.find(x=>x.slug===s)?.nonPlayerAsset,true,s);
let b=t.find(x=>x.slug==='19710122-f5bad0c6c550').assetLedger.find(a=>a.assetId==='BKN-1971-0037-sent-01');
assert.equal(b.playerId,'nba-player-bill-bunting');
let h=t.find(x=>x.slug==='19770201-70ab8db2aaf9').assetLedger.find(a=>a.assetId==='BKN-1977-0069-received-02');
assert.equal(h.playerId,'nba-player-darnell-hillman-7a28f5183a');
assert.equal(t.find(x=>x.slug==='20230706-fa806b818211').assetLedger.find(a=>a.assetId==='BKN-2023-0235-received-01').type,'future_consideration');
assert.equal(t.find(x=>x.slug==='dallas-mavericks-trade-2025-02-02-0149').confidence,'high');
assert.ok(em.has('nique-clifford-thunder-kings-trade-2026-11-08'));
console.log(JSON.stringify({storedTrades:t.length,activeTrades:active.length,withdrawn:t.filter(x=>x.archiveWithdrawn).length,suppressed:t.filter(x=>x.archiveSuppressed&&x.supersededBy).length,editorialRows:e.length,players:p.length,missingGradeSides:missingGrade,validSourceCoverage:active.length,exactActiveDuplicateSignatures:0},null,2));
