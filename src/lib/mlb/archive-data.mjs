import trades from '../../data/mlb/trades.json';
import players from '../../data/mlb/players.json';
import teams from '../../data/mlb/teams.json';
import catalog from '../../data/mlb/club-catalog.json';
import { dateDetails } from './search-model.mjs';
export const allTrades=trades;
export const tradeById=new Map(trades.map(t=>[t.id,t]));
export const activeTrades=trades.filter(t=>!t.duplicateOf);
export const teamCatalog=catalog;
export const currentTeams=teams;
export const playerCatalog=players;
export const gradeOrder=['F','D-','D','D+','C-','C','C+','B-','B','B+','A-','A','A+'];
export const currentKeys=new Set(teams.map(t=>t.slug));
export const tradePath=t=>'/mlb/trades/'+t.slug+'/';
export const teamPath=k=>'/mlb/teams/'+k+'/';
export const playerPath=k=>'/mlb/players/'+k+'/';
export const pairKey=(a,b)=>[a,b].sort().join('--');
export const pairPath=(a,b)=>'/mlb/team-to-team-trade-history/'+pairKey(a,b)+'/';
export const getYear=t=>Number((String(t.date||t.dateLabel||t.headline||'').match(/\b(?:18|19|20)\d{2}\b/)||[])[0])||0;
export const getDate=t=>dateDetails(t).display;
export const displayGrade=g=>gradeOrder.includes(g)?g:['N/A','NA','NOT_ASSESSABLE'].includes(String(g).toUpperCase())?'N/A':'Pending';
export const isFinalGrade=(t,k)=>gradeOrder.includes(t.grades?.[k]) && /^(FINAL_PRIVATE_DIRECT_PLAYING_RETURN|FINAL_TRANSACTION_VALUE)$/.test(t.gradeNotes?.[k]?.applicability||'') && !t.gradeNotes?.[k]?.hold;
export function gradeNote(t,k) {
 const g=displayGrade(t.grades?.[k]);const n=t.gradeNotes?.[k]||{};const a=String(n.applicability||'').toUpperCase();
 if((g==='Pending'||g==='N/A')&&n.parityEvidenceLimit)return ({"Financial and player value insufficiently documented": "Not enough financial or playing records to grade", "Transaction identity or admission under review": "Trade details under review", "Historical player evidence insufficient": "Historical playing records incomplete", "Conditional consideration not verified": "Conditional return unconfirmed", "Contract rights or identity disputed": "Contract rights or player identity disputed", "Administrative reversal or returned acquisition": "Deal reversed or acquisition returned"})[n.parityEvidenceLimit]||n.parityEvidenceLimit;
 if(g==='Pending')return 'Assessment pending';
 if(a==='FINAL_TRANSACTION_VALUE')return 'Documented trade value';
 if(a==='PROVISIONAL_TRANSACTION_VALUE')return 'Trade value';
 if(a==='PROVISIONAL_PARTIAL_TRANSACTION_VALUE')return 'Trade value';
 if(a==='PROVISIONAL_DOCUMENTED_PLAYER_RETURN')return 'Player value';
 if(a==='PROVISIONAL_TRADE_DAY')return 'Trade value';
 if(a==='PROVISIONAL_OPEN_RETURN')return 'Player value';
 if(g==='N/A')return a.includes('NONPLAYING')?'No player performance to grade':a.includes('ADMINISTRATIVE')?'Administrative or reversed transaction':a.includes('NO_ACQUIRED_PLAYING_SERVICE')?'No games with new team yet':a.includes('MINOR_SCOPE')?'Outside MLB grade coverage':'Not applicable';
 return 'Player value';
}
export const rawArchiveKey=(t,k)=>t.archiveTeams[t.teams.indexOf(k)]||k;
export const teamLabel=k=>catalog[k]?.label||teams.find(x=>x.slug===k)?.name||k.replaceAll('-',' ');
export const label=(t,k)=>t.labels?.[k]||teamLabel(rawArchiveKey(t,k));
export const compare=(a,b)=>(String(b.date||getYear(b))).localeCompare(String(a.date||getYear(a)))||String(a.id).localeCompare(String(b.id));
export const teamsByKey=new Map(),pairsByKey=new Map(),yearsByKey=new Map(),datesByDay=new Map();
for(const q of [...activeTrades].sort(compare)){
 const ks=[...new Set(q.archiveTeams||q.teams)];
 for(const k of ks){if(!teamsByKey.has(k))teamsByKey.set(k,[]);teamsByKey.get(k).push(q);}
 for(let i=0;i<ks.length;i++)for(let j=i+1;j<ks.length;j++){
  const k=pairKey(ks[i],ks[j]);if(!pairsByKey.has(k))pairsByKey.set(k,{keys:[ks[i],ks[j]],rows:[]});pairsByKey.get(k).rows.push(q);
 }
 const y=getYear(q);if(!yearsByKey.has(y))yearsByKey.set(y,[]);yearsByKey.get(y).push(q);
 const exactDate=dateDetails(q).exact;
 if(exactDate){
  const d=exactDate.slice(5);if(!datesByDay.has(d))datesByDay.set(d,[]);datesByDay.get(d).push(q);
 }
}
export const categoryLabel=k=>({mlb:'Current MLB franchise','defunct-major':'Defunct major-league franchises','negro-league':'Historic Negro leagues','international':'International professional clubs','independent':'Independent leagues','minor-and-historical':'Minor-league and historical clubs','historical-other':'Other historical clubs'}[catalog[k]?.category]||'Historical club');
const gradeStatusBlocksComparison=t=>t.canonicalAdmission===false||/NOT_ADMITTED|NEEDS_REVIEW|^PROPOSED$|^HELD$|HOLD_TRANSACTION|HELD_PRIVATE|UNRESOLVED/i.test(String(t.gradeStatus||''));
// Older RAP records store the explicit final decision in basis, not applicability.
const isArchiveFinalGrade=(t,k)=>{
 const n=t.gradeNotes?.[k]||{};
 return gradeOrder.includes(t.grades?.[k])&&!n.hold&&(
   ['FINAL_PRIVATE_DIRECT_PLAYING_RETURN','FINAL_TRANSACTION_VALUE'].includes(n.applicability)||
   (!n.applicability&&n.basis==='RAP_FINAL_PRIVATE_DIRECT_PLAYING_RETURN'&&t.gradeStatus==='FINAL_PRIVATE_DIRECT_PLAYING_RETURN'));
};
export function assessmentClass(t){
 const grades=t.teams.map(k=>displayGrade(t.grades?.[k]));
 if(grades.includes('Pending'))return 'pending';
 if(gradeStatusBlocksComparison(t))return 'review';
 if(grades.includes('N/A'))return 'notApplicable';
 return t.teams.every(k=>isArchiveFinalGrade(t,k))?'final':'provisional';
}
export function outcomes(k,rows){
 let wins=0,losses=0,even=0,notApplicable=0,pending=0,review=0,provisional=0;
 for(const t of rows){
  const rk=t.teams.find(x=>rawArchiveKey(t,x)===k);
  const category=assessmentClass(t);
  if(!rk||category==='review'){review++;continue;}
  if(category==='pending'){pending++;continue;}
  if(category==='notApplicable'){notApplicable++;continue;}
  const n=gradeOrder.indexOf(t.grades[rk]);
  const max=Math.max(...t.teams.filter(x=>x!==rk).map(x=>gradeOrder.indexOf(t.grades[x])));
  if(n>max)wins++;else if(n===max)even++;else losses++;
  if(category==='provisional')provisional++;
 }
 if(wins+losses+even+notApplicable+pending+review!==rows.length)throw new Error('MLB outcome accounting mismatch: '+k);
 return {total:rows.length,wins,losses,even,notApplicable,pending,review,provisional};
}
export function relatedTeams(k){return [...pairsByKey.values()].filter(p=>p.keys.includes(k)).map(p=>({key:p.keys.find(x=>x!==k),count:p.rows.length,href:pairPath(...p.keys)})).sort((a,b)=>b.count-a.count||teamLabel(a.key).localeCompare(teamLabel(b.key)));}
export function playerRows(p){return p.tradeIds.map(id=>tradeById.get(id)).filter(t=>t&&!t.duplicateOf).sort(compare);}


// Closely connected, canonical trades only: shared player identity first,
// then the same two franchises. Never select a duplicate or the current deal.
const playerBySlug=new Map(playerCatalog.map(p=>[p.slug,p]));
export function relatedTradeCards(q,limit=6){
 const found=new Map();
 const add=(t,player)=>{if(!t||t.duplicateOf||t.id===q.id)return;
  const v=found.get(t.id)||{trade:t,players:new Set(),samePair:false};
  if(player)v.players.add(player);
  else v.samePair=true;
  found.set(t.id,v);
 };
 for(const slug of new Set(q.assets.map(a=>a.playerSlug).filter(Boolean))){
  const p=playerBySlug.get(slug);
  if(p)for(const id of p.tradeIds)add(tradeById.get(id),p.name);
 }
 const keys=[...new Set(q.archiveTeams||q.teams)];
 for(let i=0;i<keys.length;i++)for(let j=i+1;j<keys.length;j++){
   for(const t of pairsByKey.get(pairKey(keys[i],keys[j]))?.rows||[])add(t,null);
 }
 const y=getYear(q);
 const nearest=t=>Math.abs((getYear(t)||y)-y);
 return [...found.values()].sort((a,b)=>b.players.size-a.players.size||Number(b.samePair)-Number(a.samePair)||nearest(a.trade)-nearest(b.trade)||compare(a.trade,b.trade)).slice(0,limit).map(x=>({trade:x.trade,players:[...x.players].slice(0,2),samePair:x.samePair}));
}
