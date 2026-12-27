import { datesByDay, rawArchiveKey, label, displayGrade, gradeNote, assessmentClass } from "../lib/mlb/archive-data.mjs";
import logos from "../data/mlb/team-logos.json";
const norm=s=>String(s??"").normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu,"");
export const prerender=true;
export function GET(){
 const data={};
 for(const [day,rows] of datesByDay){
  data[day]=rows.map(q=>({slug:q.slug,headline:q.headline,date:q.date,assessmentClass:assessmentClass(q),teams:q.teams.map(t=>{
   const k=rawArchiveKey(q,t),name=label(q,t),mark=logos.teams[k];
   return {slug:k,label:name,grade:displayGrade(q.grades[t]),logoSrc:mark?.approvedPrivatePreview&&norm(name)===norm(mark.name)?mark.src:null,badge:mark?.abbreviation||name.split(/\s+/).map(x=>x[0]).join("").slice(0,3),gradeNote:gradeNote(q,t)}
  })}));
 }
 return new Response(JSON.stringify(data),{headers:{"content-type":"application/json; charset=utf-8","x-robots-tag":"noindex"}});
}
