import teams from "../../data/nhl/teams.json" with {type:"json"};
import players from "../../data/nhl/players.json" with {type:"json"};
import trades from "../../data/nhl/trades.json" with {type:"json"};
export const normalize=s=>String(s??"").normalize("NFKD").replace(/\p{Mark}/gu,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
export const slugify=s=>normalize(s).replace(/ /g,"-");
export const teamMap=new Map(teams.map(t=>[t.slug,t]));
export const playerMap=new Map(players.map(p=>[p.id,p]));
export {teams,players,trades};
export const gradeOrder=["F","D-","D","D+","C-","C","C+","B-","B","B+","A-","A","A+"];
export const isGrade=g=>gradeOrder.includes(g);
export const gradeClass=g=>isGrade(g)?"grade-"+g[0].toLowerCase():"grade-neutral";
const seasonYear=date=>{const [y,m]=String(date||"").split("-").map(Number);return Number.isFinite(y)?y-(m>0&&m<7?1:0):null};
export function resolveTeam(label,date=""){
 const key=normalize(label);
 if(!key)return null;
 const y=seasonYear(date);
 const candidates=[];
 for(const team of teams){
   const full=normalize(team.name), slug=normalize(team.slug), code=normalize(team.abbreviation);
   const names=[...team.eras.map(e=>({...e,key:normalize(e.name)})),{name:team.name,key:full,fromSeason:team.eras.at(-1)?.toSeasonExclusive??team.firstSeason,toSeasonExclusive:team.lastSeasonExclusive??Infinity}];
   const era=names.find(e=>e.key===key && (y===null||y>=e.fromSeason-1&&y<=e.toSeasonExclusive));
   const matches=era||key===slug||key===code||team.aliases?.some(a=>normalize(a)===key);
   if(matches&&(y===null||y>=team.firstSeason-1&&y<=(team.lastSeasonExclusive??Infinity))){
      if(era)candidates.push({slug:team.slug,label:era.name,exact:true});
      else candidates.push({slug:team.slug,label:label,exact:false});
   }
 }
 // Do not collapse disconnected franchises when labels are ambiguous.
 const exact=candidates.filter(c=>c.exact);
 const pool=exact.length?exact:candidates;
 return pool.length===1?pool[0]:null;
}
export const displayTeam=(key,trade)=>trade?.teamLabels?.[key]||teamMap.get(key)?.name||key;
export function assetLabel(a,lookup=playerMap){
 if(a.type==="player"||a.type==="rights")return a.label||lookup.get(a.playerId)?.name||"Undisclosed player";
 if(a.type==="draft-pick")return a.label||[a.draftYear,a.round?("round "+a.round):"draft",a.overall?("pick "+a.overall):"pick"].filter(Boolean).join(" ");
 return a.label||({cash:"Cash considerations",future:"Future considerations",conditional:"Conditional consideration",other:"Other consideration"}[a.type]||"Undisclosed consideration");
}
export const tradeFingerprint=t=>[t.date,[...t.teams].sort().join("|"),t.assets.map(a=>[a.fromTeam,a.toTeam,a.type,normalize(a.playerId||a.label||[a.draftYear,a.round,a.overall,a.originalTeam].filter(Boolean).join(" "))].join("~")).sort().join("|")].join("::");
export function validateInventory({teams:clubs,players:people,trades:rows,sourceRows=[],ledger={reviewedTradeIds:[],indexPaths:[]}}){
 const errors=[], ids=new Set(), slugs=new Set(), fingerprints=new Map(), clubIds=new Set(clubs.map(t=>t.slug)), personIds=new Set(people.map(p=>p.id)), playerSlugs=new Set(), sourceKeys=new Set();
 const fail=(id,msg)=>errors.push(id+": "+msg);
 if(clubs.filter(t=>t.current).length!==32||clubIds.size!==clubs.length)fail("clubs","expected 32 distinct current clubs and unique franchise keys");
 for(const club of clubs)if(!["current-nhl","historical-nhl","other-club"].includes(club.category)||club.current!==(club.category==="current-nhl"))fail(club.slug,"invalid franchise category");
 for(const p of people){
  if(!p.id||!p.name||!p.slug||playerSlugs.has(p.slug))fail(p.id||"player","missing identity or duplicate slug");
  playerSlugs.add(p.slug);
 }
 if(personIds.size!==people.length)fail("players","duplicate player IDs");
 for(const t of rows){
  if(!t.id||!t.slug||ids.has(t.id)||slugs.has(t.slug))fail(t.id||"trade","missing or duplicate ID/slug");
  ids.add(t.id);slugs.add(t.slug);
  if(!/^\d{4}(?:-\d{2}(?:-\d{2})?)?$/.test(t.date)||!["day","month","year"].includes(t.datePrecision)||({day:10,month:7,year:4}[t.datePrecision]!==t.date?.length))fail(t.id,"invalid date or date precision");
  if(t.datePrecision==="day"&&(!Number.isFinite(Date.parse(t.date))||new Date(t.date).toISOString().slice(0,10)!==t.date))fail(t.id,"invalid calendar date");
  if(t.datePrecision==="month"&&!/^\d{4}-(0[1-9]|1[0-2])$/.test(t.date))fail(t.id,"invalid calendar month");
  if(!Array.isArray(t.teams)||t.teams.length<2||new Set(t.teams).size!==t.teams.length||t.teams.some(s=>!clubIds.has(s)))fail(t.id,"invalid associated clubs");
  if(!Array.isArray(t.assets)||!t.assets.length){fail(t.id,"no recorded consideration");continue}
  for(const a of t.assets){
   if(!t.teams.includes(a.fromTeam)||!t.teams.includes(a.toTeam)||a.fromTeam===a.toTeam)fail(t.id,"asset direction or club invalid");
   if(!["player","rights","draft-pick","cash","future","conditional","other"].includes(a.type))fail(t.id,"invalid consideration type");
   if((a.type==="player"||a.type==="rights")&&(!a.playerId||!personIds.has(a.playerId)))fail(t.id,"missing direct player identity");
   if(a.resolvedPlayerId&&!personIds.has(a.resolvedPlayerId))fail(t.id,"missing downstream draft identity");
   if(a.type==="draft-pick"&&a.originalTeam&&!clubIds.has(a.originalTeam))fail(t.id,"unknown original pick owner");
   if(!a.label&&!(a.playerId&&personIds.has(a.playerId))&&a.type!=="draft-pick")fail(t.id,"missing asset label");
  }
  if(!["raw","review","verified","withdrawn"].includes(t.status))fail(t.id,"invalid record status");
  if(t.status==="verified"){
   if(!t.headline?.trim()||!t.summary?.trim()||!t.verdict?.trim()||!Array.isArray(t.sections)||!t.sections.length||!t.sections.every(s=>s.heading?.trim()&&s.body?.trim()))fail(t.id,"verified trade lacks analysis");
   if(!Array.isArray(t.sources)||!t.sources.length||t.sources.some(s=>!/^https?:\/\/[^ ]+$/i.test(s)))fail(t.id,"verified trade lacks valid evidence URL");
   for(const club of t.teams){const g=t.grades?.[club];if(!isGrade(g)&&!(g==="N/A"&&t.gradeNotes?.[club]?.trim()))fail(t.id,"missing evidence-backed grade or explained N/A for "+club)}
  }
  if(t.status!=="withdrawn"&&t.teams.every(s=>clubIds.has(s))){
    const key=tradeFingerprint(t), other=fingerprints.get(key);
    if(other)fail(t.id,"duplicate transaction fingerprint: "+other);else fingerprints.set(key,t.id);
  }
 }
 for(const r of sourceRows){
  if(!r.id||sourceKeys.has(r.id))fail(r.id||"source","missing or duplicate source row ID");
  sourceKeys.add(r.id);
  if(!["new","existing","linked","hold","excluded"].includes(r.disposition))fail(r.id,"invalid row disposition");
  if(["new","existing","linked"].includes(r.disposition)&&!ids.has(r.tradeId))fail(r.id,"unresolved transaction link");
  if(["hold","excluded"].includes(r.disposition)&&!String(r.reason||"").trim())fail(r.id,"missing disposition explanation");
 }
 for(const id of ledger.reviewedTradeIds||[])if(!rows.some(t=>t.id===id&&t.status==="verified"))fail("launch","unverified record authorized: "+id);
 for(const path of ledger.indexPaths||[])if(!/^\/nhl\/(?:[a-z0-9-]+\/)*$/.test(path))fail("launch","invalid route: "+path);
 return errors;
}
export function buildNhlModel({clubs=teams,people=players,records=trades}={}){
 const active=records.filter(t=>t.status==="verified").sort((a,b)=>b.date.localeCompare(a.date)||a.slug.localeCompare(b.slug));
 const byTeam=new Map(clubs.map(t=>[t.slug,[]])),byPlayer=new Map(people.map(p=>[p.id,[]])),byPair=new Map(),byYear=new Map();
 const allPlayers=new Map(people.map(p=>[p.id,p]));
 for(const t of active){
  const year=t.date.slice(0,4);if(!byYear.has(year))byYear.set(year,[]);byYear.get(year).push(t);
  for(const k of t.teams){if(byTeam.has(k))byTeam.get(k).push(t)}
  const sorted=[...t.teams].sort();
  for(let i=0;i<sorted.length;i++)for(let j=i+1;j<sorted.length;j++){
   const key=sorted[i]+"--"+sorted[j];if(!byPair.has(key))byPair.set(key,[]);byPair.get(key).push(t);
  }
  const ids=new Set(t.assets.flatMap(a=>[a.playerId,a.resolvedPlayerId]).filter(Boolean));
  for(const id of ids)if(byPlayer.has(id))byPlayer.get(id).push(t);
 }
 const pairRows=[...byPair].map(([key,records])=>({key,first:key.split("--")[0],second:key.split("--")[1],count:records.length,records})).sort((a,b)=>b.count-a.count||a.key.localeCompare(b.key));
 const gradeRows=active.filter(t=>!t.rescinded&&(t.notable||t.blockbuster)&&t.teams.length===2&&t.teams.every(k=>teamMap.get(k)?.category!=="other-club"&&isGrade(t.grades?.[k]))).map(t=>{const grades=t.teams.map(k=>({team:k,rank:gradeOrder.indexOf(t.grades[k])})).sort((a,b)=>b.rank-a.rank);return {trade:t,winner:grades[0].team,loser:grades[1].team,gap:grades[0].rank-grades[1].rank,low:grades[1].rank}}).filter(r=>r.gap>0);
 const lopsided=gradeRows.filter(r=>r.gap>=4).sort((a,b)=>b.gap-a.gap||b.trade.date.localeCompare(a.trade.date)).map(r=>r.trade);
 const disasters=gradeRows.filter(r=>r.low<=2&&r.gap>=4&&r.low+r.gap>=gradeOrder.indexOf("A-")).sort((a,b)=>a.low-b.low||b.gap-a.gap).map(r=>r.trade);
 const directCounts=new Map();
 for(const t of active)for(const id of new Set(t.assets.filter(a=>a.type==="player"&&a.playerId).map(a=>a.playerId)))directCounts.set(id,(directCounts.get(id)||0)+1);
 const mostTraded=[...directCounts].map(([id,count])=>({player:allPlayers.get(id),count})).filter(x=>x.player).sort((a,b)=>b.count-a.count||a.player.name.localeCompare(b.player.name));
 const recent=active.filter(t=>t.notable===true);const feature=recent[0]||active[0]||null;
 return {active,byTeam,byPlayer,byPair,byYear,pairRows,feature,recent:active.filter(t=>t.slug!==feature?.slug).slice(0,6),lopsided,disasters,blockbusters:active.filter(t=>t.blockbuster===true),mostTraded,playerRows:people.filter(p=>byPlayer.get(p.id)?.length).sort((a,b)=>a.name.localeCompare(b.name)),clubsCovered:clubs.filter(t=>t.current&&byTeam.get(t.slug)?.length).length};
}
export const model=buildNhlModel();
export function formatDate(date){const s=String(date||"");if(s.length<7)return s;const dt=new Date(s.length===7?s+"-01T12:00:00Z":s+"T12:00:00Z");return Number.isNaN(dt.valueOf())?s:dt.toLocaleDateString("en-US",{year:"numeric",month:"short",...(s.length===10?{day:"numeric"}:{}),timeZone:"UTC"})}
export const searchRows=()=>[
 ...teams.map(t=>({league:"nhl",type:"team",name:t.name,slug:t.slug,count:model.byTeam.get(t.slug)?.length||0,aliases:[t.abbreviation,...t.eras.map(e=>e.name),...t.aliases]})),
 ...model.playerRows.map(p=>({league:"nhl",type:"player",name:p.name,slug:p.slug,count:model.byPlayer.get(p.id).length,aliases:p.aliases||[]})),
 ...model.active.map(t=>({league:"nhl",type:"trade",name:t.headline,slug:t.slug,count:1,date:t.date,aliases:[...t.teams.map(k=>displayTeam(k,t)),...t.assets.map(a=>assetLabel(a)),t.date]}))
];
