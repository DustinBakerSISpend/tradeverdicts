import assert from 'node:assert/strict';
import fs from 'node:fs';
import { performance } from 'node:perf_hooks';
import { buildNflTitleIndex, getBasePageTitle } from '../../src/lib/nfl/trade-title-index.mjs';
import { getPublicTrades } from '../../src/utils/publicRecords.js';
const read=p=>JSON.parse(fs.readFileSync('src/data/nfl/'+p+'.json','utf8'));
const trades=getPublicTrades(read('trades')),overrides=read('trade-overrides');
const overrideMap=new Map(overrides.map(item=>[item.slug,item]));
const start=performance.now();
const {pageTitles,baseTitles}=buildNflTitleIndex(trades,overrides);
const indexMs=performance.now()-start;
const groups=new Map();
for(const item of trades){const base=getBasePageTitle(item,overrideMap);const bucket=groups.get(base)||[];bucket.push(item.slug);groups.set(base,bucket)}
for(const bucket of groups.values())bucket.sort((a,b)=>a.localeCompare(b));
for(const trade of trades){
  const base=getBasePageTitle(trade,overrideMap);
  const group=groups.get(base)||[trade.slug];
  const position=Math.max(1,group.indexOf(trade.slug)+1);
  const expected=group.length>1 ? /\s*\|\s*TradeVerdicts$/.test(base)?base.replace(/\s*\|\s*TradeVerdicts$/,' #'+position+' | TradeVerdicts'):base+' #'+position :base;
  assert.equal(baseTitles.get(trade.slug),base,trade.slug);
  assert.equal(pageTitles.get(trade.slug),expected,trade.slug);
}
assert.equal(pageTitles.size,trades.length);
assert.equal(new Set(pageTitles.values()).size,trades.length,'Unique SEO titles');
const lookupStart=performance.now();for(const trade of trades)assert.ok(pageTitles.get(trade.slug));const lookupMs=performance.now()-lookupStart;
console.log({records:trades.length,indexMs:Math.round(indexMs),allLookupsMs:Math.round(lookupMs*100)/100,collisionGroups:[...groups.values()].filter(g=>g.length>1).length,estimatedPreviousGroupingMs:Math.round(indexMs*trades.length)});
