// Dry run by default. The packet contains parsed source rows and canonical candidates,
// not invented transactions. Use --apply only after the reconciliation report is reviewed.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {fileURLToPath} from "node:url";
import {tradeFingerprint,validateInventory} from "../../src/lib/nhl/model.mjs";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"../..");
const dir=path.join(root,"src/data/nhl");
const files=["teams","players","trades","source-rows"];
const read=k=>JSON.parse(fs.readFileSync(path.join(dir,k+".json"),"utf8"));
const input=process.argv.slice(2).find(x=>x!=="--apply");
if(!input)throw Error("Usage: node scripts/nhl/intake-reviewed-batch.mjs packet.json [--apply]");
const packet=JSON.parse(fs.readFileSync(path.resolve(input),"utf8"));
const original=Object.fromEntries(files.map(k=>[k,read(k)]));
const ledger=read("launch-eligibility");
const candidate=structuredClone(original);
const remap=new Map(),report={newTrades:0,existingTrades:0,newPlayers:0,newHistoricalClubs:0,newRows:0,repeatedRows:0,holds:0,excluded:0};
const byTrade=new Map(candidate.trades.map(t=>[t.id,t]));
const signatures=new Map(candidate.trades.filter(t=>t.status!=="withdrawn").map(t=>[tradeFingerprint(t),t.id]));
const byPlayer=new Map(candidate.players.map(p=>[p.id,p]));
const byTeam=new Map(candidate.teams.map(t=>[t.slug,t]));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
for(const t of packet.teams||[]){
 if(t.current!==false||!["historical-nhl","other-club"].includes(t.category))throw Error("New club must be documented historical/non-current: "+t.slug);
 if(!t.sourceUrl||!/^https?:\/\//.test(t.sourceUrl)||!Array.isArray(t.eras)||!Array.isArray(t.aliases))throw Error("New club requires evidence and identity fields: "+t.slug);
 if(byTeam.has(t.slug)){if(!same(byTeam.get(t.slug),t))throw Error("Existing team identity differs: "+t.slug);continue}
 candidate.teams.push(t);byTeam.set(t.slug,t);report.newHistoricalClubs++;
}
for(const p of packet.players||[]){
 if(byPlayer.has(p.id)){if(!same(byPlayer.get(p.id),p))throw Error("Existing player identity differs: "+p.id);continue}
 candidate.players.push(p);byPlayer.set(p.id,p);report.newPlayers++;
}
for(const t of packet.trades||[]){
 if(!t.id||!Array.isArray(t.teams)||!Array.isArray(t.assets))throw Error("Candidate lacks ID or asset structure");
 if(t.status==="withdrawn")throw Error("Do not import withdrawn records as new transactions");
 const fp=tradeFingerprint(t), existing=byTrade.get(t.id);
 if(existing&&tradeFingerprint(existing)!==fp)throw Error("Conflicting stable trade ID: "+t.id);
 const match=existing?.id||signatures.get(fp);
 if(match){remap.set(t.id,match);report.existingTrades++;continue}
 if(t.status==="verified")throw Error("Intake records must be raw or review. Author and validate pages separately.");
 byTrade.set(t.id,t);signatures.set(fp,t.id);candidate.trades.push(t);remap.set(t.id,t.id);report.newTrades++;
}
const seenRows=new Map(candidate["source-rows"].map(r=>[r.id,r]));
for(const raw of packet.sourceRows||[]){
 if(!raw.id||!raw.raw||!raw.sourceUrl)throw Error("Every source row needs stable id, exact raw material and source URL");
 const row=structuredClone(raw);
 if(row.tradeId&&remap.has(row.tradeId)){
  const target=remap.get(row.tradeId);
  const previouslyKnown=original.trades.some(t=>t.id===target);
  if(previouslyKnown&&row.disposition==="new")row.disposition="existing";
  else if(target!==row.tradeId&&row.disposition==="new")row.disposition="linked";
  row.tradeId=target;
 }
 if(seenRows.has(row.id)){
  const old=seenRows.get(row.id);
  if(old.raw!==row.raw||old.sourceUrl!==row.sourceUrl)throw Error("Source row conflict: "+row.id);
  report.repeatedRows++;continue;
 }
 candidate["source-rows"].push(row);seenRows.set(row.id,row);report.newRows++;
 if(row.disposition==="hold")report.holds++;if(row.disposition==="excluded")report.excluded++;
}
const linkedIds=new Set(candidate["source-rows"].filter(r=>r.tradeId).map(r=>r.tradeId));
for(const t of candidate.trades)if(!linkedIds.has(t.id))throw Error("Trade lacks a preserved source row: "+t.id);
const errors=validateInventory({teams:candidate.teams,players:candidate.players,trades:candidate.trades,sourceRows:candidate["source-rows"],ledger});
if(errors.length)throw Error(errors.join("\n"));
const hash=x=>crypto.createHash("sha256").update(x).digest("hex");
const before=Object.fromEntries(files.map(k=>[k,fs.readFileSync(path.join(dir,k+".json"))]));
const apply=process.argv.includes("--apply");
console.log(JSON.stringify({mode:apply?"APPLY":"DRY RUN",report,sourceRowsInPacket:packet.sourceRows?.length||0,totalTrades:candidate.trades.length,activeVerified:candidate.trades.filter(t=>t.status==="verified").length,beforeHashes:Object.fromEntries(files.map(k=>[k,hash(before[k])]))},null,2));
if(!apply)process.exit(0);
const backup=path.join(path.dirname(root),"NHL-intake-backup-"+new Date().toISOString().replace(/[:.]/g,"-"));
fs.mkdirSync(backup,{recursive:false});
for(const k of files)fs.writeFileSync(path.join(backup,k+".json"),before[k]);
try{
 for(const k of files){
  if(same(original[k],candidate[k]))continue;
  const dest=path.join(dir,k+".json"),temp=dest+".tmp";
  if(hash(fs.readFileSync(dest))!==hash(before[k]))throw Error("Source changed during intake: "+k);
  fs.writeFileSync(temp,JSON.stringify(candidate[k],null,2)+"\n","utf8");
  if(!same(JSON.parse(fs.readFileSync(temp,"utf8")),candidate[k]))throw Error("Reread mismatch: "+k);
  fs.renameSync(temp,dest);
 }
 for(const k of files)if(!same(read(k),candidate[k]))throw Error("Final source mismatch: "+k);
 console.log("Reconciled and validated; full backup at "+backup);
}catch(error){for(const k of files)fs.writeFileSync(path.join(dir,k+".json"),before[k]);throw error}
