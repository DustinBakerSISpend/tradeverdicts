import {draftEnabled,hasDraftFeature} from "../../../../lib/draft/release-gate.mjs";
import {draftYears,pickPath} from "../../../../lib/draft/nba.js";
export function getStaticPaths(){return draftEnabled("nba") ? [{params:{key:"search"}}]:[]}
const clean=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
export function GET(){const rows=draftYears.flatMap(d=>d.picks.map(p=>({name:p.name,year:p.year,team:p.teamName,grade:p.grade,gradeScore:p.gradeScore,path:pickPath(d,p),key:clean(p.name+" "+p.teamName+" "+p.selectedTeamName+" "+p.teamSlug+" "+p.year)})));return new Response(JSON.stringify(rows),{headers:{"Content-Type":"application/json","X-Robots-Tag":"noindex, nofollow"}})}
