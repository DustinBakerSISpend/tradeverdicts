const normalize = value => String(value ?? "").normalize("NFKD").replace(/\p{Diacritic}/gu,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const sourceByPlayerAndDate = {
  "karl-anthony-towns:2024-10-02":"https://www.nba.com/news/karl-anthony-towns-trade-knicks-timberwolves",
  "kawhi-leonard:2011-06-23":"https://www.nba.com/pacers/news/pacers_acquire_george_hill_110624.html",
  "kawhi-leonard:2018-07-18":"https://www.nba.com/news/report-san-antonio-spurs-toronto-raptors-engaged-serious-talks-kawhi-leonard",
  "kawhi-leonard:2026-09-14":"https://www.nba.com/news/raptors-clippers-kawhi-leonard-trade",
};
export function buildNbaPlayerArchiveEvidence({model,player,profile,trades,teams,ledger}){
 if(!model||!player||!profile||player.nonPlayerAsset===true||normalize(profile.name)!==normalize(model.name))return null;
 const byId=new Map(trades.map(t=>[t.id,t])),teamNames=new Map(teams.map(t=>[t.slug,t.name]));
 const names=new Set([profile.name,player.name,player.fullName,player.displayName,...(player.aliases||[])].map(normalize).filter(Boolean));
 const direct=[],draftRelated=[],other=[];
 const match=a=>a.playerId===player.id||(a.playerIds||[]).includes(player.id)||[a.playerName,a.displayText,a.asset].some(x=>names.has(normalize(x)));
 for(const link of model.links.filter(x=>x.relation==="trade_detail")){
  const t=byId.get(link.entityId);
  if(!t){other.push({path:link.path});continue;}
  const assets=Object.values(t.assetsReceived||{}).flat();
  const resolved=a=>a.fromTeam&&a.toTeam&&a.fromTeam!==a.toTeam&&t.teams.includes(a.fromTeam)&&t.teams.includes(a.toTeam)&&a.routingStatus==="resolved";
  const hits=assets.filter(a=>a.type==="player"&&match(a)&&resolved(a));
  const edges=[...new Map(hits.map(a=>[a.fromTeam+"|"+a.toTeam,a])).values()];
  const source=sourceByPlayerAndDate[profile.slug+":"+t.tradeDate];
  if(edges.length===1){const a=edges[0];direct.push({path:link.path,date:t.tradeDate,from:teamNames.get(a.fromTeam)||a.fromTeam,to:teamNames.get(a.toTeam)||a.toTeam,quality:ledger.tradeRoutes[t.slug]?.indexEligible===true&&ledger.tradeRoutes[t.slug]?.publicationReady===true,source});continue;}
  if(edges.length>1){other.push({path:link.path});continue;}
  const rights=assets.filter(a=>a.type==="draft_rights"&&match(a)&&resolved(a));
  const rightsEdges=[...new Map(rights.map(a=>[a.fromTeam+"|"+a.toTeam,a])).values()];
  if(rightsEdges.length===1){const a=rightsEdges[0];draftRelated.push({path:link.path,date:t.tradeDate,from:teamNames.get(a.fromTeam)||a.fromTeam,to:teamNames.get(a.toTeam)||a.toTeam,kind:"Draft rights transfer",source});continue;}
  const related=assets.some(a=>a.type!=="player"&&(a.playerId===player.id||(a.playerIds||[]).includes(player.id)||[a.playerName,a.becamePlayerName,a.draftOutcomePlayerName,a.displayText,a.asset].some(x=>names.has(normalize(x)))))||(player.relationshipReferences||[]).some(x=>x.canonicalTradeId===t.id&&["draft_outcome","draft_rights"].includes(x.referenceType));
  if(related)draftRelated.push({path:link.path,date:t.tradeDate,kind:"Draft-related trade record",source});
  else other.push({path:link.path,date:t.tradeDate});
 }
 const order=(a,b)=>String(b.date||"").localeCompare(String(a.date||""))||a.path.localeCompare(b.path);
 return {direct:direct.sort(order),draftRelated:draftRelated.sort(order),other:other.sort(order)};
}
