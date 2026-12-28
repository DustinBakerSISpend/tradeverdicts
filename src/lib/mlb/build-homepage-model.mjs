import { dateDetails } from './search-model.mjs';
/** MLB homepage: current editorial spotlights and independently final historical rankings. */
export const MLB_GRADE_RANK=Object.freeze({"F":1,"D-":2,"D":3,"D+":4,"C-":5,"C":6,"C+":7,"B-":8,"B":9,"B+":10,"A-":11,"A":12,"A+":13});
const playerKinds=new Set(["player","documented_player","secondary_documented_player","minor league player"]);
const validSlug = value => typeof value==="string" && /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(value);
const clean=value=>String(value??"").replace(/\s+/gu," ").trim();
const norm=value=>clean(value).normalize("NFKD").replace(/\p{Diacritic}/gu,"").toLowerCase().replace(/[^\p{Letter}\p{Number}]+/gu,"");
const dateOf=t=>dateDetails(t).exact;
const orderRecent=(a,b)=>b.tradeDate.localeCompare(a.tradeDate)||a.slug.localeCompare(b.slug);
const STRICT_FINAL="FINAL_PRIVATE_DIRECT_PLAYING_RETURN";
export const MLB_TEAM_ABBREVIATIONS=Object.freeze({
"arizona-diamondbacks":"ARI","atlanta-braves":"ATL","baltimore-orioles":"BAL","boston-red-sox":"BOS","chicago-cubs":"CHC","chicago-white-sox":"CWS","cincinnati-reds":"CIN","cleveland-guardians":"CLE","colorado-rockies":"COL","detroit-tigers":"DET","houston-astros":"HOU","kansas-city-royals":"KC","los-angeles-angels":"LAA","los-angeles-dodgers":"LAD","miami-marlins":"MIA","milwaukee-brewers":"MIL","minnesota-twins":"MIN","new-york-mets":"NYM","new-york-yankees":"NYY","athletics":"ATH","philadelphia-phillies":"PHI","pittsburgh-pirates":"PIT","san-diego-padres":"SD","san-francisco-giants":"SF","seattle-mariners":"SEA","st-louis-cardinals":"STL","tampa-bay-rays":"TB","texas-rangers":"TEX","toronto-blue-jays":"TOR","washington-nationals":"WSH"
});
export const MLB_FRANCHISES=Object.freeze(Object.keys(MLB_TEAM_ABBREVIATIONS));
const aliases=Object.freeze({"oakland-athletics":"athletics","cleveland-indians":"cleveland-guardians"});
const canonicalTeam=k=>aliases[k]??k;
const franchiseSet=new Set(MLB_FRANCHISES);
export function formatMlbTeamName(slug,teams=[],labels={}){
 const found=teams.find(t=>t?.slug===slug);
 if(clean(labels?.[slug]))return clean(labels[slug]);
 return clean(found?.name)||clean(slug).split("-").map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(" ");
}
export function mlbTeamBadge(slug){return MLB_TEAM_ABBREVIATIONS[canonicalTeam(slug)]||"";}
function membership(t){return [...new Set((t.archiveTeams?.length?t.archiveTeams:t.teams||[]).map(canonicalTeam))];}
function active(t){return !!t && validSlug(t.slug) && !t.duplicateOf && !t.suppressed && !t.suppressedFromArchive && Array.isArray(t.teams) && t.teams.length>=2 && clean(t.headline||t.title) && Array.isArray(t.sources)&&t.sources.length>0;}
function eligible(t){return active(t)&&t.canonicalAdmission!==false&&!/NOT_ADMITTED|UNRESOLVED|HELD_PRIVATE|HOLD_TRANSACTION/iu.test(clean(t.gradeStatus));}
function trueFinal(t){
 if(!eligible(t) || ![STRICT_FINAL,'FINAL_PRIVATE_TRANSACTION_VALUE'].includes(t.gradeStatus) || t.unallocatedAssets?.length || !dateOf(t))return false;
 if(t.teams.length!==2 || membership(t).length!==2 || !membership(t).every(k=>franchiseSet.has(k)))return false;
 return t.teams.every(k=>{
  const note=t.gradeNotes?.[k];
  const value=clean(t.grades?.[k]).toUpperCase();
  return !!MLB_GRADE_RANK[value] && ([STRICT_FINAL,'FINAL_TRANSACTION_VALUE'].includes(note?.applicability)) && !note.hold &&
   t.assets?.some(a=>a.toTeam===k && (playerKinds.has(a.type)||(note.applicability==='FINAL_TRANSACTION_VALUE'&&a.type==='cash')) && clean(a.asset));
 });
}
const historicalSourceRows=Object.freeze([
 {publisher:"MLB.com",title:"10 trades that found their way to the Hall of Fame",href:"https://www.mlb.com/news/10-trades-that-found-their-way-to-the-hall-of-fame/c-105851120"},
 {publisher:"MLB.com",title:"Most stunning offseason MLB trades in history",href:"https://www.mlb.com/news/most-stunning-offseason-mlb-trades-in-history-c300892424"},
 {publisher:"MLB.com",title:"Looking back at trades of former MVP winners",href:"https://www.mlb.com/news/looking-back-at-trades-of-former-mvp-winners-c210069456"},
 {publisher:"MLB.com",title:"The biggest trades in Yankees history",href:"https://www.mlb.com/yankees/news/biggest-trades-in-yankees-history"},
 {publisher:"MLB.com",title:"10 biggest trades in Red Sox history",href:"https://www.mlb.com/news/10-biggest-trades-in-red-sox-history-c301105622"},
 {publisher:"MLB.com",title:"10 biggest trades in Cardinals history",href:"https://www.mlb.com/news/10-biggest-trades-in-cardinals-history-c300863204"},
 {publisher:"MLB.com",title:"10 biggest trades in Angels history",href:"https://www.mlb.com/news/10-biggest-trades-in-angels-history-c301340070"},
 {publisher:"MLB.com",title:"Astros top trades in team history",href:"https://www.mlb.com/milb/news/astros-top-trades-in-team-history"}
]);
// Exact date, franchise pair and matching acquired player. No synthetic records or placeholder links.
const landmarkSpecs=Object.freeze([
 ["1919-12-26","Babe Ruth","boston-red-sox","new-york-yankees","The defining contract purchase in baseball history"],
 ["1964-06-15","Lou Brock","chicago-cubs","st-louis-cardinals","Hall of Fame outfielder for a six-player package"],
 ["1965-12-09","Frank Robinson","cincinnati-reds","baltimore-orioles","A former MVP transforms Baltimore"],
 ["1971-12-10","Nolan Ryan","new-york-mets","los-angeles-angels","The legendary arm moves to California"],
 ["1971-11-29","Joe Morgan","houston-astros","cincinnati-reds","A cornerstone of the Big Red Machine"],
 ["1972-02-25","Steve Carlton","st-louis-cardinals","philadelphia-phillies","A future 300-game winner joins Philadelphia"],
 ["1981-12-10","Ozzie Smith","san-diego-padres","st-louis-cardinals","A defensive legend moves to St. Louis"],
 ["1979-02-03","Rod Carew","minnesota-twins","los-angeles-angels","A seven-time batting champion heads west"],
 ["1987-08-12","John Smoltz","atlanta-braves","detroit-tigers","One of baseball's landmark prospect deals"],
 ["1989-05-25","Randy Johnson","seattle-mariners","washington-nationals","Seattle acquires a future Hall of Famer"],
 ["1990-08-31","Jeff Bagwell","boston-red-sox","houston-astros","The legendary prospect-for-reliever exchange"],
 ["1990-12-05","Roberto Alomar","toronto-blue-jays","san-diego-padres","Toronto reshapes a championship core"],
 ["1997-11-18","Pedro Martinez","washington-nationals","boston-red-sox","Boston acquires a Cy Young winner"],
 ["1997-07-31","Jason Varitek","seattle-mariners","boston-red-sox","A deadline trade helps shape two championship teams"],
 ["1997-07-31","Mark McGwire","athletics","st-louis-cardinals","One of baseball's most famous deadline deals"],
 ["2000-02-10","Ken Griffey Jr.","seattle-mariners","cincinnati-reds","A superstar returns to his hometown club"],
 ["2004-02-16","Alex Rodriguez","texas-rangers","new-york-yankees","The reigning MVP moves to the Bronx"],
 ["2007-12-04","Miguel Cabrera","miami-marlins","detroit-tigers","A future Triple Crown winner lands in Detroit"],
 ["2016-08-01","Yordan Alvarez","houston-astros","los-angeles-dodgers","Houston's notable prospect acquisition"],
 ["2016-12-06","Chris Sale","chicago-white-sox","boston-red-sox","An ace traded for a prospect package"],
 ["2020-02-10","Mookie Betts","boston-red-sox","los-angeles-dodgers","A recent MVP heads to Los Angeles"],
 ["2017-12-11","Giancarlo Stanton","miami-marlins","new-york-yankees","Another reigning MVP joins the Yankees"],
 ["2023-12-07","Juan Soto","san-diego-padres","new-york-yankees","A modern headline-grabbing superstar trade"]
]);
function keyNames(t){return [...new Set((t.assets||[]).filter(a=>playerKinds.has(a.type)).map(a=>clean(a.asset)).filter(Boolean))];}
function makeItem(t,teams){
 const complete=trueFinal(t);
 const originalTeams=t.teams;
 const gradeEntries=complete?originalTeams.map(k=>({team:k,teamName:formatMlbTeamName(k,teams,t.labels),grade:clean(t.grades[k]).toUpperCase()})):[];
 const ranks=gradeEntries.map(k=>MLB_GRADE_RANK[k.grade]);
 const spread=ranks.length===2?Math.max(...ranks)-Math.min(...ranks):0;
 const victor=spread?gradeEntries[ranks.indexOf(Math.max(...ranks))]?.teamName:"";
 const verdict=complete?(victor?victor+" win":"Even grades"):"Historical landmark";
 const body=clean(t.summary||t.tradeSummary||t.description);
 const lastSection=(t.sections||[]).find(s=>/^the verdict$/iu.test(clean(s.heading)));
 const featuredContext=complete?clean(lastSection?.body)||body:body;
 return {slug:t.slug,path:"/mlb/trades/"+t.slug+"/",tradeDate:dateOf(t),title:clean(t.headline||t.title),summary:body,featuredContext,featuredVerdictLabel:verdict,verdict,teams:originalTeams,teamLabels:t.labels||{},grades:complete?t.grades:{},gradeEntries,spread,complete,eyebrow:"MLB trade",featuredEyebrow:"MLB trade",keyPlayers:keyNames(t),archiveTeams:membership(t)};
}
// Current notable deals are an editorial layer, independent of the historical rankings.
// The source tracker is MLB.com's December 26 offseason transaction roundup; the last
// major-league transaction window closed on December 1. Do not lead with a later minor-only sale.
const currentNotableSpecs=Object.freeze({
 "CHAT-SDN-OWNER-0681":{tier:3,context:"San Diego adds the former All-Star Game MVP with two seasons of club control. Boston receives three prospects. The Padres are betting on a rebound from Duran after his difficult 2026."},
 "CHAT-NYY-OWNER-1993":{tier:2,context:"Seattle gets a versatile big-league infielder in Caballero; New York adds bullpen depth and a developmental player."},
 "CHAT-ARI-OWNER-0360":{tier:2,context:"The former No. 1 pick gets a change of scenery in Arizona, with versatile Tim Tawa heading to Pittsburgh."},
 "CHAT-LAD-OWNER-1022":{tier:3,context:"Los Angeles takes a rebound swing on the former top overall pick. Minnesota gets a reclamation arm in Bobby Miller and a young catching prospect."},
 "CHAT-ARI-OWNER-0359":{tier:2,context:"Arizona takes a durability gamble on Oviedo; Boston receives two developmental players, including the later-named Serretti."},
 "CHAT-COL-OWNER-0327":{tier:3,context:"Colorado upgrades its rotation depth with two established MLB starters, while Chicago adds two younger pitchers."},
 "ROYALS-RAW-602":{tier:3,context:"Kansas City trades an established infielder for a three-pitcher package led by Bryce Miller. Seattle acquires Maikel Garcia as the centerpiece."},
 "CHAT-TBA-OWNER-0432":{tier:2,context:"Boston adds an established catcher in Nick Fortes; Tampa Bay receives Angel Roa."},
 "BREWERS-RECOVERY-RAW-483":{tier:2,context:"Milwaukee adds experienced relief pitching in Ryan Walker in exchange for two developmental arms."},
 "CHAT-DET-OWNER-0790":{tier:1,context:"The Angels acquire former prospect Jace Jung in a cash transaction."},
});
function currentGradeEligible(t){
 if(!eligible(t) || !dateOf(t) || /NEEDS_REVIEW|^PROPOSED$|^HELD$/iu.test(clean(t.gradeStatus)))return false;
 if(membership(t).length<2||!membership(t).every(k=>franchiseSet.has(k)))return false;
 return t.teams.every(k=>!!MLB_GRADE_RANK[clean(t.grades?.[k]).toUpperCase()]);
}
function currentNotability(t){
 if(!currentGradeEligible(t))return 0;
 const pinned=currentNotableSpecs[t.id];
 if(pinned)return pinned.tier;
 // Future batches can carry explicit editorial judgment. It cannot override admission or grade eligibility.
 if(t.homepageNotability==="notable")return 3;
 if(t.homepageNotability==="semi-noteworthy")return 2;
 // Conservative automatic promotion: named exchanges with direct club reporting and
 // an established major-league player. Ordinary pool/cash prospect swaps stay below editorial picks.
 const src=(t.sources||[]).some(u=>/^https:\/\/www\.mlb\.com\/(?:[^/]+\/)?(?:news|press-release)\//iu.test(String(u)));
 const names=keyNames(t);
 const context=clean([t.summary,t.description,...(t.sections||[]).map(x=>x.body)].join(" "));
 if(src&&names.length>=2 && /All-Star|\bMVP\b|Cy Young|first overall pick|\b[1-9]\d\d (?:MLB|major-league|major league) games|\b[1-9]\d\d(?: 1\/3| 2\/3)? innings|\bestablished (?:major-league |MLB )?(?:starter|regular|reliever)\b/iu.test(context))return 2;
 return 0;
}
function currentItem(t,teams){
 const base=makeItem(t,teams);
 const gradeEntries=t.teams.map(k=>({team:k,teamName:formatMlbTeamName(k,teams,t.labels),grade:clean(t.grades[k]).toUpperCase()}));
 const provisional=!base.complete;
 const context=currentNotableSpecs[t.id]?.context || clean(t.summary||t.description);
 // Keep provisional cards useful without implying a definitive winner or promoting them into final rankings.
 return {...base,gradeEntries,grades:t.grades,featuredContext:context,
  featuredVerdictLabel:provisional?"Trade Grades":base.featuredVerdictLabel,
  verdict:provisional?"Trade Grades":base.verdict,
  eyebrow:provisional?"Trade assessment":"MLB trade",featuredEyebrow:"Latest notable trade",provisional,
  currentNotability:currentNotability(t)};
}
function currentSpotlights(confirmed,teams){
 const recent=confirmed.filter(currentGradeEligible);
 const latest=recent.map(dateOf).sort().at(-1);
 if(!latest)return {featuredTrade:null,recentVerdicts:[]};
 const cutoff=new Date(new Date(latest+"T12:00:00Z").getTime()-120*86400000).toISOString().slice(0,10);
 const fresh=recent.filter(t=>dateOf(t)>=cutoff);
 const scored=fresh.map(t=>({t,tier:currentNotability(t)})).filter(x=>x.tier>=2);
 const order=(a,b)=>dateOf(b.t).localeCompare(dateOf(a.t))||b.tier-a.tier||a.t.slug.localeCompare(b.t.slug);
 scored.sort(order);
 // Recency leads; editorial tier breaks ties between deals on the same date.
 const top=scored[0];
 const fallback=fresh.map(t=>({t,tier:currentNotability(t)})).sort(order);
 const feature=top?.t||fallback[0]?.t;
 const cards=[...scored,...fallback].filter((x,i,a)=>x.t.id!==feature?.id&&a.findIndex(z=>z.t.id===x.t.id)===i).slice(0,6).map(x=>currentItem(x.t,teams));
 return {featuredTrade:feature?currentItem(feature,teams):null,recentVerdicts:cards};
}
function playerRollup(trades,playerDirectory){
 const groups=new Map(), names=new Map(), directory=Array.isArray(playerDirectory)?playerDirectory:[];
 for(const p of directory){
  const n=norm(p.name??p.fullName??p.playerName);
  if(n&&!names.has(n)) names.set(n,[]);
  if(n)names.get(n).push(p);
 }
 // Map trusted alternative IDs to official MLB identities when the same asset establishes both.
 const alias=new Map();
 for(const t of trades)for(const a of t.assets||[]){
  if(!playerKinds.has(a.type)||!a.playerId)continue;
  for(const k of [a.retroId&&"r:"+a.retroId,a.chadwickId&&"c:"+a.chadwickId,a.bbrefId&&"b:"+a.bbrefId].filter(Boolean)){
   const id="m:"+a.playerId;if(!alias.has(k))alias.set(k,id);else if(alias.get(k)!==id)alias.set(k,null);
  }
 }
 for(const t of trades){
  const perTrade=new Map();
  for(const a of t.assets||[]){
   if(!playerKinds.has(a.type)||!clean(a.asset))continue;
   const alternatives=[a.playerId&&"m:"+a.playerId,a.retroId&&"r:"+a.retroId,a.chadwickId&&"c:"+a.chadwickId,a.bbrefId&&"b:"+a.bbrefId].filter(Boolean);
   const key=alternatives.map(v=>alias.get(v)||v).find(v=>v.startsWith("m:"))||alternatives[0];
   if(!key)continue;
   perTrade.set(key,clean(a.asset));
  }
  for(const [key,n] of perTrade){
   if(!groups.has(key))groups.set(key,{key,names:new Map(),count:0});
   const g=groups.get(key);g.count++;g.names.set(n,(g.names.get(n)||0)+1);
  }
 }
 const result=[...groups.values()].map(g=>{
  const name=[...g.names.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0][0];
  const byName=names.get(norm(name))||[];
  const hit=byName.length===1?byName[0]:byName.find(p=>String(p.playerId??p.mlbam??p.id)===g.key.slice(2));
  const path=validSlug(hit?.slug)?"/mlb/players/"+hit.slug+"/":"/mlb/search/?q="+encodeURIComponent(name);
  return {name,key:g.key,count:g.count,slug:hit?.slug,path};
 }).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
 return {count:directory.length||result.length,ranked:result.slice(0,8)};
}
export function buildMlbHomepageModel({trades=[],players=[],teams=[]}={}){
 const seen=new Set();
 const cleanTrades=trades.filter(t=>active(t)&&!seen.has(t.slug)&&seen.add(t.slug));
 const confirmed=cleanTrades.filter(eligible);
 const graded=confirmed.filter(trueFinal).map(t=>makeItem(t,teams)).sort(orderRecent);
 const recognized=[];
 for(const [day,player,a,b,context] of landmarkSpecs){
  const candidates=confirmed.filter(t=>dateOf(t)===day&&membership(t).includes(a)&&membership(t).includes(b)&&keyNames(t).some(n=>norm(n)===norm(player)));
  if(candidates.length!==1)continue;
  const row=makeItem(candidates[0],teams);
  const gradeEntries = row.complete ? row.gradeEntries : candidates[0].teams.flatMap(k => {
     const grade=clean(candidates[0].grades?.[k]).toUpperCase();
     return Object.hasOwn(MLB_GRADE_RANK,grade) ? [{team:k,teamName:formatMlbTeamName(k,teams,candidates[0].labels),grade}] : [];
    });
    recognized.push({...row,gradeEntries,featuredEyebrow:"MLB blockbuster",eyebrow:"MLB blockbuster",landmarkContext:context});
 }
 // Source-recognized blockbusters are not inferred from grade spread; ungraded historical landmarks never show a speculative score.
 const blockbusters=recognized.sort(orderRecent);
 const lopsidedWins=graded.filter(x=>x.spread>=5).sort((a,b)=>b.spread-a.spread||orderRecent(a,b)).slice(0,100);
 const disasters=graded.filter(x=>x.spread>=5&&x.gradeEntries.some(g=>MLB_GRADE_RANK[g.grade]<=4)).sort((a,b)=>b.spread-a.spread||orderRecent(a,b)).slice(0,100);
 const {featuredTrade,recentVerdicts}=currentSpotlights(confirmed,teams);
 const counts=new Map(MLB_FRANCHISES.map(k=>[k,0]));const other=new Set();
 for(const t of cleanTrades)for(const k of membership(t)){
  if(counts.has(k))counts.set(k,counts.get(k)+1);else other.add(k);
 }
 const teamCards=MLB_FRANCHISES.map(slug=>({slug,name:formatMlbTeamName(slug,teams),count:counts.get(slug),badge:mlbTeamBadge(slug)})).sort((a,b)=>a.name.localeCompare(b.name));
 const p=players.length&&players.every(x=>Array.isArray(x.tradeIds))?{count:players.length,ranked:[...players].sort((a,b)=>b.tradeIds.length-a.tradeIds.length||a.name.localeCompare(b.name)).slice(0,8).map(x=>({name:x.name,key:x.id,count:x.tradeIds.length,slug:x.slug,path:'/mlb/players/'+x.slug+'/'}))}:playerRollup(confirmed,players);
 const randomPool=graded.length?graded:confirmed.map(t=>({slug:t.slug}));
 return {
  activeTrades:cleanTrades,canonicalTradeCount:cleanTrades.length,canonicalPlayerCount:p.count,importedTeams:teamCards.filter(t=>t.count>0).length,currentTeamsTotal:30,teamCards,otherClubCount:other.size,
  mostTradedPlayers:p.ranked,featuredTrade,recentVerdicts,randomTrade:randomPool.length?randomPool[Math.floor(Math.random()*randomPool.length)]:null,
  lopsidedWins,blockbusters,disasters,researchSources:historicalSourceRows,gradeCount:graded.length,
  angleLinks:[
   {title:"Lopsided wins",subtitle:"Clear grade separation",href:"/mlb/trades/lopsided-wins/"},
   {title:"Blockbusters",subtitle:"Franchise-changing deals",href:"/mlb/trades/blockbusters/"},
   {title:"Disasters",subtitle:"The costliest outcomes",href:"/mlb/trades/disasters/"}
  ]
 };
}