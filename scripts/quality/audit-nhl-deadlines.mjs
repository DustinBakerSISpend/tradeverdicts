import assert from "node:assert/strict";
import {nhlDeadlineHistory} from "../../src/lib/nhl/deadline-history.mjs";
import {nhlRoutes} from "../../src/lib/nhl/routes.mjs";
const years=nhlDeadlineHistory();
assert.equal(years.length,46);assert.equal(new Set(years.map(x=>x.year)).size,46);
assert.ok(!years.some(x=>x.year===2005));assert.equal(years[0].date,"2026-03-06");assert.equal(years.at(-1).date,"1980-03-11");
const routes=new Set(nhlRoutes().map(x=>x.params.path));
for(const s of years){assert.ok(s.records.length>0);assert.ok(routes.has("trade-deadline/"+s.year));assert.ok(s.source.startsWith("https://media.nhl.com/"));for(const t of s.records){assert.equal(t.date,s.date);assert.equal(t.datePrecision,"day");assert.equal(t.status,"verified");assert.ok(!t.rescinded);}}
console.log(JSON.stringify({status:"PASSED",seasons:years.length,archiveTrades:years.reduce((n,s)=>n+s.records.length,0),officialTrades:years.reduce((n,s)=>n+s.officialCount,0)}));
