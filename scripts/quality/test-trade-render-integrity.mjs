import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildNbaAngleCollections} from '../../src/lib/nba/build-homepage-model.mjs';
import {buildMlbHomepageModel} from '../../src/lib/mlb/build-homepage-model.mjs';
import {nbaTradeHeadline} from '../../src/lib/nba/trade-headlines.mjs';
import {isActiveNbaTrade} from '../../src/lib/nba/archive-suppression.mjs';
import {cleanReaderAsset,readerSourceLabel} from '../../src/utils/readerCopy.mjs';
const read=p=>JSON.parse(fs.readFileSync('src/data/'+p+'.json','utf8'));
const nfl=read('nfl/trades');
const ramsey=nfl.find(t=>t.id==='JAX-2019-0074');
assert.ok(ramsey);
assert.ok(Object.values(ramsey.assetsReceived).flat().some(a=>a.asset.includes('Jalen Ramsey')));
assert.ok(fs.readFileSync('src/pages/trades/blockbusters.astro','utf8').includes(ramsey.slug));
const article=read('editorial/biggest-nfl-trades-since-2015');
const byId=new Map(nfl.map(t=>[t.id,t]));
assert.equal(article.entries.length,50);
assert.equal(article.author,'TradeVerdicts Editorial');
const adams=nfl.find(t=>t.slug==='jamal-adams-new-york-jets-2020');
assert.ok(adams);
assert.ok(!/GSC priority page/i.test([adams.summary,...(adams.perspectives||[]).flatMap(p=>[p.primarySummary,p.partnerSummary])].join(' ')));
assert.ok(fs.readFileSync('src/layouts/EditorialArticle.astro','utf8').includes('/about/#editorial-standards'));
for(const entry of article.entries) assert.equal(entry.tradeHref,'/trades/'+byId.get(entry.id)?.slug+'/');
assert.ok(!JSON.stringify(article).includes('vikesnow.com'));
const nba=read('nba/trades'), teams=read('nba/teams');
const collection=buildNbaAngleCollections({trades:nba,teams});
for(const [slug,name] of [
 ['los-angeles-lakers-trade-1968-07-09-0050','Wilt Chamberlain'],
 ['los-angeles-lakers-trade-1975-06-16-0078','Kareem Abdul-Jabbar'],
 ['dallas-mavericks-trade-2025-02-02-0149','Luka Doncic'],
 ['minnesota-timberwolves-trade-2022-07-06-0109','Rudy Gobert'],
 ['20230206-9637cb24d30e','Kyrie Irving']
]){
 const card=collection.blockbusters.find(t=>t.slug===slug);
 assert.ok(card&&card.title.includes(name),slug);
}
for(const card of [...collection.blockbusters,...collection.disasters,...collection.lopsidedWins]){
 assert.ok(isActiveNbaTrade(card.trade));
 assert.ok(!/^(?:Partner Win|Slight Partner Edge)$/i.test(card.verdict),card.slug);
 assert.ok(!card.title.includes(card.slug),card.slug);
}
assert.ok(collection.disasters.every(t=>t.tradeDate<new Date(Date.now()-365*86400000).toISOString().slice(0,10)&&t.gradeSpread>=5));
assert.match(nbaTradeHeadline(nba.find(t=>t.slug==='atlanta-hawks-1968-10-12-82b2218490e6')),/SuperSonics/);
assert.equal(isActiveNbaTrade({archiveWithdrawn:true}),false);
assert.equal(isActiveNbaTrade({archiveSuppressed:true,supersededBy:'exact-duplicate'}),false);
const mlb=buildMlbHomepageModel({trades:read('mlb/trades'),players:read('mlb/players'),teams:read('mlb/teams')});
for(const card of mlb.blockbusters){
  if(card.gradeEntries.length) assert.ok(card.gradeEntries.every(g=>/^[A-F][+-]?$/.test(g.grade)));
}
assert.ok(mlb.blockbusters.some(t=>/Mookie Betts/.test(t.title)&&t.gradeEntries.length===2));
assert.ok(mlb.lopsidedWins.every(t=>t.complete===true));
assert.equal(cleanReaderAsset('2025 selection (?-?)'),'2025 selection (selection not specified)');
assert.equal(readerSourceLabel('', 'https://statsapi.mlb.com/api/v1/transactions?teamId=147'),'MLB transaction records');
console.log('Trade rendering, 50 ranking links, NBA landmark/disaster eligibility, MLB grade cards and source labels passed.');

import {getTradeEligibility} from '../../src/utils/eligibility.js';
const factualArchiveFixture={
  slug:'example-confirmed-historical-trade',
  teams:['new-york-giants','chicago-bears'],
  assetsReceived:{'new-york-giants':[{asset:'Named player one'}],'chicago-bears':[{asset:'Named player two'}]},
  grades:{'new-york-giants':'N/A','chicago-bears':'B'},
  summary:'Example verified exchange',
  verdict:'N/A',
  analysis:Array.from({length:160},(_,i)=>'fact'+i).join(' '),
  perspectives:[{},{}],
  publishStatus:'ready'
};
const historicalPolicy=getTradeEligibility(factualArchiveFixture);
assert.equal(historicalPolicy.publicRoute,true);
assert.equal(historicalPolicy.indexEligible,true);
assert.equal(historicalPolicy.adEligible,false);
assert.equal(historicalPolicy.classification,'factual-archive');
assert.ok(historicalPolicy.archiveReasons.includes('grade-not-assessable'));
assert.equal(getTradeEligibility({...factualArchiveFixture,suppressed:true}).publicRoute,false);
console.log('Confirmed but ungraded historical records retain public archive eligibility, not ad-approved editorial status.');
