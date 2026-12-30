import {expansionReady,expansionYears,pickPath} from "../../../../lib/draft/expansion.js";
export function getStaticPaths(){return expansionReady("nhl")?[{params:{key:"search"}}]:[];}
const clean=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
export function GET(){const rows=expansionYears("nhl").flatMap(d=>d.picks.map(p=>({name:p.name,year:d.year,team:p.teamName,grade:p.grade,gradeScore:p.gradeScore,path:pickPath("nhl",d,p),key:clean(p.name+" "+p.teamName+" "+p.selectedTeamName+" "+p.teamSlug+" "+d.year)})));return new Response(JSON.stringify(rows),{headers:{"Content-Type":"application/json; charset=utf-8","X-Robots-Tag":"noindex, nofollow"}});}
