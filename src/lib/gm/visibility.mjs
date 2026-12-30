import {groupTeamExecutives} from './team-groups.mjs';
// Presentation only: preserve the historical research ledger in the source JSON.
// Blank records are not discoverable profiles or candidates for rankings.
export const gmTenureHasEvidence = t =>
  Number(t.trades) > 0 || Number(t.picks) > 0 ||
  Boolean(t.grade || t.tradeGrade || t.draftGrade);

export function visibleGmIndex(raw) {
  const tenures = raw.tenures.filter(gmTenureHasEvidence);
  const ids = new Set(tenures.map(t => t.id));
  const keep = list => (list || []).filter(id => ids.has(id));
  const people = raw.people.map(p => ({...p, tenureIds: keep(p.tenureIds)})).filter(p => p.tenureIds.length);
  const personIds = new Set(people.map(p => p.id));
  const byTenure = new Map(tenures.map(t=>[t.id,t]));
  const teams = raw.teams.map(t => {const team={...t,tenureIds:keep(t.tenureIds)}; return {...team,executives:groupTeamExecutives(team,byTenure,raw.league)};});
  const links = obj => Object.fromEntries(Object.entries(obj || {}).map(([k,v])=>[k,keep(v)]).filter(([,v])=>v.length));
  const byTrade = Object.fromEntries(Object.entries(raw.byTrade || {}).map(([slug,sides])=>[slug,links(sides)]).filter(([,sides])=>Object.keys(sides).length));
  return {...raw,tenures,people,teams,ranking:raw.ranking.filter(p=>personIds.has(p)),byTrade,byPick:links(raw.byPick),byClass:links(raw.byClass)};
}
