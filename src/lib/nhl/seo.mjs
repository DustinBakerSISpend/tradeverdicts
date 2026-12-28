import {assetLabel,displayTeam,formatDate} from "./model.mjs";
import {cleanReaderHeading,cleanReaderCopy,cleanReaderAsset} from "../../utils/readerCopy.mjs";

const clean=s=>String(s||"").replace(/\s+/g," ").trim();
function shorten(s,max=158){
 s=clean(s);
 if(s.length<=max)return s;
 const part=s.slice(0,max+1);
 const end=part.lastIndexOf(" ");
 return part.slice(0,end>0?end:max).replace(/[,:;\s]+$/,"")+"…";
}
const group=(rows,key)=>{const m=new Map();for(const r of rows){const k=key(r);if(!m.has(k))m.set(k,[]);m.get(k).push(r)}return m};
const yearRange=rows=>{if(!rows.length)return "";const dates=rows.map(t=>t.date.slice(0,4)).sort();return dates[0]===dates.at(-1)?dates[0]:dates[0]+"–"+dates.at(-1)};
const shortPick=a=>a.type==="draft-pick"&&a.overall?"No. "+a.overall+" ("+a.draftYear+")":clean(cleanReaderAsset(assetLabel(a)));
const assetNames=t=>[...new Set(t.assets.map(shortPick).filter(Boolean))];
const teamNames=t=>t.teams.map(k=>displayTeam(k,t));
function assetQualifier(t){return assetNames(t).slice(0,2).join(" / ")}
function uniqueTradeTitles(trades){
 const out=new Map();
 for(const [heading,records] of group(trades,t=>clean(cleanReaderHeading(t.headline)))){
  if(records.length===1){out.set(records[0].id,heading);continue}
  for(const [date,sameDay] of group(records,t=>t.date)){
   for(const t of sameDay){
    let label=heading.replace(/\s*\(\d{4}\)$/,"")+" ("+formatDate(date)+")";
    if(sameDay.length>1)label+=": "+assetQualifier(t);
    out.set(t.id,label);
   }
  }
 }
 return out;
}
const pos={C:"center",L:"left wing",R:"right wing",D:"defenseman",G:"goaltender"};
function playerTitles(players,byPlayer){
 const out=new Map();
 for(const [name,same] of group(players,p=>p.name)){
  for(const p of same){
   let detail="";
   if(same.length>1){
    if(p.birthDate)detail=(pos[p.position]||"born")+" "+(pos[p.position]?"born ":"")+p.birthDate;
    else {
      const rows=byPlayer.get(p.id)||[];
      detail=[yearRange(rows),rows[0]&&displayTeam(rows[0].teams[0],rows[0])].filter(Boolean).join(", ");
    }
   }
   out.set(p.id,name+(detail?" ("+detail+")":"")+" NHL Trade History");
  }
 }
 return out;
}
export function enhanceNhlRoutes(routes,data){
 const tradeTitles=uniqueTradeTitles(data.active),players=playerTitles(data.playerRows,data.byPlayer);
 for(const route of routes){
  const p=route.props,rows=p.rows||[],n=p.total||rows.length,range=yearRange(p.kind==="team"?data.byTeam.get(p.team.slug)||[]:p.kind==="player"?data.byPlayer.get(p.player.id)||[]:p.kind==="pair"?p.pair.records||[]:rows);
  let title=p.title,description=p.description;
  if(p.kind==="trade"){
   const t=p.trade;title=tradeTitles.get(t.id);
   // Prefer short, editorial summaries; add concrete terms when the summary is sparse or runs long.
   const original=clean(cleanReaderCopy(t.summary));
   const date=formatDate(t.date),names=assetNames(t),clubs=teamNames(t);
   const lead=clubs.join(", ")+" NHL trade on "+date;
   const terms=names.length?": "+names.join(", "):"";
   const compact=lead+terms+". See trade grades and results.";
   description=original.length>=65&&original.length<=158?original:compact;
   // A short date/terms description avoids making an unrelated paragraph fragment the search snippet.
   if(description.length>158)description=lead+(names.length?": "+names.slice(0,2).join(", "):"")+".";
  } else if(p.kind==="player"){
   title=players.get(p.player.id);
   description="Explore "+p.player.name+"'s "+n+" NHL "+(n===1?"trade":"trades")+(range?" ("+range+")":"")+", teams, returns and grades.";
   const detail=title.match(/\((.*?)\) NHL Trade History$/)?.[1];
   if(detail)description="Explore NHL trade history for "+p.player.name+" ("+detail+"), "+n+" "+(n===1?"trade":"trades")+(range?" from "+range:"")+".";
  }else if(p.kind==="team"){
   description="Explore "+n+" "+p.team.name+" trades"+(range?" from "+range:"")+", including the players, draft picks and grades for every deal.";
  }else if(p.kind==="pair"){
   description="Explore "+n+" NHL "+(n===1?"trade":"trades")+" between "+displayTeam(p.pair.first)+" and "+displayTeam(p.pair.second)+(range?" ("+range+")":"")+", with team grades and outcomes.";
  }else if(p.kind==="players"){
   description="Browse "+data.playerRows.length.toLocaleString()+" NHL players by name and find their trade histories, teams and trade grades.";
  }else if(p.kind==="home"){
   title="NHL Trade Database, History and Grades";
   description="Explore "+data.active.length.toLocaleString()+" NHL trades, player and team histories, draft picks, trade grades and the biggest deals in hockey history.";
  }else if(p.kind==="list"&&n){
   description=title+": "+n.toLocaleString()+" NHL "+(n===1?"trade":"trades")+", with trade terms and team grades.";
  }
  if(p.page>1){
   title+=" – Page "+p.page;
   description="Page "+p.page+" of "+p.totalPages+". "+description;
   if(rows.length)description="Page "+p.page+" of "+p.totalPages+" of "+p.title+". Browse trades from "+yearRange(rows)+" and their grades.";
  }
  p.seoTitle=title;
  p.seoDescription=shorten(description);
 }
 // Make duplicated descriptions distinguishable using actual dates/terms. Never use IDs or fabricated details.
 for(const same of group(routes,r=>r.props.seoDescription).values()){
  if(same.length<2)continue;
  for(const r of same){
   const p=r.props;
   if(p.trade){
    const t=p.trade;
    p.seoDescription=shorten(formatDate(t.date)+": "+assetQualifier(t)+". "+teamNames(t).join(" / ")+". NHL trade grades and results.");
   }
  }
 }
 return routes;
}
export function nhlBreadcrumbs(p,path){
 const items=[{name:"NHL",path:"/nhl/"}];
 if(p.kind==="home")return items;
 const add=(name,path)=>items.push({name,path});
 if(p.kind==="trade")add("Trades","/nhl/trades/");
 if(p.kind==="team")add("Teams","/nhl/teams/");
 if(p.kind==="player"||p.kind==="players"&&p.page>1)add("Players","/nhl/players/");
 if(p.kind==="pair")add("Team-to-Team Trade History","/nhl/team-to-team-trade-history/");
 if(p.kind==="list"){
  if(path.startsWith("/nhl/trade-deadline/"))add("Trade Deadline History","/nhl/trade-deadline/");
  else if(path.startsWith("/nhl/browse-by-year/"))add("Browse by Year","/nhl/browse-by-year/");
  else if(path!=="/nhl/trades/"&&!path.startsWith("/nhl/trades/page/"))add("Trades","/nhl/trades/");
 }
 if(p.page>1&&p.basePath&&p.basePath!==items.at(-1).path)add(p.title,p.basePath);
 add(p.page>1?"Page "+p.page:p.trade?cleanReaderHeading(p.trade.headline):p.title,path);
 return items;
}
