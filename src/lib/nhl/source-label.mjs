import {teams} from "./model.mjs";
import {readerSourceLabel} from "../../utils/readerCopy.mjs";
const human=s=>String(s||"").replace(/[-_]+/g," ").trim();
const title=s=>human(s).replace(/\b\w/g,c=>c.toUpperCase());
const season=s=>/^\d{8}$/.test(s)?s.slice(0,4)+"–"+s.slice(6):s;
export function nhlSourceLabel(url){
 let u;try{u=new URL(url)}catch{return "Research source";}
 const host=u.hostname.replace(/^www\./,""),parts=u.pathname.split("/").filter(Boolean);
 if(host==="prosportstransactions.com"){
  const club=title(u.searchParams.get("Team")),offset=Number(u.searchParams.get("start")||0);
  return "Pro Sports Transactions"+(club?" – "+club+" trade records":" – Hockey trade records")+(Number.isInteger(offset)&&offset>0&&offset%25===0?", page "+(offset/25+1):"");
 }
 if(host==="github.com"&&u.pathname.includes("hockey-databank"))return "Hockey Databank historical statistics";
 if(host==="api-web.nhle.com"){
  if(parts[1]==="club-stats"){
   const club=teams.find(t=>t.abbreviation===parts[2]);
   const period=parts[4]==="3"?"playoff statistics":"regular-season statistics";
   return "NHL official "+period+" – "+(club?.name||parts[2])+", "+season(parts[3]);
  }
  if(parts[1]==="player")return "NHL official player statistics";
  return "NHL official statistics";
 }
 if(host==="nhl.com"){
  const news=parts.indexOf("news"),leaf=parts.at(-1);
  if(news>=0&&news<parts.length-1)return "NHL.com – "+human(leaf).replace(/\s+x?\d{5,}$/,"");
  if(parts.includes("draft"))return "NHL draft history";
  if(parts.includes("stats"))return "NHL statistics";
  return "NHL.com";
 }
 if(host==="records.nhl.com")return "NHL historical records"+(parts.includes("draft")?" – draft picks":"");
 const page=u.hash.match(/^#page=(\d+)$/)?.[1],leaf=parts.at(-1)||"";
 if(host==="media.d3.nhle.com"||host==="media.nhl.com")return "NHL official media guide or report"+(page?", page "+page:"");
 if(host==="library.sfo2.cdn.digitaloceanspaces.com")return "Historical hockey media guide"+(page?", page "+page:"");
 if(host==="hockeydraftcentral.com")return "Hockey Draft Central – draft and trade history";
 if(host==="theahl.com")return "AHL – "+human(leaf);
 return readerSourceLabel("",url);
}
