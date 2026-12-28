import assert from "node:assert/strict";
import fs from "node:fs";
import {teams,players,trades,model,validateInventory,resolveTeam,tradeFingerprint,buildNhlModel} from "../../src/lib/nhl/model.mjs";
import {nhlBreadcrumbs} from "../../src/lib/nhl/seo.mjs";
import {nhlRoutes,getNhlRoutes} from "../../src/lib/nhl/routes.mjs";
import {isNhlVisible,getNhlRoutePolicy} from "../../src/lib/nhl/launch-controls.mjs";
import sourceRows from "../../src/data/nhl/source-rows.json" with {type:"json"};
import ledger from "../../src/data/nhl/launch-eligibility.json" with {type:"json"};
const errors=validateInventory({teams,players,trades,sourceRows,ledger});
assert.deepEqual(errors,[]);
assert.equal(teams.filter(t=>t.current).length,32);
for(const team of teams.filter(t=>t.current)){const file=new URL("../../public"+team.logo,import.meta.url);assert.ok(fs.existsSync(file),team.name+" logo missing");assert.match(fs.readFileSync(file,"utf8"),/<svg\b/);}
assert.equal(resolveTeam("Winnipeg Jets","1990-01-01").slug,"arizona-coyotes");
assert.equal(resolveTeam("Winnipeg Jets","2025-01-01").slug,"winnipeg-jets");
assert.equal(resolveTeam("Ottawa Senators","1920-01-01").slug,"original-ottawa-senators");
assert.equal(resolveTeam("Ottawa Senators","2025-01-01").slug,"ottawa-senators");
assert.equal(resolveTeam("Utah Hockey Club","2024-10-10").slug,"utah-mammoth");
assert.equal(resolveTeam("Minnesota North Stars","1985-10-10").slug,"dallas-stars");
assert.equal(resolveTeam("Winnipeg Jets"),null);
const routes=nhlRoutes();const paths=new Set(routes.map(r=>"/nhl/"+(r.params.path?r.params.path+"/":"")));
assert.equal(paths.size,routes.length);
const titles=new Set(),descriptions=new Set();
for(const r of routes){const p=r.props,route="/nhl/"+(r.params.path?r.params.path+"/":"");assert.ok(p.seoTitle&&!titles.has(p.seoTitle),"Duplicate or missing NHL title "+route);assert.ok(p.seoDescription&&p.seoDescription.length<=160&&!descriptions.has(p.seoDescription),"Duplicate, overlong or missing NHL description "+route);titles.add(p.seoTitle);descriptions.add(p.seoDescription);for(const crumb of nhlBreadcrumbs(p,route))assert.ok(paths.has(crumb.path),"Missing NHL breadcrumb "+crumb.path);}
assert.equal(titles.size,routes.length);assert.equal(descriptions.size,routes.length);
for(const r of ledger.indexPaths)assert.ok(paths.has(r),"Missing approved route "+r);
for(const id of ledger.reviewedTradeIds)assert.ok(trades.some(t=>t.id===id&&t.status==="verified"),"Review ledger orphan");
for(const t of model.active){assert.ok(paths.has("/nhl/trades/"+t.slug+"/"));for(const k of t.teams)assert.ok(model.byTeam.get(k).some(x=>x.id===t.id));for(const a of t.assets)if(a.playerId)assert.ok(model.byPlayer.get(a.playerId).some(x=>x.id===t.id));}
if(!isNhlVisible()){assert.equal(getNhlRoutes().length,0);assert.equal(getNhlRoutePolicy("/nhl/").indexEligible,false)}
// Synthetic records only, kept out of actual data. Three-team matchup and direct pick lineage.
const fpeople=[{id:"test-a",name:"Fixture Skater",slug:"fixture-skater"},{id:"test-b",name:"Fixture Pick",slug:"fixture-pick"}];
const keys=["minnesota-wild","boston-bruins","anaheim-ducks"];
const ftrade={id:"fixture",slug:"fixture",date:"2005-12-28",datePrecision:"day",status:"verified",teams:keys,assets:[{fromTeam:keys[0],toTeam:keys[1],type:"player",playerId:"test-a"},{fromTeam:keys[1],toTeam:keys[2],type:"draft-pick",draftYear:2006,round:1,resolvedPlayerId:"test-b",label:"2006 first-round pick"},{fromTeam:keys[2],toTeam:keys[0],type:"cash",label:"Cash"}],headline:"Synthetic test",summary:"Synthetic fixture.",sections:[{heading:"Return",body:"Synthetic content does not publish."}],verdict:"Fixture verdict",sources:["https://example.com/fixture"],grades:{[keys[0]]:"N/A",[keys[1]]:"A",[keys[2]]:"B"},gradeNotes:{[keys[0]]:"Cash only."}};
const fixture={teams,players:fpeople,trades:[ftrade],sourceRows:[],ledger:{reviewedTradeIds:[],indexPaths:[]}};
assert.deepEqual(validateInventory(fixture),[]);
const variant={...ftrade,id:"other",slug:"other",teams:[...keys].reverse(),assets:[...ftrade.assets].reverse()};
assert.equal(tradeFingerprint(ftrade),tradeFingerprint(variant));
assert.ok(validateInventory({...fixture,trades:[ftrade,variant]}).some(e=>e.includes("duplicate transaction fingerprint")));
assert.ok(validateInventory({...fixture,trades:[{...ftrade,grades:{...ftrade.grades,[keys[0]]:"N/A"},gradeNotes:{}}]}).some(e=>e.includes("missing evidence-backed grade")));
assert.ok(validateInventory({...fixture,trades:[{...ftrade,assets:[...ftrade.assets,{type:"player",fromTeam:keys[0],toTeam:keys[0]}]}]}).some(e=>e.includes("asset direction")));
const fmodel=buildNhlModel({clubs:teams,people:fpeople,records:[ftrade]});
assert.equal(fmodel.byPair.size,3);assert.equal(fmodel.byPlayer.get("test-b").length,1);assert.equal(fmodel.mostTraded.length,1);assert.equal(fmodel.byTeam.get(keys[0]).length,1);
assert.equal(buildNhlModel({clubs:teams,people:fpeople,records:[{...ftrade,status:"raw"}]}).active.length,0);
const fpaths=new Set(nhlRoutes(fmodel).map(r=>"/nhl/"+(r.params.path?r.params.path+"/":"")));
for(const key of fmodel.byPair.keys())assert.ok(fpaths.has("/nhl/team-to-team-trade-history/"+key+"/"));
assert.ok(fpaths.has("/nhl/trades/fixture/"));assert.ok(fpaths.has("/nhl/players/fixture-pick/"));assert.ok(fpaths.has("/nhl/browse-by-year/2005/"));
console.log(JSON.stringify({status:"PASSED",currentClubs:32,historicalFranchises:teams.length-32,rawTrades:trades.length,verifiedTrades:model.active.length,players:model.playerRows.length,sourceRows:sourceRows.length,templateRoutes:routes.length,liveRoutes:getNhlRoutes().length,fixtureChecks:"passed"},null,2));
