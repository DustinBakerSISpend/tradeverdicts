import fs from "node:fs";
import path from "node:path";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const root=process.cwd(),dist=path.resolve(process.argv[2]||"dist");
const read=route=>fs.readFileSync(path.join(dist,route.replace(/^\//,""),"index.html"),"utf8");
const attr=(tag,k)=>tag.match(new RegExp("\\b"+k+'=["\']([^"\']*)["\']'))?.[1];
const find=(h,tag,cls)=>[...h.matchAll(new RegExp("<"+tag+"\\b[^>]*>","g"))].map(m=>m[0]).filter(t=>(attr(t,"class")||"").split(/\s+/).includes(cls));
const leagues=[["nfl","/",32],["nba","/nba/",30],["mlb","/mlb/",30],["nhl","/nhl/",32]];
const results=[];
for(const [league,pre,teamCount] of leagues){
 const h=read(pre),name=league.toUpperCase();
 assert(h.includes('class="tv-almanac"'),name+" missing almanac");
 assert(h.includes("THE "+name+" TRADE DATABASE"),name+" H1 missing");
 assert(h.includes("Latest verdicts")||h.includes("Latest Verdicts"),name+" ledger heading missing");
 assert(h.includes('tv-ledger-compact'),name+" ledger missing");
 assert(!h.includes('class="tv-ledger-summary"'),name+" recap text reappeared");
 assert.equal(find(h,"section","tv-angle-preview").length,3,name+" collection previews");
 assert.equal(find(h,"div","tv-exchange").filter(x=>!x.includes("tv-exchange-wrap")).length,4,name+" homepage exchanges");
 const primaryStart=h.indexOf('home-primary-grid'),primaryEnd=h.indexOf('home-secondary-grid',primaryStart);assert(primaryStart>=0&&primaryEnd>primaryStart,name+" primary editorial grid missing");
 const primary=h.slice(primaryStart,primaryEnd);
 const editorialRoutes={nfl:["/nfl/articles/biggest-nfl-trades-since-2015/","/nfl/articles/best-nfl-team-draft-classes-since-2000/"],nba:["/nba/articles/anthony-davis-trade-early-grades/","/nba/articles/biggest-nba-trades-since-2000/"],mlb:["/mlb/articles/biggest-mlb-trades-since-2015/"],nhl:["/nhl/articles/biggest-nhl-trades-since-2000/"]}[league];
 for(const route of editorialRoutes){assert(primary.includes('href="'+route+'"'),name+" editorial missing from top "+route);const articleHtml=read(route);assert(articleHtml.includes('max-image-preview:large'),route+" large image preview missing");assert(/<article\b/i.test(articleHtml),route+" article content missing");}
 if(league==="nba"){const davis=JSON.parse(fs.readFileSync(path.join(root,"src/data/nba/trades.json"),"utf8")).find(t=>t.slug==="anthony-davis-draymond-green-warriors-wizards-trade-2026-12-29");assert.equal(davis.auditMetadata.transactionStatus,"completed");assert.equal(davis.tradeDate,"2026-12-31");assert(!primary.includes("Reported agreement"),"Completed Davis trade shown as reported");assert(primary.includes("Warriors Win"),"NBA featured verdict must agree with trade grades");}
 const side=h.lastIndexOf("</aside>"),method=h.indexOf('class="method-strip'),footer=h.indexOf('class="home-footer');
 assert(side>=0&&method>side&&footer>method,name+" methodology placement");
 const strip=h.match(/<ul\b[^>]*\bclass=["'][^"']*team-strip-list[^"']*["'][^>]*>[\s\S]*?<\/ul>/i)?.[0];
 assert(strip,name+" missing team strip");assert.equal((strip.match(/<li\b/g)||[]).length,teamCount,name+" logo count");
 assert((strip.match(/<img\b/g)||[]).length===teamCount,name+" actual team logos incomplete");
 assert(h.includes('class="tv-mast-search"'),name+" masthead search missing");
 if(league==="mlb"){
   const outcome=[...h.matchAll(/<td class="tv-ledger-outcome"[^>]*>(.*?)<\/td>/g)].map(x=>x[1]);
   assert(outcome.length>=6&&outcome.every(x=>/\b(?:win|edge|Even)\b/i.test(x)&&!x.includes("Trade Grades")),name+" provisional verdict format");
   assert(!fs.existsSync(path.join(dist,"mlb","draft","index.html")),name+" hidden draft exposed");
   assert(!fs.existsSync(path.join(dist,"mlb","gms","index.html")),name+" hidden GM exposed");
 }
 for(const section of ["blockbusters/","disasters/",league==="nfl"?"lopsided/":league==="nhl"?"most-lopsided/":"lopsided-wins/"]){
   const r=pre+"trades/"+section,html=read(r);
   assert(html.includes("tv-exchange"),r+" missing exchanges");
   assert(html.includes("tv-exchange-stamp"),r+" missing grades");
 }
 results.push({league,teamCount,homepageExchanges:4});
}
const nfl=read("/trades/2001-2nd-round-pick-51st-overall-paul-toviessi-buffalo-bills-2001/");
assert(nfl.includes("draft-trade-panel nfl")&&nfl.includes("Draft pick grades")&&!nfl.includes('background:#141e2f"><h2'),"NFL legacy draft panel");
const mlb=JSON.parse(fs.readFileSync(path.join(root,"src/data/mlb/team-logos.json"),"utf8"));
assert.equal(Object.keys(mlb.teams).length,30);
for(const [slug,l] of Object.entries(mlb.teams)){
 assert(l.assetSource.includes("team-cap-on-light/"),"MLB wrong display variant "+slug);
 const b=fs.readFileSync(path.join(root,"public",l.src.replace(/^\//,"")));
 assert.equal(createHash("sha256").update(b).digest("hex"),l.sha256,"MLB logo integrity "+slug);
}
const nhl=JSON.parse(fs.readFileSync(path.join(root,"src/data/nhl/teams.json"),"utf8")).filter(x=>x.current);
assert.equal(nhl.length,32);for(const t of nhl)assert(t.logoSource.endsWith("_light.svg")&&fs.existsSync(path.join(root,"public",t.logo.replace(/^\//,""))),"NHL wrong variant "+t.slug);
console.log(JSON.stringify({results,logoIntegrity:62,nflPickPanel:"pass",mlbHold:"pass"},null,2));
