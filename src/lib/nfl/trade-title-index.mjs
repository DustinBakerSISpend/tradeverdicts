import {cleanReaderCopy} from "../../utils/readerCopy.mjs";
import {getTeamDisplayName} from "../../utils/teamRegistry.js";
export const normalizePublicCopy = (value) =>
  String(value || "")
    .replace(/\s+/g, " ")
    .trim();

export function getBasePageTitle(item, tradeOverridesBySlug) {
  const itemOverride = tradeOverridesBySlug.get(item.slug);
  if (itemOverride?.seoTitle) return normalizePublicCopy(itemOverride.seoTitle);
  if (itemOverride?.headline) return normalizePublicCopy(itemOverride.headline) + " | TradeVerdicts";
  const source = normalizePublicCopy(cleanReaderCopy(item.summary));
  const firstSentence = source.match(/^(.{15,110}?[.!?])(?:\s|$)/)?.[1];
  if (firstSentence && !/\.{3}|\u2026|\?$/.test(firstSentence)) return firstSentence.replace(/[.]$/, "") + " | TradeVerdicts";
  const teams = (item.teams || []).map(getTeamDisplayName);
  const assets = Object.values(item.assetsReceived || {}).flat();
  const player = assets.find(a => a?.type === "player" && source.includes(a.asset) && /^[\p{L}][\p{L}.' -]{4,55}$/u.test(a.asset));
  const year = item.season || String(item.tradeDate || "").slice(0,4);
  const subject = player ? player.asset + " Trade" : assets.some(a=>a?.type==="pick") ? "Draft Pick Trade" : "Trade";
  return teams.join(" / ") + " " + subject + " (" + year + ") | TradeVerdicts";
}

export function buildNflTitleIndex(publicTrades, overrides){
  const tradeOverridesBySlug = new Map(overrides.map(item=>[item.slug,item]));
  const baseTitles = new Map();
  const groups = new Map();
  for(const trade of publicTrades){
    const base = getBasePageTitle(trade,tradeOverridesBySlug);
    baseTitles.set(trade.slug,base);
    const bucket=groups.get(base)||[]; bucket.push(trade.slug); groups.set(base,bucket);
  }
  const pageTitles = new Map();
  for(const [base,bucket] of groups){
    bucket.sort((a,b)=>a.localeCompare(b));
    for(const [index,slug] of bucket.entries()){
      const title=bucket.length<=1?base:/\s*\|\s*TradeVerdicts$/.test(base)?base.replace(/\s*\|\s*TradeVerdicts$/," #"+(index+1)+" | TradeVerdicts"):base+" #"+(index+1);
      pageTitles.set(slug,title);
    }
  }
  return {baseTitles,pageTitles,tradeOverridesBySlug};
}
