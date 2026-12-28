import {cleanReaderCopy, cleanReaderHeading} from "../../../utils/readerCopy.mjs";
import { isActiveNbaTrade } from "../../../lib/nba/archive-suppression.mjs";
import logoLaunchLedger from "../../../data/nba/launch-eligibility.json";
import { isNbaPublicFacing } from "../../../lib/nba/launch-controls.mjs";
import { resolveTeamLogo, teamLogoRegistry, getTeamLogoSeason } from "../../../utils/teamLogos.mjs";
import tradesData from "../../../data/nba/trades.json";

const rows = (Array.isArray(tradesData)
  ? tradesData
  : tradesData?.trades || []).filter(isActiveNbaTrade);

function clean(value = "") {
  return String(value ?? "").replace(/\s+/gu, " ").trim();
}

function normalize(value = "") {
  return clean(value)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/gu, "")
    .replace(/[’']/gu, "")
    .replace(/[^a-z0-9]+/gu, " ")
    .replace(/\s+/gu, " ")
    .trim();
}

function flattenSearchValue(value, depth = 0) {
  if (value == null || depth > 5) return "";

  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return String(value);
  }

  if (Array.isArray(value)) {
    return value
      .map((item) => flattenSearchValue(item, depth + 1))
      .join(" ");
  }

  if (typeof value === "object") {
    return Object.entries(value)
      .map(
        ([key, child]) =>
          `${key} ${flattenSearchValue(child, depth + 1)}`,
      )
      .join(" ");
  }

  return "";
}

function getTradeDate(trade) {
  const direct =
    trade?.tradeDate ||
    trade?.date ||
    trade?.transactionDate ||
    trade?.completedDate;

  if (direct) return clean(direct);

  const slug = clean(trade?.slug);

  return (
    slug.match(/(?:19|20)\d{2}-\d{2}-\d{2}/u)?.[0] ||
    slug.match(/(?:19|20)\d{2}/u)?.[0] ||
    ""
  );
}

function titleCase(value = "") {
  return clean(value)
    .replace(/[-_]+/gu, " ")
    .replace(/\b\w/gu, (letter) => letter.toUpperCase())
    .replace(/\bAnd\b/gu, "and")
    .replace(/\bFor\b/gu, "for")
    .replace(/\bTo\b/gu, "to");
}

function getSummary(trade) {
  const candidates = [
    trade?.summary,
    trade?.shortSummary,
    trade?.description,
    trade?.primarySummary,
    trade?.partnerSummary,
    trade?.analysis,
  ];

  if (Array.isArray(trade?.perspectives)) {
    for (const perspective of trade.perspectives) {
      candidates.push(
        perspective?.primarySummary,
        perspective?.partnerSummary,
        perspective?.summary,
        perspective?.analysis,
      );
    }
  }

  return (
    candidates
      .map(clean)
      .find((value) => value.length > 0) ||
    "Open the complete NBA trade record for assets, grades, and long-term outcome."
  );
}

function getTitle(trade) {
  const direct = clean(
    trade?.displayTitle ||
      trade?.title ||
      trade?.headline ||
      trade?.name,
  );

  if (direct) return direct;

  const summary = getSummary(trade);
  const firstSentence = clean(summary.split(/\.\s+/u)[0]);

  if (
    firstSentence &&
    !firstSentence.startsWith("Open the complete NBA trade record")
  ) {
    return firstSentence.length > 110
      ? `${firstSentence.slice(0, 107).replace(/[\s,;:]+$/u, "")}...`
      : firstSentence;
  }

  return titleCase(trade?.slug || "NBA trade verdict");
}

function getVerdict(trade) {
  return clean(
    trade?.displayVerdict ||
      trade?.verdict ||
      trade?.result ||
      trade?.winner ||
      trade?.outcome ||
      "Open verdict",
  );
}

function getSortDate(trade) {
  const date = getTradeDate(trade);
  const parsed = Date.parse(date);

  if (!Number.isNaN(parsed)) return parsed;

  const year = date.match(/(?:19|20)\d{2}/u)?.[0];
  return year ? Date.parse(`${year}-01-01`) : null;
}

function getTeamText(trade) {
  const values = [
    ...(Array.isArray(trade?.teams) ? trade.teams : []),
    ...(Array.isArray(trade?.teamNames) ? trade.teamNames : []),
    trade?.team,
    trade?.teamA,
    trade?.teamB,
    trade?.sourceTeam,
    trade?.primaryTeam,
    trade?.partnerTeam,
    trade?.winningTeam,
    trade?.losingTeam,
  ].filter(Boolean);

  return values.join(" ");
}

const searchIndex = rows
  .map((trade) => {
    const slug = clean(trade?.slug);
    const date = getTradeDate(trade);
    const title = getTitle(trade);
    const summary = getSummary(trade);
    const verdict = getVerdict(trade);

    return {
      slug,
      teamLogos: isNbaPublicFacing() && Object.hasOwn(logoLaunchLedger.tradeRoutes, slug) ? [...new Set(Array.isArray(trade.teams) ? trade.teams : [])].flatMap(teamSlug => {
        const src = resolveTeamLogo({ league: "nba", teamSlug, season: getTeamLogoSeason(trade) });
        return src ? [{ teamSlug, src, name: teamLogoRegistry.nba[teamSlug].name }] : [];
      }) : [],
      title,
      summary,
      verdict,
      date,
      sortDate: getSortDate(trade),
      tier: clean(trade?.tier),
      confidence: clean(trade?.confidence),
      searchText: normalize(
        [
          slug,
          trade?.id,
          trade?.canonicalTradeSlug,
          title,
          summary,
          verdict,
          date,
          getTeamText(trade),
          flattenSearchValue(trade?.assetsReceived),
          flattenSearchValue(trade?.assets),
          flattenSearchValue(trade?.assetsSent),
          flattenSearchValue(trade?.tradeAssets),
          flattenSearchValue(trade?.grades),
          flattenSearchValue(trade?.assetLedger),
          ...Object.values(trade?.perspectives || {}).flatMap(p => [p?.summary, p?.primarySummary, p?.partnerSummary]).filter(Boolean),
        ]
          .filter(Boolean)
          .join(" "),
      ),
    };
  })
  .filter((item) => item.slug);


export const prerender = true;
export function GET() {
  const rows = searchIndex.map(row => ({
    ...row,
    title: cleanReaderHeading(row.title),
    summary: cleanReaderCopy(row.summary),
  }));
  return new Response(JSON.stringify(rows), {headers: {"Content-Type":"application/json; charset=utf-8","X-Robots-Tag":"noindex","Cache-Control":"public, max-age=3600"}});
}
