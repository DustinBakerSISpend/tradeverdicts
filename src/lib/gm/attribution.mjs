// Private historical attribution: use bounded date ranges, not guessed hire dates.
export const gradeBands=[['A+',97],['A',93],['A-',90],['B+',87],['B',83],['B-',80],['C+',77],['C',73],['C-',70],['D+',67],['D',63],['D-',60],['F',0]];
export const gradeOf=n=>Number.isFinite(n)?gradeBands.find(([,v])=>n>=v)?.[0]??null:null;
export const gradeMid={ 'A+':98.5,A:95,'A-':91.5,'B+':88.5,B:85,'B-':81.5,'C+':78.5,C:75,'C-':71.5,'D+':68.5,D:65,'D-':61.5,F:52 };
export const roundScore=n=>Number.isFinite(n)?Math.round(n*10)/10:null;
const nextDate=s=>{const n=new Date(s+'T00:00:00Z');n.setUTCDate(n.getUTCDate()+1);return n.toISOString().slice(0,10)};
const first=y=>String(y).padStart(4,'0')+'-01-01';
const last=y=>String(y).padStart(4,'0')+'-12-31';
const monthStart=s=>typeof s==='string'&&/^\d{4}-(0[1-9]|1[0-2])(?:-\d{2})?$/.test(s)?s.slice(0,7)+'-01':null;
const nextMonth=s=>{const n=new Date(s+'T00:00:00Z');n.setUTCMonth(n.getUTCMonth()+1);return n.toISOString().slice(0,10)};
const valid=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
export function tenureBounds(t){
 const sy=Number(t.startYear)||Number(t.startDate?.slice(0,4)),ey=Number(t.endYear)||Number(t.endDate?.slice(0,4));
 if(!sy)throw Error('Missing start year '+t.id);
 const sd=valid(t.startDate)&&t.startPrecision==='day'?t.startDate:null,ed=valid(t.endDate)&&t.endPrecision==='day'?t.endDate:null;
 const sm=t.startPrecision==='month'?monthStart(t.startDate):null,em=t.endPrecision==='month'?monthStart(t.endDate):null;
 const live=t.endPrecision==='ongoing';
 if(!ed&&!ey&&!live)throw Error('Missing end year '+t.id);
 const possibleStart=sd||sm||first(sy),safeStart=sd?nextDate(sd):sm?nextMonth(sm):first(sy+1);
 // A hire/fire day without verified time is treated as uncertain. EndDate exclusive.
 const possibleEnd=live?'9999-12-31':ed?nextDate(ed):em?nextMonth(em):first(ey+1);
 const safeEnd=live?'9999-12-31':ed||em||first(ey);
 if(possibleEnd<=possibleStart)throw Error('Reversed dates '+t.id);
 return {possibleStart,safeStart,possibleEnd,safeEnd};
}
export function decisionFor(tenures,team,dateRange,kind,override=null){
 if(dateRange?.exclusion)return {ids:[],reason:dateRange.exclusion};
 if(override){const selected=tenures.filter(t=>override.tenureIds?.includes(t.id)&&t.teamSlug===team);if(selected.length!==override.tenureIds?.length||!override.sources?.length)throw Error('Unsupported attribution override');return {ids:selected.map(t=>t.id),reason: selected.length>1?'shared-sourced':'sourced-exception'};}

 if(!dateRange||!valid(dateRange.start)||!valid(dateRange.end)||dateRange.end<dateRange.start)return {ids:[],reason:'date-unknown'};
 const eligible=tenures.filter(t=>t.teamSlug===team&&['primary','shared'].includes(t.authority)&&t[kind+'Authority']===true);
 const possible=eligible.filter(t=>dateRange.end>=t.bounds.possibleStart&&dateRange.start<t.bounds.possibleEnd);
 const guaranteed=possible.filter(t=>dateRange.start>=t.bounds.safeStart&&dateRange.end<t.bounds.safeEnd);
 // Known separate mandates may overlap; never resolve by picking the latest hire.
 const uniquePeople=new Set(possible.map(t=>t.personId));
 if(!possible.length)return {ids:[],reason:'authority-not-documented'};
 if(uniquePeople.size===1&&guaranteed.length===1)return {ids:[guaranteed[0].id],reason:'verified'};
 if(guaranteed.length===possible.length&&possible.length>1&&uniquePeople.size===possible.length&&possible.every(t=>t.authority==='shared'))return {ids:possible.map(t=>t.id),reason:'shared-sourced'};
 return {ids:[],reason:guaranteed.length?'overlapping-authority':'transition-date-uncertain'};
}
export function draftDateRange(league,edition,d,p,calendar){
 // A nonregular phase may be a different selection event than the named annual draft.
 const x=calendar[league]?.[edition];
 if(x){
   const excluded=x.excludeTeams?.[p.creditedTeamSlug||p.teamSlug];
   if(excluded)return {...x,exclusion:excluded.reason,source:excluded.source};
   if(p.phase&&p.phase!=='regular'){
     const phase=x.phases?.[p.phase];
     if(!phase)return null;
     const phaseRound=phase.rounds?.find(r=>Number(p.round)>=r.min&&Number(p.round)<=r.max&&p.round!=null);
     return phaseRound?{...phaseRound,source:phaseRound.source||phase.source,precision:phaseRound.precision||phase.precision}:phase;
   }
   const round=x.rounds?.find(r=>Number(p.round)>=r.min&&Number(p.round)<=r.max&&p.round!=null);
   return {...(round||x),source:round?.source||x.source,precision:round?.precision||x.precision};
 }
 if(p.phase&&p.phase!=='regular')return null;
 // Unknown specialty/early-league dates: broad safe window, never a fabricated calendar date.
 if(d.draftKind&&d.draftKind!=='regular')return null;
 const year=Number(d.year);
 if(!year)return null;
 return {start:league==='nfl'&&year<=1966?first(year-1):first(year),end:last(year),precision:'year'};
}
export function draftCapital(p,league='nfl'){
 if(Number.isFinite(p.capitalWeight)&&p.capitalWeight>0)return p.capitalWeight;
 const n=Number(p.pick);
 // These fallback curves represent diminishing slot value in each sport. The source-backed draft grades themselves are already slot-adjusted.
 if(league==='mlb')return n>0?1/Math.pow(1+(n-1)/30,1.3):.025;
 if(league==='nhl')return n>0?1/Math.pow(1+(n-1)/32,1.25):.04;
 return n>0?1/Math.sqrt(n):Math.max(.04,.18/Math.sqrt(Math.max(1,Number(p.round)||1)));
}
export function tradeImpact(t,league){if(league==='nhl')return t.blockbuster?12:t.notable?3:1;if(['landmark','blockbuster','franchise','marquee'].includes(t.tier))return 12;if(['major','significant','notable'].includes(t.tier))return 3;return 1;}
// Blend the amount invested with the amount of independently observed decisions.
// Both terms are fractional for shared authority, preserving total credit across executives.
export function gmDraftClassWeight(capital,decisionCount){return Number.isFinite(capital)&&Number.isFinite(decisionCount)&&capital>0&&decisionCount>0?Math.sqrt(capital*decisionCount):0;}
export function meanWeighted(rows){let a=0,b=0;for(const r of rows){if(Number.isFinite(r.score)&&r.weight>0){a+=r.score*r.weight;b+=r.weight}}return b?roundScore(a/b):null;}
export function overall(trade,draft){return Number.isFinite(trade)&&Number.isFinite(draft)?roundScore(.45*trade+.55*draft):null;}
// Preserve the original trade-side letter and number on its own page. For executive
// performance, 55% is that side's return and 45% is the margin versus other clubs;
// an even exchange anchors the comparative part at 80. A blowout matters more than
// a close loss. Incomplete comparisons use only the known grade and never invent a return.
export function tradeDecisionScore(t,team){
 const own=gradeMid[t.grades?.[team]];
 if(!Number.isFinite(own))return null;
 const others=[...new Set(t.teams||[])].filter(s=>s!==team).map(s=>gradeMid[t.grades?.[s]]);
 if(!others.length||others.some(g=>!Number.isFinite(g)))return own;
 const margin=own-others.reduce((s,g)=>s+g,0)/others.length;
 return .55*own+.45*Math.min(100,Math.max(0,80+2*margin));
}
export function compareTrade(t,team){const grades=t.teams.map(s=>gradeMid[t.grades?.[s]]);const own=gradeMid[t.grades?.[team]];if(!Number.isFinite(own)||grades.some(g=>!Number.isFinite(g))||grades.length<2)return null;const mx=Math.max(...grades);return own<mx?'loss':grades.filter(g=>g===mx).length>1?'tie':'win';}


// A long executive tenure should capture the aggregate return on draft capital,
 // not dilute an exceptional selection by treating every class as equal.
const nflReturnCurve=[[0,42],[.12,52],[.28,61],[.43,68],[.60,74],[.80,80],[1,84],[1.25,90],[1.5,93],[1.85,96],[2.25,98],[3.2,100]];
const nbaReturnCurve=[[0,38],[.08,50],[.2,59],[.35,65],[.5,70],[.65,75],[.82,79],[1,83],[1.2,87],[1.5,91],[1.8,94],[2.25,97],[3.25,99],[5,100]];
// Same NHL-specific return curve used by the audited pick and class dataset.
export function nhlReturnScore(r,p=1){
 const base=p<=5?51:p<=32?54:p<=64?59:p<=128?64:p<=192?69:73;
 const curve=[[0,base],[.15,Math.max(base+1,64)],[.30,Math.max(base+2,70)],[.55,Math.max(base+3,76)],[.80,81],[1,85],[1.25,89],[1.6,93],[2.1,96],[3,99],[5,100]];
 for(let i=1;i<curve.length;i++){const [a,b]=curve[i-1],[c,d]=curve[i];if(r<=c)return b+(d-b)*(Math.max(0,r)-a)/(c-a)}
 return 100;
}
export function nhlDraftSubset(rows,year){
 const eligible=rows.filter(x=>Number.isFinite(x.score)&&Number.isFinite(x.realized)&&Number.isFinite(x.expected)&&x.expected>0&&x.weight>0);
 if(!eligible.length)return {score:null,ratio:null,expected:0,realized:0};
 const expected=eligible.reduce((s,x)=>s+x.expected*(x.share??1),0),realized=eligible.reduce((s,x)=>s+x.realized*(x.share??1),0);
 const ratio=realized/expected,weighted=meanWeighted(eligible),age=Math.min(15,2026-year+.48);
 let score=.72*nhlReturnScore(ratio,Math.min(...eligible.map(x=>Number(x.pick)||999)))+.28*weighted;
 if(age<5){const evidence=Math.min(1,age/5+eligible.reduce((s,x)=>s+(x.games||0),0)/Math.max(160,40*eligible.length));score=82+(score-82)*evidence;if(age<2)score=Math.max(score,80)}
 if(Math.max(...eligible.map(x=>x.score))>=97&&ratio>=2.4)score=Math.max(score,97);
 const star=eligible.some(x=>x.score>=98&&x.games>=350&&x.realized/Math.max(.1,x.expected)>=2.5);
 if(star&&ratio>=1.8)score=Math.max(score,97);else if(star&&ratio>=1.5)score=Math.max(score,93);
 return {score:roundScore(Math.min(100,Math.max(0,score))),ratio:1+(ratio-1)*Math.min(1,age/5),expected,realized};
}
// Direct MLB class return uses the existing draft producer's class curve and age-specific
// expected values. The weighted individual grade remains a floor, and direct impact cannot
// exceed the strongest participating pick's own evidence-based grade. Pure trade-return and
// compensation picks never enter these rows. A prospect-only class has no return uplift.
export function mlbDraftSubset(rows){
 const eligible=rows.filter(x=>Number.isFinite(x.score)&&x.weight>0);
 const raw=meanWeighted(eligible);
 if(raw===null)return {score:null,ratio:null};
 if(eligible.some(x=>!Number.isFinite(x.realized)||!Number.isFinite(x.expected)||x.expected<=0))return {score:raw,ratio:null};
 const realized=eligible.reduce((s,x)=>s+x.realized*(x.share??1),0),expected=eligible.reduce((s,x)=>s+x.expected*(x.share??1),0);
 const ratio=realized/Math.max(.01,expected),direct=eligible.filter(x=>x.realized>0&&x.games>0);
 if(ratio<=1||!direct.length)return {score:raw,ratio};
 const curve=[[0,64],[.10,69],[.3,74],[.6,78],[1,84],[1.4,88],[2.2,92],[4,96]];
 let v=95;
 for(let i=1;i<curve.length;i++){const [a,b]=curve[i-1],[c,d]=curve[i];if(ratio<=c){v=Math.min(95,b+(d-b)*(ratio-a)/(c-a));break}}
 // Apply the draft producer's own early-career production caps to the uplift,
 // even if an editorial prospect grade is higher. No new arbitrary age bands.
 const directCeiling=x=>{
  if(!Number.isFinite(x.window))return Math.min(x.score,82);
  let cap=x.window<=4?(x.realized>=3?93:x.realized>=1?88:82):100;
  if(x.window<=6)cap=Math.min(cap,x.realized>=7?96:x.realized>=3?91:86);
  return Math.min(x.score,cap);
 };
 return {score:roundScore(Math.max(raw,Math.min(v,Math.max(...direct.map(directCeiling))))),ratio};
}
export function draftPortfolio(rows,league){
 if(!['nfl','nba','mlb','nhl'].includes(league))throw Error('No validated draft value curve for '+league);
 const raw=meanWeighted(rows);
 if(raw===null)return null;
 // MLB/NHL classes already incorporate sport-specific slot, career-stage and position expectations. Do not use NFL/NBA return curves.
 if(league==='mlb')return raw;
 const eligible=rows.filter(r=>Number.isFinite(r.ratio)&&r.ratio>=0&&r.weight>0);
 const total=rows.filter(r=>Number.isFinite(r.score)&&r.weight>0).reduce((s,r)=>s+r.weight,0);
 const supported=eligible.reduce((s,r)=>s+r.weight,0);
 if(!eligible.length||!total)return raw;
 const ratio=eligible.reduce((s,r)=>s+r.ratio*r.weight,0)/supported;
 if(league==='nhl'){const w=.5*supported/total;return roundScore((1-w)*raw+w*nhlReturnScore(ratio));}
 const curve=league==='nba'?nbaReturnCurve:nflReturnCurve;
 let v=100;
 for(let i=1;i<curve.length;i++){const [a,b]=curve[i-1],[c,d]=curve[i]; if(ratio<=c){v=b+(d-b)*(ratio-a)/(c-a);break}}
 const w=.5*supported/total;
 return roundScore((1-w)*raw+w*v);
}

export function eventDateRange(s){
 if(valid(s))return {start:s,end:s,precision:'day'};
 if(/^\d{4}-\d{2}$/.test(s)&&monthStart(s)){const start=monthStart(s),end=new Date(nextMonth(start)+'T00:00:00Z');end.setUTCDate(end.getUTCDate()-1);return {start,end:end.toISOString().slice(0,10),precision:'month'}}
 if(/^\d{4}$/.test(s))return {start:first(Number(s)),end:last(Number(s)),precision:'year'};
 return null;
}

export function summarizeGmPortfolio(o,league){
  const extension=league==='mlb'||league==='nhl';
  const ts=meanWeighted(o.tradeComponents),ds=draftPortfolio(o.draftComponents,league);
  const partialClasses=o.classes.filter(c=>c.completeCoverage===false).length,sourceCompleteClasses=o.classes.length-partialClasses;
  // One complete class must not stand in for an entire baseball executive career when the historical draft record is partial.
  const draftCoverageAdequate=!extension||partialClasses===0||sourceCompleteClasses/o.classes.length>=.6;
  const transactionScore=draftCoverageAdequate?overall(ts,ds):null;
  const titleCredit=o.titles.reduce((s,t)=>s+t.credit,0),titleBonus=Math.min(10,2.5*o.titles.reduce((s,t)=>s+t.bonusCredit,0)),score=transactionScore===null?null:roundScore(Math.min(100,transactionScore+titleBonus));
  const wl={win:0,loss:0,tie:0};let comparable=0;
  for(const t of o.trades)if(t.result){wl[t.result]++;comparable++}
  return {partialClasses,sourceCompleteClasses,draftCoverageAdequate,tradeScore:ts,tradeGrade:gradeOf(ts),draftScore:ds,draftGrade:gradeOf(ds),score,grade:gradeOf(score),transactionScore,titleCredit,titleBonus:roundScore(titleBonus),titles:o.titles,trades:o.trades.length,gradedTrades:o.tradeComponents.length,picks:o.picks.length,gradedPicks:o.picks.filter(p=>Number.isFinite(p.score)).length,classes:o.classes.length,fullClasses:o.classes.filter(c=>c.full).length,wins:wl.win,losses:wl.loss,ties:wl.tie,comparable,winPct:comparable?roundScore(100*(wl.win+.5*wl.tie)/comparable):null,rankEligible:o.tradeComponents.length>=15&&o.classes.filter(c=>c.full&&Number.isFinite(c.score)).length>=4&&score!==null};
 }

// Public reporting is not a completed trade and does not enter executive decision totals.
export function isCompletedGmTrade(t){return ![t?.auditMetadata?.transactionStatus,t?.auditMetadata?.reviewStatus,t?.transactionStatus,t?.gradeStatus,t?.status].some(v=>typeof v==='string'&&/^(?:reported-agreement|reported-only|rumored|agreed-not-final|proposed)$/i.test(v.trim()));}
