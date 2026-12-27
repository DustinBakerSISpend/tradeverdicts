import {activeTrades,playerCatalog,compare,getYear,playerPath} from "./archive-data.mjs";
import {playerDisplayName} from "./identity-display.mjs";
const validTypes=new Set(["player","documented_player","secondary_documented_player","documented_player_rights"]);
const players=new Map(playerCatalog.map(p=>[p.slug,p]));
const groups=new Map();
for(const trade of activeTrades){
 if(trade.privateCoverageCategory!=="mlb-to-mlb")continue;
 for(const asset of trade.assets){
  if(!validTypes.has(asset.type)||!asset.fromTeam||!asset.toTeam||!players.has(asset.playerSlug))continue;
  const list=groups.get(asset.playerSlug)||new Map();
  list.set(trade.id,trade);groups.set(asset.playerSlug,list);
 }
}
const sorted=[...groups].map(([slug,group])=>{
 const player=players.get(slug),trades=[...group.values()].sort(compare);
 const years=trades.map(getYear).filter(Boolean);
 return {slug,key:player.id,name:playerDisplayName(player),path:playerPath(slug),count:trades.length,trades,firstYear:years.length?Math.min(...years):null,lastYear:years.length?Math.max(...years):null};
}).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
let rank=0,previous=-1;
export const directTradeRankings=sorted.map((r,i)=>{if(r.count!==previous){rank=i+1;previous=r.count;}return {...r,rank};});
