import fs from 'node:fs';
import {cleanReaderCopy} from '../../src/utils/readerCopy.mjs';
import {readableTradeParagraphs} from '../../src/utils/tradeAnalysisCards.mjs';
import assert from 'node:assert/strict';
const exact='When details are missing, a grade reflects what is known about the deal rather than assuming those missing pieces had no value.';
assert.equal(cleanReaderCopy(exact),'');
assert.equal(cleanReaderCopy('Detroit acquired a pitcher. '+exact),'Detroit acquired a pitcher.');
assert.equal(cleanReaderCopy("Boston (D): The grade weighs the player's role and results for this club against the norms of his era. It does not estimate WAR or the value of cash."),'');
assert.match(cleanReaderCopy("The grade weighs the decision to sell and the player\u2019s subsequent performance, not an assumed financial profit. The exact price is unknown."),/^The exact price is unknown\.$/);
assert.equal(cleanReaderCopy('The club received cash. The price was not disclosed.'),'The club received cash. The price was not disclosed.');
assert.match(cleanReaderCopy("Before the deal, Lyle Bigbee (age 28 in the trade year) (1920 MLB: 45 innings with a 8.00 ERA) helps establish the asset\u2019s value at the time."),/45 innings with an 8\.00 ERA/);
assert.equal(cleanReaderCopy("He hit .256 and batted.217 with a.903 OPS."), "He hit .256 and batted .217 with a .903 OPS.");
assert.equal(cleanReaderCopy("No.25 went to Chicago."), "No. 25 went to Chicago.");
assert.equal(cleanReaderCopy("player\u00e2\u20ac\u2122s Desc\u00c3\u00b4teaux"), "player\u2019s Desc\u00f4teaux");
assert.equal(cleanReaderCopy("First paragraph.\\n\\nSecond paragraph."), "First paragraph.\n\nSecond paragraph.");
const files=['mlb/trades.json','nba/trades.json','nba/trade-editorial-coverage.json','nfl/trades.json','nhl/trades.json'];
let total=0;
function* fields(x){
 if(!x||typeof x!=='object')return;
 if(Array.isArray(x)){for(const v of x)yield* fields(v);return}
 for(const [k,v] of Object.entries(x)){
   if(typeof v==='string'&&['summary','tradeSummary','description','primarySummary','partnerSummary','analysis','body','text','intro'].includes(k))yield v;
   else if(['perspectives','sections','tradeAnalysis','finalVerdict','analysis','blocks'].includes(k))yield* fields(v);
 }
}
for(const file of files){
 const records=JSON.parse(fs.readFileSync(new URL('../../src/data/'+file,import.meta.url),'utf8'));
 let changed=0,removed=0;
 for(const record of records){
  const seen=new Set(fields(record)); let hit=false;
  for(const value of seen){
   const clean=cleanReaderCopy(value);
   if(clean!==value){hit=true; if(!clean)removed++}
   assert.ok(!clean.includes(exact));
   assert.ok(!/The grade weighs the decision to sell|The existing applicability determination is retained|It does not estimate WAR or the value of cash/i.test(clean));
   // The filter must be idempotent, so data can be cleaned safely at successive surfaces.
   if(cleanReaderCopy(clean)!==clean) throw new Error('Non-idempotent: '+file+' '+record.slug+' '+clean.slice(0,150));
  }
  if(hit)changed++;
 }
 total+=changed;console.log(file,records.length,'records with cleaner copy',changed,'boilerplate-only fields suppressed',removed);
 if(file.startsWith('mlb')) {
  for(const slug of ['detroit-tigers-purchase-blair-calvo-from-colorado-rockies-2023-col-291','pittsburgh-pirates-purchase-lyle-bigbee-from-newark-international-league-1921-pit-1251']){
   const r=records.find(x=>x.slug===slug);
   console.log(slug,JSON.stringify(r.sections.map(s=>({heading:s.heading,body:readableTradeParagraphs(s.body)}))));
  }
 }
}
console.log('Total records with cleaner copy:',total);
