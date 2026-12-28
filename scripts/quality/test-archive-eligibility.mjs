import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {getPublicTrades} from "../../src/utils/publicRecords.js";
import {isNbaPublicFacing,NBA_LAUNCH_CONTROLS} from "../../src/lib/nba/launch-controls.mjs";
import {pairs,nbaPairPath} from "../../src/lib/nba/nba-matchup-data.mjs";
const root=fileURLToPath(new URL("../..",import.meta.url)), dist=path.join(root,"dist"),site="https://tradeverdicts.com";
const read=(f)=>JSON.parse(fs.readFileSync(path.join(root,f),"utf8").replace(/^\uFEFF/,""));
const ledger=read("src/data/nba/launch-eligibility.json"),nfl=read("src/data/nfl/trades.json");
const years=[...new Set(getPublicTrades(nfl).map(t=>String(t.tradeDate||"").slice(0,4)).filter(y=>/^\d{4}$/.test(y)))];
const urls=new Set(fs.readdirSync(dist).filter(n=>/^sitemap(?:-\d+|-(?!index)[\w-]+)?\.xml$/i.test(n)).flatMap(n=>[...fs.readFileSync(path.join(dist,n),"utf8").matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1])));
for(const y of years){const route="/browse-by-year/"+y+"/";assert(urls.has(site+route),"Missing NFL year sitemap path "+route);assert(fs.existsSync(path.join(dist,"browse-by-year",y,"index.html")));}
if(isNbaPublicFacing()&&NBA_LAUNCH_CONTROLS.nbaIndexEnabled){
 const keys=new Set(Object.entries(ledger.staticRoutes).filter(([p,v])=>/^\/nba\/team-to-team-trade-history\/[^/]+\/$/.test(p)&&v.indexEligible===true).map(([p])=>p));
 const known=new Set(pairs.map(nbaPairPath)),eligible=new Set(pairs.filter(p=>p.trades.length>=5&&p.trades.every(t=>t.view?.teams?.length>=2&&t.view.teams.every(team=>team.assets.length>0&&team.assets.every(a=>String(a.label||"").trim()))&&String(t.summary||"").trim().length>40)&&p.trades.filter(t=>ledger.tradeRoutes[t.slug]?.indexEligible===true&&ledger.tradeRoutes[t.slug]?.publicationReady===true).length>=2).map(nbaPairPath));
 for(const key of keys)assert(known.has(key)&&eligible.has(key),"Unsafe or missing indexed matchup "+key);
 const titleSet=new Set();
 for(const pair of pairs){
  const route=nbaPairPath(pair),html=fs.readFileSync(path.join(dist,...route.split("/").filter(Boolean),"index.html"),"utf8");
  const robots=[...html.matchAll(/<meta\b[^>]*>/gi)].map(m=>m[0]).find(x=>/\bname=["']robots["']/i.test(x));
  assert(robots,"Missing robots "+route);assert.equal(!/noindex/i.test(robots),keys.has(route),"Robots mismatch "+route);
  assert.equal(urls.has(site+route),keys.has(route),"Sitemap mismatch "+route);
  const canonical=[...html.matchAll(/<link\b[^>]*>/gi)].map(m=>m[0]).find(x=>/\brel=["']canonical["']/i.test(x));
  assert(canonical?.includes('href="'+site+route+'"'),"Canonical mismatch "+route);
  const title=html.match(/<title>(.*?)<\/title>/i)?.[1];assert(title&&!titleSet.has(title),"Missing or duplicate title "+route);titleSet.add(title);
 }
 console.log("Verified "+pairs.length+" matchup pages; "+keys.size+" indexable, "+(eligible.size-keys.size)+" newly qualified for review.");
}
console.log("Verified "+years.length+" NFL year archive sitemap URLs.");
