import {bindSearchEnter,finishSearch} from "./searchKeyboard.mjs";

export function initDraftSearch(url) {
 const input=document.querySelector("#draft-q"),results=document.querySelector("#draft-results"),status=document.querySelector("#draft-status");
 if(!input||!results||!status)return;
 let dataPromise,revision=0;
 const clean=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
 async function render(submitted=false){
  const version=++revision,query=clean(input.value||"");
  results.replaceChildren();
  if(query.length<2){status.textContent="Enter at least two characters.";return;}
  status.textContent="Searching...";
  try{
   dataPromise ||= fetch(url||input.dataset.searchUrl).then(r=>{if(!r.ok)throw Error("Search unavailable");return r.json()});
   const records=await dataPromise;
   if(version!==revision||query!==clean(input.value||""))return;
   const words=query.split(" "),matches=records.filter(x=>words.every(w=>x.key.includes(w))),selected=matches.slice(0,40);
   status.textContent=matches.length?`${matches.length.toLocaleString()} matching pick${matches.length===1?"":"s"}${matches.length>40?" (first 40)":""}.`:"No matching picks.";
   for(const x of selected){
    const a=document.createElement("a");a.className="draft-result";a.href=x.path;a.textContent=`${x.name} · ${x.year} · ${x.team} · `;
    if(/^[A-F](?:[+-])?$/.test(x.grade||"")){const badge=document.createElement("b");badge.dataset.tvGrade=x.grade;badge.textContent=x.grade;a.append(badge,x.gradeScore!=null?" ("+x.gradeScore.toFixed(1)+"/100)":"");}
    results.append(a);
   }
   if(submitted)finishSearch(matches,query,x=>[x.name],x=>x.path,results);
  }catch{if(version===revision){dataPromise=null;status.textContent="Search is temporarily unavailable.";}}
 }
 input.addEventListener("input",()=>render());
 bindSearchEnter(input,()=>render(true));
 if(input.value)render();
}
