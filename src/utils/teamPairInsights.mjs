import {gradeValue} from "./teamStats.js";
export function getPairGradeInsights(trades,teamA,teamB){
 let a=0,b=0,even=0,ungraded=0;const ranked=[];
 for(const trade of trades){
  const first=gradeValue(trade.grades?.[teamA]),second=gradeValue(trade.grades?.[teamB]);
  if(first===null||second===null){ungraded++;continue}
  const gap=first-second;
  if(gap>0)a++;else if(gap<0)b++;else even++;
  if(gap!==0&&trade.slug)ranked.push({trade,gap});
 }
 const order=(x,y)=>Math.abs(y.gap)-Math.abs(x.gap)||String(y.trade.tradeDate).localeCompare(String(x.trade.tradeDate))||String(x.trade.slug).localeCompare(String(y.trade.slug));
 const strongestA=ranked.filter(x=>x.gap>0).sort(order)[0]||null;
 const strongestB=ranked.filter(x=>x.gap<0).sort(order)[0]||null;
 return {a,b,even,ungraded,compared:a+b+even,strongestA,strongestB};
}
