import {draftEnabled,hasDraftFeature} from "../lib/draft/release-gate.mjs";
import {mergeDraftMasterRows,draftPlayersEnabled} from "../lib/draft/player-integration.js";
import nflTrades from "../data/nfl/trades.json";
import nflPlayers from "../data/nfl/players.json";
import nbaTrades from "../data/nba/trades.json";
import nbaPlayers from "../data/nba/players.json";
import nbaTeams from "../data/nba/teams.json";
import {getPublicTrades} from "../utils/publicRecords.js";
import {createPlayerSearchRows} from "../utils/playerDirectory.js";
import {getPublicTeamRouteSlugs,getTeamArchiveTrades,getTeamDisplayName,getTeamArchiveSourceSlugs,getTeamValueClassification} from "../utils/teamRegistry.js";
import {createNbaPlayerDirectoryRows} from "../lib/nba/player-directory.mjs";
import {isActiveNbaTrade} from "../lib/nba/archive-suppression.mjs";
import {buildNbaTeamDirectory} from "../lib/nba/team-directory.mjs";
import {buildPrivateQueryIndex} from "../lib/nba/build-private-query-index.mjs";
import {isNbaPublicFacing} from "../lib/nba/launch-controls.mjs";
import {isMlbPublicFacing} from "../lib/mlb/launch-controls.mjs";
import {isNhlVisible} from "../lib/nhl/launch-controls.mjs";
import {searchRows as nhlSearchRows} from "../lib/nhl/model.mjs";
import {playerCatalog,teamsByKey,teamCatalog} from "../lib/mlb/archive-data.mjs";
import {playerDisplayName,teamArchiveDisplayName} from "../lib/mlb/identity-display.mjs";
export const prerender=true;
const textAliases = v => Array.isArray(v) ? v.filter(x=>typeof x==="string" && x.trim()) : [];
const record=(league,type,name,slug,count,aliases=[])=>({league,type,name,slug,count,aliases:[...new Set(textAliases(aliases))]});
export async function GET(){
 const nflPublic=getPublicTrades(nflTrades);
 const nflAliasBySlug=new Map(nflPlayers.map(p=>[p.slug,p.aliases]));
 const groups={nfl:[
   ...createPlayerSearchRows(nflPlayers,nflTrades).map(p=>record("nfl","player",p.name,p.slug,p.tradeCount,nflAliasBySlug.get(p.slug))),
   ...getPublicTeamRouteSlugs(nflPublic).filter(s=>!/(error|quarantine)/i.test(getTeamValueClassification(s))).map(s=>record("nfl","team",getTeamDisplayName(s),s,getTeamArchiveTrades(nflPublic,s).length,getTeamArchiveSourceSlugs(s).map(getTeamDisplayName)))
 ]};
 if(isNbaPublicFacing()||draftPlayersEnabled){
   const playerById=new Map(nbaPlayers.map(p=>[p.id,p]));
   const teamsBySlug=new Map(nbaTeams.map(t=>[t.slug,t]));
   const idx=buildPrivateQueryIndex({players:nbaPlayers,trades:nbaTrades,teams:nbaTeams});
   const activeIds=new Set(nbaTrades.filter(isActiveNbaTrade).map(t=>t.id));
   const franchiseCount=new Map(buildNbaTeamDirectory({trades:nbaTrades,teams:nbaTeams}).map(t=>[t.slug,t.total]));
   groups.nba=[
    ...createNbaPlayerDirectoryRows({players:nbaPlayers,trades:nbaTrades,teams:nbaTeams}).map(p=>({...record("nba","player",p.name,p.slug,p.tradeCount,playerById.get(p.id)?.aliases),...(draftPlayersEnabled?{tradeIds:p.tradeIds}:{})})),
    ...idx.representedTeams.map(s=>{const t=teamsBySlug.get(s);return record("nba","team",t?.name||s.replaceAll("-"," "),s,franchiseCount.get(s)??(idx.indexes.tradeIdsByTeam[s]||[]).filter(id=>activeIds.has(id)).length,[t?.abbreviation,...textAliases(t?.historicalAliases)]);}).filter(r=>r.count>0)
   ];
 }
 if(isMlbPublicFacing()){
   groups.mlb=[
    ...playerCatalog.map(p=>record("mlb","player",playerDisplayName(p),p.slug,p.tradeIds.length,[p.name,...textAliases(p.aliases)])),
    ...[...teamsByKey].map(([s,rows])=>record("mlb","team",teamArchiveDisplayName(s),s,rows.length,[...textAliases(teamCatalog[s]?.sourceKeys),teamCatalog[s]?.label]))
   ];
 }
 if(isNhlVisible())groups.nhl=nhlSearchRows().filter(r=>r.type==="team"||r.type==="player");
 if(draftPlayersEnabled){groups.nfl=mergeDraftMasterRows("nfl",groups.nfl);groups.nba=mergeDraftMasterRows("nba",groups.nba||[]);if(groups.mlb)groups.mlb=mergeDraftMasterRows("mlb",groups.mlb);if(groups.nhl)groups.nhl=mergeDraftMasterRows("nhl",groups.nhl);}
 if(hasDraftFeature){
  const {gmIndex}=await import("../lib/gm/model.js");
  for(const l of ["nfl","nba","mlb","nhl"]){const q=gmIndex(l);groups[l]??=[];groups[l].push(...q.people.map(p=>({...record(l,"executive",p.name,p.id,p.trades),draftCount:p.picks,disambiguation:"Executive",grade:p.grade})))}
 }
 return new Response(JSON.stringify(groups),{headers:{"Content-Type":"application/json; charset=utf-8","X-Robots-Tag":"noindex"}});
}
