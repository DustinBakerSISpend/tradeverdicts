import {cleanReaderCopy, cleanReaderHeading} from "../utils/readerCopy.mjs";
import tradesData from '../data/nfl/trades.json';
import { isPublicTrade } from '../utils/publicRecords.js';
import { resolveTeamLogo } from '../utils/teamLogos.mjs';

const rows = Array.isArray(tradesData) ? tradesData : tradesData.trades || [];

function normalize(value) {
  return String(value ?? '')
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/['']/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function getTradeDate(trade) {
  const direct = trade.date || trade.tradeDate || trade.transactionDate || trade.completedDate;
  if (direct) return String(direct);

  const slug = String(trade.slug ?? '');
  return slug.match(/(?:19|20)\d{2}-\d{2}-\d{2}/)?.[0] || slug.match(/(?:19|20)\d{2}/)?.[0] || '';
}

function formatTeamName(slug = "") {
  const value = String(slug ?? "").trim();
  if (!value) return "";

  const words = value.includes("-")
    ? value.split("-").filter(Boolean)
    : value.split(/\s+/).filter(Boolean);

  return words
    .map((word) => {
      if (word === "49ers") return "49ers";
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

function cleanTitleAsset(value) {
  return String(value ?? "")
    .replace(/\s*\([^)]*\)/g, "")
    .replace(/\s+/g, " ")
    .replace(/[,.]\s*$/g, "")
    .trim();
}

function isDraftPackage(value) {
  return /\b(round|pick|overall|draft|selection)\b/i.test(String(value ?? ""));
}

function getTeamList(trade) {
  const teams = trade.teams || trade.teamNames || trade.teamKeys || trade.participants || [];
  return Array.isArray(teams) ? teams : [];
}

function findTeamName(rawText, teamList) {
  const text = normalize(rawText);

  const candidates = teamList
    .map((team) => formatTeamName(team))
    .filter(Boolean)
    .map((full) => {
      const pieces = full.split(/\s+/).filter(Boolean);
      return {
        full,
        city: pieces.slice(0, -1).join(" "),
        nickname: pieces.at(-1) || full,
      };
    });

  for (const candidate of candidates) {
    const full = normalize(candidate.full);
    const city = normalize(candidate.city);
    const nickname = normalize(candidate.nickname);

    if (
      text === full ||
      text === city ||
      text === nickname ||
      full.includes(text) ||
      text.includes(full) ||
      (city && text.includes(city)) ||
      (nickname && text.includes(nickname))
    ) {
      return candidate.full;
    }
  }

  return cleanTitleAsset(rawText);
}

function inferTitleFromSummary(trade) {
  const summary = String(trade.summary || trade.description || trade.shortSummary || "").trim();
  if (!summary) return "";

  const teams = getTeamList(trade);
  const acquiredMatch = summary.match(/^(.+?)\s+acquired\s+(.+?)\s+from\s+(.+?)\s+for\s+(.+)$/i);

  if (acquiredMatch) {
    const acquirer = findTeamName(acquiredMatch[1], teams);
    const acquiredAsset = cleanTitleAsset(acquiredMatch[2]);
    const sourceTeam = findTeamName(acquiredMatch[3], teams);
    const sentAsset = cleanTitleAsset(acquiredMatch[4]);

    if (isDraftPackage(acquiredAsset) && sentAsset && !isDraftPackage(sentAsset)) {
      return sentAsset + " to " + sourceTeam;
    }

    if (acquiredAsset && !isDraftPackage(acquiredAsset)) {
      return acquiredAsset + " to " + acquirer;
    }

    if (sentAsset && !isDraftPackage(sentAsset)) {
      return sentAsset + " to " + sourceTeam;
    }
  }

  const tradedMatch = summary.match(/^(.+?)\s+traded\s+(.+?)\s+to\s+(.+?)\s+for\s+(.+)$/i);

  if (tradedMatch) {
    const movedAsset = cleanTitleAsset(tradedMatch[2]);
    const destination = findTeamName(tradedMatch[3], teams);

    if (movedAsset && !isDraftPackage(movedAsset)) {
      return movedAsset + " to " + destination;
    }
  }

  return "";
}

function getTitle(trade) {
  const directTitle = trade.title || trade.headline || trade.name;
  if (directTitle) return directTitle;

  const inferredTitle = inferTitleFromSummary(trade);
  if (inferredTitle) return inferredTitle;

  return String(trade.slug ?? "trade-verdict")
    .replace(/-/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function escapeRegExp(value) {
  return String(value ?? "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function titleCase(value) {
  return String(value ?? "")
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .replace(/\bAnd\b/g, "and")
    .replace(/\bFor\b/g, "for")
    .replace(/\bTo\b/g, "to");
}


function cleanSearchTitleFragment(value) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .replace(/\s+([.,;:])/g, "$1")
    .trim();
}

function getSearchSummaryText(trade) {
  const candidates = [
    trade.summary,
    trade.shortSummary,
    trade.description,
    trade.analysis,
    trade.primarySummary,
    trade.partnerSummary
  ];

  if (Array.isArray(trade.perspectives)) {
    trade.perspectives.forEach((perspective) => {
      candidates.push(
        perspective.primarySummary,
        perspective.partnerSummary,
        perspective.summary,
        perspective.analysis
      );
    });
  }

  return candidates
    .map(cleanSearchTitleFragment)
    .find((value) => value && value.length > 20) || "";
}

function fallbackSearchTitleFromSummary(trade) {
  const summary = getSearchSummaryText(trade);
  if (!summary) return "";

  const lead = cleanSearchTitleFragment(summary)
    .split(/\.\s+/)[0]
    .replace(/\.$/, "");

  const acquiredMatch = lead.match(/^(.+?)\s+acquired\s+(.+?)\s+from\s+(.+?)\s+for\s+(.+)$/i);
  if (acquiredMatch) {
    const [, team, incoming, partner, outgoing] = acquiredMatch;
    return `${cleanSearchTitleFragment(team)} acquired ${cleanSearchTitleFragment(incoming)} — ${cleanSearchTitleFragment(partner)} received ${cleanSearchTitleFragment(outgoing)}`;
  }

  const sentMatch = lead.match(/^(.+?)\s+sent\s+(.+?)\s+to\s+(.+?)\s+for\s+(.+)$/i);
  if (sentMatch) {
    const [, team, outgoing, partner, incoming] = sentMatch;
    return `${cleanSearchTitleFragment(team)} sent ${cleanSearchTitleFragment(outgoing)} to ${cleanSearchTitleFragment(partner)} — received ${cleanSearchTitleFragment(incoming)}`;
  }

  return lead;
}

function fallbackSearchTitleFromSlug(trade) {
  const slug = String(trade.slug ?? "").trim();
  if (!slug) return "NFL Trade Verdict";

  const dateYear = getTradeDate(trade).match(/(?:19|20)\d{2}/)?.[0];
  const slugYear = slug.match(/(?:19|20)\d{2}$/)?.[0];
  const year = dateYear || slugYear || "";

  let title = titleCase(slug.replace(/-/g, " "))
    .replace(/\s+(?:19|20)\d{2}$/i, "")
    .replace(/\s+/g, " ")
    .trim();

  const teamFields = [
    trade.sourceTeam,
    trade.primaryTeam,
    trade.partnerTeam,
    trade.team,
    trade.teamA,
    trade.teamB,
    trade.winningTeam,
    trade.losingTeam,
  ].filter(Boolean);

  teamFields.forEach((teamSlug) => {
    const teamName = formatTeamName(teamSlug);
    if (teamName) {
      title = title.replace(new RegExp(`\\s+${escapeRegExp(teamName)}$`, "i"), "").trim();
    }
  });

  return year ? `${title}, ${year}` : title;
}

function isLowValueSearchTitle(value) {
  const normalized = String(value ?? "").toLowerCase();

  return (
    !normalized ||
    normalized.startsWith("the countervalue") ||
    normalized.includes("standard database entry") ||
    normalized.includes("documented impact") ||
    normalized.includes("impact was real but not") ||
    normalized.includes("not franchise-shaping")
  );
}

function getSearchTitle(trade) {
  const title = getTitle(trade);
  return isLowValueSearchTitle(title) ? fallbackSearchTitleFromSlug(trade) : title;
}

function getMeta(trade) {
  const parts = [];
  const date = getTradeDate(trade);
  const verdict = trade.verdict || trade.result || trade.winner || trade.outcome;

  if (date) parts.push(date);
  if (verdict) parts.push(verdict);

  return parts.join(' · ') || 'NFL trade verdict';
}

function getSummary(trade) {
  return trade.summary || trade.description || trade.shortSummary || 'View the full trade verdict, assets, grades, and long-term outcome.';
}

function getSortDate(trade) {
  const parsed = Date.parse(getTradeDate(trade));
  if (!Number.isNaN(parsed)) return parsed;

  const year = getTradeDate(trade).match(/(?:19|20)\d{2}/)?.[0];
  return year ? Date.parse(`${year}-01-01`) : null;
}

function flattenSearchValue(value, depth = 0) {
  if (value == null || depth > 4) return "";

  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  if (Array.isArray(value)) {
    return value.map((item) => flattenSearchValue(item, depth + 1)).join(" ");
  }

  if (typeof value === "object") {
    return Object.entries(value)
      .map(([key, child]) => key + " " + flattenSearchValue(child, depth + 1))
      .join(" ");
  }

  return "";
}

function compactSearchText(trade) {
  const assetText = flattenSearchValue(trade.assetsReceived || trade.assets || trade.assetsSent || trade.tradeAssets);
  const teamText = [
    ...(Array.isArray(trade.teams) ? trade.teams : []),
    trade.teamA,
    trade.teamB,
    trade.winningTeam,
    trade.losingTeam,
  ].filter(Boolean).join(" ");

  return normalize([
    trade.slug,
    trade.id,
    trade.canonicalTradeSlug,
    trade.title,
    getSearchTitle(trade),
    getSearchSummaryText(trade) || getSummary(trade),
    trade.partnerSummary,
    trade.verdict,
    trade.winner,
    trade.tier,
    trade.confidence,
    getTradeDate(trade),
    teamText,
    assetText,
  ].filter(Boolean).join(" "));
}

const publicTrades = rows.filter(isPublicTrade);

const searchIndex = publicTrades.map((trade) => ({
  teams: getTeamList(trade),
  teamLogos: (Array.isArray(trade.teams) ? trade.teams : []).flatMap(teamSlug => {
    const src = resolveTeamLogo({ league: "nfl", teamSlug, season: trade.season });
    return src ? [{ teamSlug, src, name: formatTeamName(teamSlug) }] : [];
  }),
  slug: trade.slug,
  title: getSearchTitle(trade),
  meta: getMeta(trade),
  summary: getSummary(trade),
  date: getTradeDate(trade),
  sortDate: getSortDate(trade),
  tier: String(trade.tier || ""),
  confidence: String(trade.confidence || ""),
  searchText: compactSearchText(trade),
}));


export const prerender = true;
export function GET() {
  const rows = searchIndex.map(row => ({
    ...row,
    title: cleanReaderHeading(row.title),
    summary: cleanReaderCopy(row.summary),
  }));
  return new Response(JSON.stringify(rows), {headers: {"Content-Type":"application/json; charset=utf-8","X-Robots-Tag":"noindex","Cache-Control":"public, max-age=3600"}});
}
