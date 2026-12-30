import {mergeDraftDirectoryRows} from "../../lib/draft/player-integration.js";
import players from "../../data/nfl/players.json";
import trades from "../../data/nfl/trades.json";
import {
  createPlayerSearchRows,
} from "../../utils/playerDirectory.js";

export const prerender = true;

export function GET() {
  const rows = mergeDraftDirectoryRows("nfl",createPlayerSearchRows(players, trades));

  return new Response(JSON.stringify(rows), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
