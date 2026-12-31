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
  // A period in a draft slot, a name or a place is not the end of a headline.
  // Do not turn "Atlanta acquired No. 26..." into "Atlanta acquired No".
  const boundary = /^[\s]*$/;
  let firstSentence = "";
  let skippedAbbreviation = false;
  for (const mark of source.matchAll(/[.!?](?=\s|$)/g)) {
    const end = mark.index + 1;
    if (end < 15) continue;
    if (end > 110) break;
    const head = source.slice(0,end), tail = source.slice(end).trim();
    const abbreviation = Boolean(tail) && mark[0] === "." && (
      /\b(?:No|Nos|St|Mt|Ft|Dr|Mr|Mrs|Ms|Prof|vs|etc)\.$/i.test(head) ||
      /(?:^|\s)(?:[A-Z]\.)+$/.test(head) ||
      /\b(?:Jr|Sr)\.$/i.test(head) && /^[a-z]/.test(tail)
    );
    if (abbreviation) { skippedAbbreviation = true; continue; }
    if (!boundary.test(head)) {firstSentence = head; break;}
  }
  if (firstSentence && !/\.{3}|\u2026|\?$/.test(firstSentence)) {
    const suffix = /\b(?:Jr|Sr)\.$/i.test(firstSentence);
    return (suffix ? firstSentence : firstSentence.replace(/[.]$/, "")) + " | TradeVerdicts";
  }
  const teams = (item.teams || []).map(getTeamDisplayName);
  const assets = Object.values(item.assetsReceived || {}).flat();
  const player = assets.find(a => a?.type === "player" && source.includes(a.asset) && /^[\p{L}][\p{L}.' -]{4,55}$/u.test(a.asset));
  const year = item.season || String(item.tradeDate || "").slice(0,4);
  const safeName = name => /^[\p{L}][\p{L}.' -]{4,55}$/u.test(name) && source.includes(name) && !/\b(?:draft|pick|round|overall|selection|traded|unknown|unspecified|conditional|consideration|rights)\b/i.test(name);
  const candidateNames = raw => String(raw || "").split(/\s+\/\s+/u).map(s=>s.replace(/\s*\([^)]*\)\s*$/u,"").trim()).filter(safeName);
  const identifiedPlayer = skippedAbbreviation ? assets.filter(a=>a?.type==="player").flatMap(a=>candidateNames(a.asset))[0] : null;
  const selected = skippedAbbreviation ? assets.filter(a=>a?.type==="pick").flatMap(a=>{
    const detail=String(a.asset||"").match(/\((?:#\s*\d+\s*[-–—,]?\s*|\d+(?:st|nd|rd|th)?\s+overall,\s*)([^)]+)\)/iu)?.[1];
    return detail ? candidateNames(detail) : [];
  })[0] : null;
  const subject = player ? player.asset + " Trade" : identifiedPlayer ? identifiedPlayer + " Trade" : selected ? selected + " Draft Pick Trade" : assets.some(a=>a?.type==="pick") ? "Draft Pick Trade" : "Trade";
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
