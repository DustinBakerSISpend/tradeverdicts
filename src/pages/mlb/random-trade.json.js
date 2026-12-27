import trades from "../../data/mlb/trades.json";
export const prerender = true;
export function GET() {
  return new Response(JSON.stringify(trades.filter(t => !t.duplicateOf).map(t => t.slug).filter(Boolean)), {
    headers: {"Content-Type":"application/json; charset=utf-8","X-Robots-Tag":"noindex"}
  });
}
