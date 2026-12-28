import fs from "node:fs";
import {getPublicTrades,getSearchablePlayerRecords} from "../../src/utils/publicRecords.js";
import {isActiveNbaTrade} from "../../src/lib/nba/archive-suppression.mjs";
const json=rel=>JSON.parse(fs.readFileSync(new URL("../../"+rel,import.meta.url),"utf8").replace(/^\uFEFF/,""));
const nflTrades=getPublicTrades(json("src/data/nfl/trades.json"));
const nflPlayers=getSearchablePlayerRecords(json("src/data/nfl/players.json"),nflTrades);
const nbaTrades=json("src/data/nba/trades.json").filter(isActiveNbaTrade);
const mlbTrades=json("src/data/mlb/trades.json").filter(x=>x.canonicalAdmission===true&&!x.duplicateOf);
const active=new Set([...nflTrades.map(x=>"/trades/"+x.slug+"/"),...nflPlayers.map(x=>"/players/"+x.slug+"/"),...nbaTrades.map(x=>"/nba/trades/"+x.slug+"/"),...mlbTrades.map(x=>"/mlb/trades/"+x.slug+"/")]);
const manifest=["nfl","nba","mlb"].flatMap(s=>json("src/data/"+s+"/audit-confirmed-redirects.json"));
const redirects=new Map();
for(const line of fs.readFileSync(new URL("../../public/_redirects",import.meta.url),"utf8").split(/\r?\n/)){const m=line.match(/^(\S+)\s+(\S+)\s+(301!?)\s*(?:#.*)?$/);if(!m)continue;const entries=redirects.get(m[1])||[];entries.push(m[2]);redirects.set(m[1],entries)}
const issues=[],sources=new Set(manifest.map(x=>x.from));
if(sources.size!==manifest.length)issues.push("Duplicate manifest source paths.");
for(const x of manifest){
 if(active.has(x.from))issues.push("Redirect source remains public: "+x.from);
 if(!active.has(x.to))issues.push("Redirect target is not public: "+x.to);
 if(sources.has(x.to))issues.push("Redirect chain: "+x.from);
 const rules=redirects.get(x.from)||[];
 if(rules.length!==1||rules[0]!==x.to)issues.push("Missing/conflicting redirect: "+x.from);
}
for(const [from,targets] of redirects)for(const to of targets)if(sources.has(to))issues.push("Uncollapsed inbound redirect: "+from);
if(issues.length){console.error(issues.join("\n"));process.exitCode=1}else console.log("Verified "+manifest.length+" exact canonical redirects across NFL, NBA and MLB, unique active destinations and no inbound chains.");
