import trades from '../../data/mlb/trades.json';
import players from '../../data/mlb/players.json';
import teams from '../../data/mlb/teams.json';
import catalog from '../../data/mlb/club-catalog.json';
import logos from '../../data/mlb/team-logos.json';
import { mlbTeamBadge } from '../../lib/mlb/build-homepage-model.mjs';
import { buildSearchIndex, packIndex } from '../../lib/mlb/search-model.mjs';
export const prerender = true;
export function GET() {
  const rows=buildSearchIndex(trades,players,teams,catalog,logos,{badge:mlbTeamBadge});
  return new Response(JSON.stringify(packIndex(rows)),{
    headers:{'Content-Type':'application/json; charset=utf-8','X-Robots-Tag':'noindex, nofollow'}
  });
}
