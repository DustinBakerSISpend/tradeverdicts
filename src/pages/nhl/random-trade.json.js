import { isNhlVisible } from "../../lib/nhl/launch-controls.mjs";
import { model } from "../../lib/nhl/model.mjs";
export const prerender = true;
export function GET() {
  return new Response(JSON.stringify(isNhlVisible() ? model.active.map(t=>t.slug).filter(Boolean) : []), {
    headers: {"Content-Type":"application/json; charset=utf-8","X-Robots-Tag":"noindex"}
  });
}
