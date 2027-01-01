import fs from "node:fs";
import assert from "node:assert/strict";
const read=p=>JSON.parse(fs.readFileSync(p,"utf8"));
const load=s=>fs.readdirSync("src/data/draft/"+s).filter(n=>n.endsWith(".json")).flatMap(n=>read("src/data/draft/"+s+"/"+n).picks);
const nfl=load("nfl"),nhl=load("nhl");
const irvin=nfl.find(p=>p.selectionId==="nfl:1988:11-michael-irvin");
assert.equal(irvin.grade,"A+");
assert.match(irvin.analysis.join(" "),/11,904 yards and 65 touchdowns/);
assert.doesNotMatch(irvin.analysis.join(" "),/10 catches for 167 yards/);
for(const p of nfl){
 const a=p.analysis.join(" ");
 // Legacy generated fragments used a peak picked from an incomplete stats era.
 // Future curated standout seasons should be phrased with context, not this boilerplate.
 assert.doesNotMatch(a,/\bIn (?:19|20)\d{2}, he recorded [^.!?]+\./,p.selectionId);
 assert.doesNotMatch(a,/\bIn (?:19|20)\d{2}, [^;\n]{1,90}? played [\d,]+ (?:offensive|defensive) snaps\./,p.selectionId);
}
for(const p of nhl){
 const pos=String(p.position||"").toUpperCase(),threshold=(["D","DEF","LD","RD"].includes(pos)||pos.includes("DEFENSE"))?40:65;
 for(const m of p.analysis.join(" ").matchAll(/He recorded ([\d,]+) points in \d{4}-\d{2}, his highest single-season total for the club\./g))assert.ok(Number(m[1].replaceAll(",",""))>=threshold,p.selectionId);
}
console.log("Relevance prose: "+nfl.length+" NFL and "+nhl.length+" NHL draft picks PASS.");
