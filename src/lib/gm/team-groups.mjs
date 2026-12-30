import {summarizeGmPortfolio} from './attribution.mjs';

// A team profile rolls up only documented periods for that franchise.
// Keep actual event weights and source-checked title credit rather than averaging letter grades.
export function groupTeamExecutives(team,byTenure,league){
 const rows=(team.tenureIds||[]).map(id=>byTenure.get(id)).filter(Boolean)
  .sort((a,b)=>b.startYear-a.startYear||String(b.startDate||'').localeCompare(String(a.startDate||'')));
 const groups=new Map();
 for(const t of rows){
  if(!groups.has(t.personId))groups.set(t.personId,[]);
  groups.get(t.personId).push(t);
 }
 return [...groups].map(([personId,ts])=>{
   const trades=ts.flatMap(t=>t.tradeRows||[]),picks=ts.flatMap(t=>t.pickRows||[]),classes=ts.flatMap(t=>t.classRows||[]),titles=ts.flatMap(t=>t.titles||[]);
   const tradeComponents=trades.filter(t=>Number.isFinite(t.decisionScore??t.score)).map(t=>({score:t.decisionScore??t.score,weight:t.weight}));
   const draftComponents=classes.filter(c=>Number.isFinite(c.score)&&c.weight>0).map(c=>({score:c.score,weight:c.weight,ratio:c.ratio}));
   const latest=ts[0];
   const summary=summarizeGmPortfolio({trades,picks,classes,titles,tradeComponents,draftComponents},league);
   return {id:personId,personId,name:latest.personName,teamSlug:team.slug,teamName:team.name,
    tenureIds:ts.map(t=>t.id),latestTenureId:latest.id,
    href:ts.length===1?latest.href:team.href+personId+'/',...summary};
 });
}
