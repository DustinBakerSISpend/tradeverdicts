import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
// Run after finalizing the production dist. No network, no edits.
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"../..");
const dist=path.resolve(root,process.argv[2] || "dist");
function load(route){const file=path.join(dist,...route.split("/").filter(Boolean),"index.html");if(!fs.existsSync(file))throw Error("Missing route: "+route);return fs.readFileSync(file,"utf8");}
function assert(ok,msg){if(!ok)throw Error(msg);}
function hasHref(html,url){return html.includes('href="'+url+'"')||html.includes("href='"+url+"'");}
function element(html,tag,cls){return html.match(new RegExp("<"+tag+"\\b[^>]*\\bclass=[\"'][^\"']*\\b"+cls+"\\b[^\"']*[\"'][^>]*>[\\s\\S]*?</"+tag+">","i"))?.[0]||"";}
const mlb=fs.existsSync(path.join(dist,"mlb","index.html"));
const publicNba=fs.existsSync(path.join(dist,"nba","trades","dallas-mavericks-trade-2025-02-02-0149","index.html")) && !/data-nba-private=["']true["']/.test(load("/nba/trades/dallas-mavericks-trade-2025-02-02-0149/"));
const globalRoutes=["/","/teams/","/players/","/search/","/teams/minnesota-vikings/","/players/randy-moss/","/trades/herschel-walker-dallas-cowboys-1989/","/master-search/","/nfl/articles/biggest-nfl-trades-since-2015/","/about/","/contact/","/methodology/","/corrections/","/faq/","/advertising/","/terms/","/privacy-policy/","/team-to-team-trade-history/","/teams/dallas-cowboys/trades/minnesota-vikings/","/nba/"];
if(publicNba)globalRoutes.push("/nba/players/","/nba/search/","/nba/team-to-team-trade-history/","/nba/teams/","/nba/teams/los-angeles-lakers/","/nba/players/trevor-ariza-802f8aed1a/","/nba/trades/dallas-mavericks-trade-2025-02-02-0149/");
if(mlb)globalRoutes.push("/mlb/","/mlb/search/","/mlb/team-to-team-trade-history/","/mlb/team-to-team-trade-history/cincinnati-reds--st-louis-cardinals/","/mlb/teams/","/mlb/players/","/mlb/methodology/","/mlb/teams/minnesota-twins/","/mlb/players/nolan-ryan/","/mlb/trades/detroit-tigers-purchase-blair-calvo-from-colorado-rockies-2023-col-291/");
const nhl=fs.existsSync(path.join(dist,"nhl","index.html"));
if(nhl)globalRoutes.push("/nhl/","/nhl/players/","/nhl/search/","/nhl/teams/","/nhl/team-to-team-trade-history/","/nhl/trade-deadline/","/nhl/trade-deadline/1980/","/nhl/teams/minnesota-wild/","/nhl/trades/anaheim-ducks-dylan-roobroeck-new-york-rangers-2026-933f646e/");
const sports=["/","/nba/",...(mlb?["/mlb/"]:[]),...(nhl?["/nhl/"]:[])];
for(const route of globalRoutes){
 const html=load(route);
 const head=element(html,"header","tv-site-header");
 const foot=element(html,"footer","tv-site-footer");
 assert(head,route+" missing global header");
 assert(foot,route+" missing global footer");
 for(const url of [...sports,"/master-search/"])assert(hasHref(head,url),route+" header missing "+url);
 for(const url of [...sports,"/master-search/","/about/","/contact/","/corrections/","/faq/","/advertising/","/terms/","/privacy-policy/",route.startsWith("/mlb/")?"/mlb/methodology/":route.startsWith("/nhl/")?"/nhl/methodology/":"/methodology/"])assert(hasHref(foot,url),route+" footer missing "+url);
 if(!mlb){assert(!hasHref(head,"/mlb/"),route+" exposes disabled MLB link");assert(!hasHref(foot,"/mlb/"),route+" exposes disabled MLB footer link");}
 if(!nhl){assert(!hasHref(head,"/nhl/"),route+" exposes disabled NHL link");assert(!hasHref(foot,"/nhl/"),route+" exposes disabled NHL footer link");}
}
const home=load("/");
assert(/<title>TradeVerdicts \| NFL Trade History, Grades &amp; Verdicts<\/title>/.test(home)||/<title>TradeVerdicts \| NFL Trade History, Grades & Verdicts<\/title>/.test(home),"Branded root NFL title changed");
assert(/<h1[^>]*>THE NFL TRADE DATABASE<\/h1>/.test(home),"Established NFL H1 changed");
const cards=element(home,"section","tv-league-explorer");
assert(cards && hasHref(cards,"/#nfl-trade-database") && hasHref(cards,"/nba/") && hasHref(cards,"/master-search/"),"Root sport cards incomplete");
assert(!mlb||hasHref(cards,"/mlb/"),"Root MLB card missing");
assert(!nhl||hasHref(cards,"/nhl/"),"Root NHL card missing");
for(const [league,homeRoute,dirRoute,directoryPattern] of [["NFL","/","/players/",/Browse and search all\s+([\d,]+)\s+players/i],...(publicNba?[["NBA","/nba/","/nba/players/",/Browse\s+([\d,]+)\s+NBA players/i]]:[]),...(mlb?[["MLB","/mlb/","/mlb/players/",/Explore\s+([\d,]+)\s+players/i]]:[]),...(nhl?[["NHL","/nhl/","/nhl/players/",/Browse and search all\s+([\d,]+)\s+players/i]]:[])]){
 const homeCount=load(homeRoute).match(/<strong[^>]*>([\d,]+)<\/strong>\s*<small[^>]*>Players tracked<\/small>/i)?.[1];
 const dirCount=load(dirRoute).match(directoryPattern)?.[1];
 assert(homeCount && dirCount,league+" player count missing");
 assert(homeCount.replaceAll(",","")===dirCount.replaceAll(",",""),league+" homepage vs directory player count mismatch: "+homeCount+" vs "+dirCount);
}
const terms=load("/terms/");
if(mlb){
 const marks=[...terms.matchAll(/MLB:\s*[^<]*<a[^>]+href=["']https:\/\/www\.mlbstatic\.com\/team-logos\//gi)];
 assert(marks.length===30,"MLB logo source credits expected 30, got "+marks.length);
}

// Cross-league editorial is one canonical page, featured before the homepage ledger.
const yearEnd="/articles/biggest-sports-trades-2026/";
const yearEndHtml=load(yearEnd);
assert((yearEndHtml.match(/class="editorial-trade-grades"/g)||[]).length===10,"Year-end trade grade panels missing");
assert((yearEndHtml.match(/class="editorial-trade-grade"[^>]*data-tv-grade=/g)||[]).length===21,"Year-end team grade count mismatch");
assert([...yearEndHtml.matchAll(/<h3[^>]*id="trade-(\d+)"/g)].map(m=>Number(m[1])).join(",")==="10,9,8,7,6,5,4,3,2,1","Year-end trade ranking order changed");
for(const homeRoute of sports){
 const page=load(homeRoute);
 assert(page.includes('home-cross-sport-editorial')&&hasHref(page,yearEnd),homeRoute+" year-end editorial feature missing");
 assert(page.indexOf('class="home-cross-sport-editorial')<page.indexOf('class="content-grid home-primary-grid'),homeRoute+" year-end feature moved below ledger");
}
for(const name of ["giannis-antetokounmpo-heat","adley-rutschman-red-sox","connor-hellebuyck-devils","myles-garrett-rams"]){
 const image=yearEnd+name+".jpg";
 assert(yearEndHtml.includes(image) && fs.existsSync(path.join(dist,image)),"Missing year-end editorial photo: "+image);
}
assert(fs.readdirSync(dist).filter(n=>/^sitemap-\d+\.xml$/.test(n)).some(n=>fs.readFileSync(path.join(dist,n),"utf8").includes("https://tradeverdicts.com"+yearEnd)),"Year-end editorial absent from generic sitemap");

console.log("Shared navigation passed across "+globalRoutes.length+" rendered routes; sport cards, trust links, launch guard, NFL title/H1, player counts"+(mlb?", and MLB logo credits":"")+".");
