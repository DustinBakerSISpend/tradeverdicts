import fs from 'node:fs';import assert from 'node:assert/strict';
import {getSearchablePlayerRecords} from '../../src/utils/publicRecords.js';
const read=n=>JSON.parse(fs.readFileSync(new URL('../../src/data/nfl/'+n+'.json',import.meta.url),'utf8'));
const trades=read('trades'),players=read('players'),redirects=read('audit-confirmed-redirects'),suppressions=read('trade-suppressions');
const publicTrades=trades.filter(x=>!x.suppressed&&!x.hidden&&!x.holdConflict&&!['suppressed','hidden','hold-conflict'].includes(x.publishStatus));
const publicPlayers=getSearchablePlayerRecords(players,publicTrades);
const tradeMap=new Map(publicTrades.map(t=>[t.slug,t])),playerMap=new Map(publicPlayers.map(p=>[p.slug,p]));
assert.equal(new Set(trades.map(t=>t.id)).size,trades.length,'duplicate trade ID');
assert.equal(tradeMap.size,publicTrades.length,'duplicate public trade slug');
assert.equal(playerMap.size,publicPlayers.length,'duplicate public player slug');
const groups=new Map();for(const t of publicTrades){assert(t.tradeDate&&t.teams.length>=2);const k=t.tradeDate+'|'+t.teams.slice().sort().join('|');if(!groups.has(k))groups.set(k,[]);groups.get(k).push(t.id);assert(t.grades&&t.teams.every(team=>t.grades[team]!=null),'missing team grade '+t.id);}
const knownDistinct=new Set(['PIT-1949-0026|PIT-1949-0028','SF-1965-0063|SF-1965-0064','BUF-1966-0032|BUF-1966-0033','DEN-1968-07-01-0044|DEN-1968-07-01-0046','WAS-1973-0185|WAS-1973-0186','WAS-1974-0201|WAS-1974-0202','CLE-1980-0221|CLE-1980-0222','SF-2013-0362|SF-2013-0363','RAM-1981-0313|RAM-1981-0315','NYG-2019-0285|NYG-2019-0286']);const collisions=[...groups.values()].filter(a=>a.length>1);for(const g of collisions)assert(knownDistinct.has(g.sort().join('|')),'review new same-day club collision: '+g.join(', '));
const froms=new Set(redirects.map(x=>x.from));assert.equal(froms.size,redirects.length);
for(const r of redirects){assert(/^\/(?:trades|players)\/[^/]+\/$/.test(r.from)&&/^\/(?:trades|players)\/[^/]+\/$/.test(r.to));assert(!froms.has(r.to),'redirect chain/loop '+r.to);const map=r.kind==='trade'?tradeMap:playerMap;assert(!map.has(r.from.split('/')[2]),'redirect source active '+r.from);assert(map.has(r.to.split('/')[2]),'redirect target unavailable '+r.to);}
const dropped=new Set(redirects.filter(r=>r.kind==='trade').map(r=>r.from.split('/')[2]));for(const p of publicPlayers)assert(!p.tradeSlugs?.some(s=>dropped.has(s)),'obsolete trade link '+p.slug);
for(const r of redirects.filter(r=>r.kind==='trade')){const t=trades.find(t=>t.slug===r.from.split('/')[2]);assert(t?.suppressed);assert(suppressions.some(x=>x.id===t.id&&tradeMap.get(r.to.split('/')[2])?.id===x.keep));}
for(const slug of ['james-williams','james-williams-te-1983','james-williams-lb-1990','james-williams-lb-2024']){const x=playerMap.get(slug);assert(x&&x.relationshipMatch==='explicit-only','missing/disambiguation failure '+slug);}
const jw=[...playerMap.values()].filter(p=>['james-williams','james-williams-te-1983','james-williams-lb-1990','james-williams-lb-2024'].includes(p.slug));let links=jw.flatMap(p=>p.tradeSlugs);assert.equal(links.length,new Set(links).size,'James Williams identities overlap');
const stale=publicTrades.filter(x=>x.tradeDate>='2026-08-01'&&Date.parse(x.tradeDate)<Date.now()-72*60*60*1000&&x.liveTradeMetadata&&/pending|agreed-to-terms|^reported$/.test(x.liveTradeMetadata.transactionStatus));assert(!stale.length,'stale official status: '+stale.map(t=>t.id).join(','));
const missingCanon=publicTrades.filter(t=>!t.canonicalKey).map(t=>t.id);console.log(JSON.stringify({publicTrades:publicTrades.length,publicPlayers:publicPlayers.length,redirects:redirects.length,distinctSameDayGroups:collisions.length,missingCanonicalKeyReview:missingCanon,partlyReportedCompensation:publicTrades.filter(t=>t.liveTradeMetadata?.transactionStatus==='official_club_announced_completed_terms_partly_reported').map(t=>t.id)},null,2));
