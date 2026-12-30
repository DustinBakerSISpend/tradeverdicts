import assert from "node:assert/strict";
import fs from "node:fs";
import { model, trades } from "../../src/lib/nhl/model.mjs";
import { nhlRoutes } from "../../src/lib/nhl/routes.mjs";
import sourceRows from "../../src/data/nhl/source-rows.json" with {type:"json"};
import redirects from "../../src/data/nhl/redirects.json" with {type:"json"};
import draftAnchors from "../../src/data/nhl/draft-identity-anchors.json" with {type:"json"};
const byId=new Map(model.active.map(t=>[t.id,t])), bySource=new Map(sourceRows.map(r=>[r.id,r]));
let words=0, sourceCount=0, gradeCount=0;
const forbidden=/\b(?:available record does not establish|documented NHL production|historical player records|provisional grade|source transaction label|backend jargon|sourceRowIds?|playerId|canonicalAdmission|NaN|undefined)\b|\[object Object\]/i;
for(const t of model.active){
 const copy=[t.headline,t.summary,t.verdict,...t.sections.map(s=>s.body),...Object.values(t.gradeNotes||{})].join(" ");
 assert.ok(!forbidden.test(copy),t.id+" internal language");
 assert.ok(!/\uFFFD/.test(copy),t.id+" encoding");
 assert.ok(t.sections.every(s=>s.body.trim()),t.id+" missing team analysis");
 assert.equal(t.sections.length,t.teams.length,t.id+" missing team headings");
 for(const g of Object.values(t.grades)){assert.notEqual(g,"Pending");gradeCount++}
 for(const id of t.sourceRowIds){assert.equal(bySource.get(id)?.tradeId,t.id,t.id+" source row mismatch "+id);sourceCount++}
 assert.equal(t.sourceRowIds.length,new Set(t.sourceRowIds).size,t.id+" duplicate source-row ID");
 for(const a of t.assets)if(a.type==="draft-pick"){
  if(a.overall&&a.round===1)assert.ok(a.overall<=32,t.id+" impossible first-round pick");
  const anchor=draftAnchors[a.draftYear+":"+a.overall];
  if(anchor&&a.resolvedPlayerId&&a.selectionName){
   assert.equal(a.round,anchor.round,t.id+" verified draft round drift");
   assert.ok(anchor.playerIds.includes(a.resolvedPlayerId),t.id+" verified draft identity drift");
   assert.ok(anchor.names.includes(a.selectionName),t.id+" verified draft selection name drift");
  }
 }
 words+=copy.split(/\s+/).length;
}
for(const r of sourceRows)if(["new","existing","linked"].includes(r.disposition))assert.ok(byId.get(r.tradeId)?.sourceRowIds.includes(r.id),r.id+" unresolved canonical source link");
const routes=new Set(nhlRoutes().map(r=>"/nhl/"+(r.params.path?r.params.path+"/":"")));
for(const [old,newPath] of Object.entries(redirects)){assert.ok(!routes.has(old),"Duplicate path remains "+old);assert.ok(routes.has(newPath),"Missing redirect target "+newPath)}
assert.ok(Object.values(draftAnchors).every(a=>a.playerIds.length===1),"A verified draft slot is associated with multiple player identities");
assert.ok(Object.values(draftAnchors).every(a=>a.names.every(n=>!/[\uFFFD]|\u00c3[\u0080-\u00bf]/u.test(n))),"A verified draft name contains malformed encoding");
assert.ok(draftAnchors["1996:19"].names.includes("Matthieu Desc\u00f4teaux"),"1996 selection spelling regressed");
console.log(JSON.stringify({draftIdentityChecks:Object.keys(draftAnchors).length,status:"PASSED",trades:model.active.length,playerHistories:model.playerRows.length,words,sourceCount,gradeCount,redirects:Object.keys(redirects).length}));
