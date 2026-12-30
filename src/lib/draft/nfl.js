import {draftEnabled,hasDraftFeature} from "./release-gate.mjs";
import {legacyDraftRevision} from "./legacy-revision.js";
import fs from "node:fs";
import path from "node:path";
const enabled = Boolean(legacyDraftRevision) && draftEnabled("nfl");
export const draftPreviewEnabled = enabled;
const dir=path.resolve(process.cwd(),"src/data/draft/nfl");
// Private archive data is never compiled into the production module graph.
const documents=enabled?fs.readdirSync(dir).filter(f=>f.endsWith(".json")).map(f=>JSON.parse(fs.readFileSync(path.join(dir,f),"utf8").replace(/^\uFEFF/,""))):[];
export const draftYears = documents.sort((a,b)=>b.year-a.year || (a.league||"NFL").localeCompare(b.league||"NFL"));
export const yearKey = d => d.draftKind ? d.year+"-"+d.draftKind : d.league !== "NFL" ? d.year+"-"+d.league.toLowerCase() : String(d.year);
export const pickPath = (d,p) => "/draft/"+yearKey(d)+"/"+p.slug+"/";
export const classPath = (d,c) => "/teams/"+c.teamSlug+"/draft/"+yearKey(d)+"/";
export const gradeText = g => g || "N/A";
export const allTeamSlugs = [...new Set(draftYears.flatMap(d=>d.classes.map(c=>c.teamSlug)))];

const byTrade=new Map();
for(const d of draftYears)for(const p of d.picks)for(const t of p.relatedTrades||[]){const a=byTrade.get(t.slug)||[];a.push({name:p.name,year:p.year,pick:p.pick,grade:p.grade,path:pickPath(d,p)});byTrade.set(t.slug,a)}
export const draftPicksForTrade=slug=>byTrade.get(slug)||[];

