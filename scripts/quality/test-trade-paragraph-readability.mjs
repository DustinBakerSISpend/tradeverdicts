import fs from "node:fs";
import assert from "node:assert/strict";
import {readableTradeParagraphs} from "../../src/utils/tradeAnalysisCards.mjs";
import {cleanReaderCopy} from "../../src/utils/readerCopy.mjs";
const files=["nfl/trades.json","nba/trades.json","nba/trade-editorial-coverage.json","mlb/trades.json","nhl/trades.json"];
const normalize=s=>s.replace(/\s+/g," ").trim();
const bodyKeys=new Set(["summary","tradeSummary","description","primarySummary","partnerSummary","analysis","body","text","intro","verdict"]);
function* fields(x){if(!x||typeof x!=="object")return;if(Array.isArray(x)){for(const v of x)yield* fields(v);return;}for(const [k,v] of Object.entries(x)){if(typeof v==="string"&&bodyKeys.has(k))yield v;else if(v&&typeof v==="object"&&["perspectives","sections","tradeAnalysis","finalVerdict","analysis","blocks","featuredDeepDive"].includes(k))yield* fields(v);}}
for(const file of files){
 const records=JSON.parse(fs.readFileSync(new URL("../../src/data/"+file,import.meta.url),"utf8"));let checked=0,split=0,largest=0,affected=0;
 for(const record of records){let change=false;for(const value of new Set(fields(record))){
 if(value.length<300)continue;
 const cleaned=cleanReaderCopy(value),p=readableTradeParagraphs(value);
 assert.equal(normalize(p.join(" ")),normalize(cleaned),file+" "+record.slug);
 checked++;if(p.length>1){split++;change=true;}for(const s of p){largest=Math.max(largest,s.split(/\s+/).length)}
 }if(change)affected++;}
 console.log(JSON.stringify({file,records:records.length,checked,split,affected,largest}));
}
const css=fs.readFileSync(new URL("../../src/utils/tradeAnalysisCards.css",import.meta.url),"utf8");assert.match(css,/\.tv-analysis-card p \+ p,[\s\S]*?margin-block-start: 1em;/);
