import {model,teams,displayTeam,teamMap} from "./model.mjs";
import {enhanceNhlRoutes} from "./seo.mjs";
import {isNhlVisible} from "./launch-controls.mjs";
import {surnameSortedRows} from "../../utils/archiveDiscovery.mjs";
import {nhlDeadlineHistory} from "./deadline-history.mjs";
import nhlArticle from "../../data/editorial/biggest-nhl-trades-since-2000.json" with {type:"json"};
const PAGE_SIZE=100;
export function nhlRoutes(data=model){
 const routes=[];
 const add=(path,props)=>routes.push({params:{path:path||undefined},props});
 const list=(path,props,rows)=>{const totalPages=Math.max(1,Math.ceil(rows.length/PAGE_SIZE));for(let page=1;page<=totalPages;page++)add(page===1?path:path+"/page/"+page,{...props,rows:rows.slice((page-1)*PAGE_SIZE,page*PAGE_SIZE),total:rows.length,page,totalPages,basePath:"/nhl/"+path+"/"});};
 add("",{kind:"home",title:"NHL Trade Database",description:"Explore NHL trade history, team grades, player histories, and landmark hockey deals."});
 add("articles/"+nhlArticle.slug,{kind:"editorial",title:nhlArticle.title,description:nhlArticle.description,article:nhlArticle});
 add("teams",{kind:"teams",title:"NHL Teams",description:"Browse all NHL franchises and historical clubs."});add("other-clubs",{kind:"other-clubs",title:"Other Hockey Clubs",description:"Browse documented non-NHL clubs involved in NHL transactions."});
 for(const t of teams)list("teams/"+t.slug,{kind:"team",team:t,title:t.name+" Trade History",description:"Explore "+t.name+" trades and transaction history."},data.byTeam.get(t.slug)||[]);
 const browsePlayers=surnameSortedRows(data.playerRows);
 const playerPages=Math.max(1,Math.ceil(browsePlayers.length/120));for(let page=1;page<=playerPages;page++)add(page===1?"players":"players/page/"+page,{kind:"players",title:"NHL Players",description:"Browse NHL player trade histories.",playerRows:browsePlayers.slice((page-1)*120,page*120),page,totalPages:playerPages,basePath:"/nhl/players/"});
 for(const p of data.playerRows)list("players/"+p.slug,{kind:"player",player:p,title:p.name+" Trade History",description:"Explore "+p.name+"'s NHL trades and acquired returns."},data.byPlayer.get(p.id)||[]);
 list("trades",{kind:"list",title:"All NHL Trades",description:"Browse NHL trade history in reverse chronological order."},data.active);
 for(const t of data.active)add("trades/"+t.slug,{kind:"trade",trade:t,title:t.headline,description:t.summary});
 add("search",{kind:"search",title:"NHL Trade Search",description:"Search NHL players, teams and trades."});
 add("team-to-team-trade-history",{kind:"pair-search",title:"NHL Team-to-Team Trade History",description:"Compare the transaction history of two NHL franchises."});
 for(const p of data.pairRows)list("team-to-team-trade-history/"+p.key,{kind:"pair",pair:p,title:displayTeam(p.first)+" & "+displayTeam(p.second)+" Trade History",description:"All NHL trades between "+displayTeam(p.first)+" and "+displayTeam(p.second)+"."},p.records);
 add("browse-by-year",{kind:"years",title:"Browse NHL Trades by Year",description:"Explore NHL trades by calendar year."});
 for(const [year,rows] of data.byYear)list("browse-by-year/"+year,{kind:"list",title:year+" NHL Trades",description:"Browse NHL trades from "+year+"."},rows);
 for(const [path,title,description,rows] of [
  ["trades/most-lopsided","Most Lopsided NHL Trades","NHL deals with the largest documented differences in team grades.",data.lopsided],
  ["trades/disasters","Biggest NHL Trade Disasters","NHL trades with the weakest documented returns.",data.disasters],
  ["trades/blockbusters","NHL Blockbuster Trades","Notable NHL deals that changed franchises.",data.blockbusters],
 ])list(path,{kind:"list",title,description},rows);
 add("most-traded-players",{kind:"rankings",title:"Most Traded NHL Players",description:"Ranking NHL players by distinct transactions in which they directly changed hands."});
 add("on-this-day",{kind:"today",title:"On This Day in NHL Trade History",description:"Find NHL trades from today's month and day throughout hockey history."});
 add("random-trade",{kind:"random",title:"Random NHL Trade",description:"Discover a random NHL trade."});
 add("trade-deadline",{kind:"deadlines",title:"NHL Trade Deadline History",description:"Browse the NHL trade deadline by year from 1980 through 2026, with verified trades and team grades."});
 for(const d of nhlDeadlineHistory(data))list("trade-deadline/"+d.year,{kind:"list",title:d.year+" NHL Trade Deadline",description:"Explore NHL trades dated "+d.date+".",deadlineInfo:d},d.records);
 add("methodology",{kind:"methodology",title:"How NHL Trades Are Graded",description:"How TradeVerdicts documents and grades NHL trade outcomes."});
 return enhanceNhlRoutes(routes,data);
}
export const getNhlRoutes=()=>isNhlVisible()?nhlRoutes():[];
