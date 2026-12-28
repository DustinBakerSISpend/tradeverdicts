import deadlines from "../../data/nhl/deadline-dates.json" with {type:"json"};
import {model,teamMap} from "./model.mjs";
// Calendar-date archive: NHL's official deadline dates, matched to the verified TradeVerdicts archive.
// A season's official total can differ because of report dates, separate trade legs or incomplete historical coverage.
export function nhlDeadlineHistory(data=model){
 const byDate=new Map();
 for(const t of data.active){
  if(t.datePrecision!=="day"||t.rescinded||t.status!=="verified"||t.teams.some(k=>teamMap.get(k)?.category==="other-club"))continue;
  if(!byDate.has(t.date))byDate.set(t.date,[]);
  byDate.get(t.date).push(t);
 }
 return deadlines.seasons.slice().reverse().map(s=>({...s,records:byDate.get(s.date)||[],source:s.year===2026?deadlines.source2026:deadlines.source}));
}
export const deadlineSources={historical:deadlines.source,latest:deadlines.source2026};
