import { gradeOrder, model } from "./model.mjs";
import { blankUncompared, uncomparedCategory } from "../../utils/teamOutcomeStatus.mjs";
export function nhlTeamCard(team) {
  const rows=model.byTeam.get(team.slug)||[];
  const counts={total:rows.length,wins:0,losses:0,even:0,unknown:0,...blankUncompared()};
  for(const trade of rows) {
    const grades=trade.teams.map(k=>gradeOrder.indexOf(trade.grades?.[k]));
    if(grades.some(g=>g<0)) {counts.unknown++;counts[uncomparedCategory(trade)]++;continue;}
    const own=gradeOrder.indexOf(trade.grades[team.slug]);
    const best=Math.max(...trade.teams.filter(k=>k!==team.slug).map(k=>gradeOrder.indexOf(trade.grades[k])));
    counts[own>best?"wins":own<best?"losses":"even"]++;
  }
  const years=rows.map(t=>Number(t.date.slice(0,4))).filter(Boolean);
  return {...team,...counts,path:"/nhl/teams/"+team.slug+"/",yearRange:years.length?Math.min(...years)+"-"+Math.max(...years):"No dated trades"};
}
