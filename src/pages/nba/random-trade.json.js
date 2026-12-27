import trades from "../../data/nba/trades.json";
import { isActiveNbaTrade } from "../../lib/nba/archive-suppression.mjs";
export const prerender = true;
export function GET() {
  return new Response(JSON.stringify(trades.filter(isActiveNbaTrade).map(t => t.slug).filter(Boolean)), {
    headers: {"Content-Type":"application/json; charset=utf-8","X-Robots-Tag":"noindex"}
  });
}
