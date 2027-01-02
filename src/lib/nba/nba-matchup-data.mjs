import { isActiveNbaTrade } from "../../lib/nba/archive-suppression.mjs";
import logoLaunchLedger from "../../data/nba/launch-eligibility.json" with {type:"json"};
import { resolveTeamLogo } from "../../utils/teamLogos.mjs";
import { isNbaPublicFacing } from "../../lib/nba/launch-controls.mjs";
const logoYear = new Date().getUTCFullYear();
const hasCurrentLogo = teamSlug => isNbaPublicFacing() && Boolean(resolveTeamLogo({ league: "nba", teamSlug, season: logoYear }));

import trades from "../../data/nba/trades.json" with {type:"json"};
import teams from "../../data/nba/teams.json" with {type:"json"};
import players from "../../data/nba/players.json" with {type:"json"};
import { buildPrivateRouteModels } from "../../lib/nba/build-private-route-models.mjs";
import { buildPrivateTradeDetailView } from "../../lib/nba/build-private-trade-detail-view.mjs";
import { getTeamLogoSeason } from "../../utils/teamLogos.mjs";
import { getPairGradeInsights } from "../../utils/teamPairInsights.mjs";

// Reuse the same public-facing detail projection as NBA trade pages. Archive
// trades remain noindex; no route, publication, ad or launch eligibility changes.
const publicDetailById = isNbaPublicFacing()
  ? new Map(buildPrivateRouteModels({ trades, players, teams }).models
      .filter((model) => model.routeType === "trade_detail" &&
        model.privacy?.publishStatus === "public" &&
        model.privacy?.routeCreated === true)
      .map((model) => [model.entityId, model]))
  : new Map();
const matchupViews = new Map();
const matchupViewFor = (trade) => {
  if (!matchupViews.has(trade.id)) {
    const model = publicDetailById.get(trade.id);
    const view = model ? buildPrivateTradeDetailView({ trade, model }) : null;
    const useTradeLogos = Boolean(model?.privacy?.indexEligible &&
      model?.privacy?.publicationReady && Object.hasOwn(logoLaunchLedger.tradeRoutes, trade.slug));
    const season = getTeamLogoSeason(trade);
    const teamLogo = (slug) => useTradeLogos && trade.teams.includes(slug) &&
      Boolean(resolveTeamLogo({ league: "nba", teamSlug: slug, season }));
    matchupViews.set(trade.id, view?.available ? {
      teams: view.teamCards.map((team) => ({
        slug: team.slug, name: team.name, logo: teamLogo(team.slug),
        assets: team.assets.map((asset) => ({
          type: asset.type,
          label: asset.parts.map((part) => part.value).join(""),
        })),
      })),
      grades: view.gradePanels.map((grade) => {
        const team = view.teamCards.find((item) => item.path === grade.path && item.name === grade.name);
        return { name: grade.name, grade: grade.grade, subtitle: grade.subtitle,
          slug: team?.slug, logo: Boolean(team && teamLogo(team.slug)) };
      }),
      season,
      gradeNote: view.gradeCoverageNote,
      verdict: view.verdict,
    } : null);
  }
  return matchupViews.get(trade.id);
};

const clean = (value = "") => String(value ?? "").trim();
const unique = (values) => [...new Set(values.filter(Boolean))];
const formatDate = (value = "") => {
  const raw = clean(value);
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(raw)) return raw || "Date unavailable";

  const [year, month, day] = raw.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
};
const trimSummary = (value = "", length = 240) => {
  const text = clean(value).replace(/\s+/gu, " ");
  return text.length > length
    ? `${text.slice(0, length - 1).trimEnd()}...`
    : text;
};

const teamBySlug = new Map(
  teams.map((team) => [clean(team?.slug), team]),
);
export const activeTeams = teams
  .filter((team) => team?.active === true && clean(team?.slug))
  .map((team) => ({
    slug: clean(team.slug),
    name: clean(team.name),
    abbreviation: clean(team.abbreviation),
  }))
  .sort((left, right) => left.name.localeCompare(right.name, "en"));
const activeTeamSlugs = new Set(activeTeams.map((team) => team.slug));
const activeNameBySlug = new Map(
  activeTeams.map((team) => [team.slug, team.name]),
);

const normalizeToCurrentFranchise = (slug) => {
  const cleanSlug = clean(slug);
  const team = teamBySlug.get(cleanSlug);

  if (!team) return "";
  if (team.active === true && activeTeamSlugs.has(cleanSlug)) {
    return cleanSlug;
  }

  const lineageTeam = clean(team.lineageTeam);
  return activeTeamSlugs.has(lineageTeam) ? lineageTeam : "";
};

const pairsByKey = new Map();

for (const trade of trades.filter(isActiveNbaTrade)) {
  const normalizedTeams = unique(
    (Array.isArray(trade?.teams) ? trade.teams : [])
      .map(normalizeToCurrentFranchise),
  ).sort((left, right) => left.localeCompare(right, "en"));

  for (let left = 0; left < normalizedTeams.length; left += 1) {
    for (
      let right = left + 1;
      right < normalizedTeams.length;
      right += 1
    ) {
      const first = normalizedTeams[left];
      const second = normalizedTeams[right];
      const key = `${first}::${second}`;
      const pair = pairsByKey.get(key) ?? {
        key,
        first,
        second,
        firstName: activeNameBySlug.get(first) ?? first,
        secondName: activeNameBySlug.get(second) ?? second,
        trades: [],
      };

      const date = clean(trade?.tradeDate || trade?.date);
      pair.trades.push({
        slug: clean(trade?.slug),
        date,
        formattedDate: formatDate(date),
        summary: trimSummary(trade?.summary),
        verdict: clean(trade?.verdict),
        sourceTradeId: clean(trade?.sourceTradeId),
        view: matchupViewFor(trade),
      });
      pairsByKey.set(key, pair);
    }
  }
}

export const pairs = [...pairsByKey.values()]
  .map((pair) => ({
    ...pair,
    trades: pair.trades
      .filter((trade) => trade.slug)
      .sort((left, right) =>
        right.date.localeCompare(left.date) ||
        left.slug.localeCompare(right.slug),
      ),
  }))
  .sort((left, right) =>
    left.firstName.localeCompare(right.firstName, "en") ||
    left.secondName.localeCompare(right.secondName, "en"),
  );

export const nbaPairSlug=pair=>pair.first+"--"+pair.second;
export const nbaPairPath=pair=>"/nba/team-to-team-trade-history/"+nbaPairSlug(pair)+"/";

// Compare the two selected franchises only. A third club's grade is not a
// head-to-head result. Ambiguous lineage or missing grades stay uncompared.
export function getNbaPairInsights(pair) {
  const rows = pair.trades.map(trade => {
    const grades = {};
    for (const franchise of [pair.first,pair.second]) {
      const matches = (trade.view?.grades || []).filter(g => normalizeToCurrentFranchise(g.slug) === franchise);
      if (matches.length === 1) grades[franchise] = matches[0].grade;
    }
    return {...trade,tradeDate:trade.date,grades};
  });
  return getPairGradeInsights(rows,pair.first,pair.second);
}
