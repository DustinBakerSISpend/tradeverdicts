import {prepareRows,findTrades,monthNumber,MONTHS,unpackIndex} from './search-model.mjs';
const byId=id=>document.getElementById(id);
const el=(tag,className,text)=>{
  const node=document.createElement(tag);
  if(className)node.className=className;
  if(text!==undefined)node.textContent=text;
  return node;
};
const fields=['q','player','team','year','month','date','category'];
const CATEGORY={'mlb-to-mlb':'Current MLB franchises','historical-major':'Historic major-league clubs','other-club':'Other clubs'};
function card(x) {
  const a=el('a','search-related-card'); a.href='/mlb/trades/'+encodeURIComponent(x.slug)+'/';
  const header=el('div','search-related-head');
  header.append(el('span','search-related-verdict',x.headline),el('span','search-related-date',x.date));
  const sides=el('div','search-team-row');
  for(const s of x.sides){
    const side=el('span','search-team');
    if(s.logo){const im=el('img','search-mark');im.src=s.logo;im.width=29;im.height=25;im.alt='';im.loading='lazy';im.decoding='async';side.append(im);}
    else if(s.code){const badge=el('span','search-mark-fallback',s.code);badge.setAttribute('aria-hidden','true');side.append(badge);}
    side.append(el('span','search-team-name',s.name));
    {const label=/^[A-F](?:[+-])?$/.test(s.grade||'')?s.grade:'N/A';const grade=el('span','search-team-grade',label);grade.dataset.tvGrade=label;side.append(grade);}
    sides.append(side);
  }
  a.append(header,sides);
  if(x.summary)a.append(el('p','search-related-summary',x.summary));
  return a;
}
export function mountSearch(){
 const page=byId('mlbSearchPage');
 if(!page)return;
 const results=byId('resultsSection'), grid=byId('resultsGrid'), title=byId('resultsTitle'),
 starter=byId('starterSection'), empty=byId('emptyState'), error=byId('errorState'),
 more=byId('moreRow'), shown=byId('resultShown'), moreButton=byId('showMore'), desc=byId('resultQuery');
 const heading=byId('searchHeading'), intro=byId('searchIntro');
 let ready=null,currentRows=[],limit=0,runId=0;
 const readControls=()=>Object.fromEntries(fields.map(k=>[k,byId(k).value.trim()]));
 function paramsQuery(){
   const params=new URLSearchParams(location.search);
   const q=Object.fromEntries(fields.map(k=>[k,(params.get(k)||'').trim().slice(0,160)]));
   if(q.month)q.month=String(monthNumber(q.month)||q.month);
   return q;
 }
 function load(){
   if(!ready)ready=fetch('/mlb/search-data.json',{cache:'default'})
      .then(r=>{if(!r.ok)throw new Error('Search data unavailable');return r.json();})
      .then(rows=>prepareRows(unpackIndex(rows))).catch(e=>{ready=null;throw e;});
   return ready;
 }
 function path(q){
    const params=new URLSearchParams();
    for(const k of fields)if(q[k])params.set(k,q[k]);
    return '/mlb/search/'+(params.size?'?'+params.toString():'');
 }
 function appendPage(){
   const prev=limit;
   limit=Math.min(currentRows.length,prev+25);
   const fragment=document.createDocumentFragment();
   for(const row of currentRows.slice(prev,limit))fragment.append(card(row));
   grid.append(fragment);
   more.hidden=currentRows.length<=limit;
   shown.textContent='Showing '+limit.toLocaleString()+' of '+currentRows.length.toLocaleString()+' trades';
 }
 function startState(){
   page.classList.remove('search-active');
   results.hidden=true;
   starter.hidden=false;
   heading.textContent='Do It - Search Any Player, Team, Year, Month, or Date';
   intro.textContent='Search MLB trade verdicts by player, franchise, season, month, exact trade date, or any combination.';
 }
 async function render(q,{focus=false}={}){
   const id=++runId;
   if(!Object.values(q).some(Boolean)){startState();return;}
   page.classList.add('search-active');
   // The NFL/NBA search pages bring results up first, with a compact search form below.
   page.insertBefore(results,page.firstElementChild);
   starter.hidden=true; results.hidden=false; error.hidden=true; empty.hidden=true; more.hidden=true;
   heading.textContent='Modify Search';
   intro.textContent='Adjust the universal search, or refine the results with specific details below.';
   results.setAttribute('aria-busy','true'); grid.replaceChildren(); title.textContent='Loading trades...';
   const labels=[q.q,q.player?'Player: '+q.player:'',q.team?'Team: '+q.team:'',q.year,q.month?MONTHS[monthNumber(q.month)-1]||q.month:'',q.date,CATEGORY[q.category]||''].filter(Boolean);
   desc.textContent=labels.join(' | ');desc.hidden=!labels.length;
   try{
     const rows=await load();
     if(id!==runId)return;
     currentRows=findTrades(rows,q);
     limit=0;
     title.textContent=currentRows.length.toLocaleString()+' trade'+(currentRows.length===1?'':'s')+' found';
     empty.hidden=currentRows.length!==0;
     if(currentRows.length)appendPage();
     if(focus){title.focus({preventScroll:true});results.scrollIntoView({block:'start'});}
   }catch(e){
     if(id!==runId)return;
     title.textContent='Search unavailable';error.hidden=false;
   }finally{if(id===runId)results.setAttribute('aria-busy','false');}
 }
 function sync(){
   const q=paramsQuery();
   for(const k of fields)byId(k).value=q[k];
   render(q);
 }
 function submit(e){
   e.preventDefault();
   const q=readControls();
   history.pushState(null,'',path(q));
   render(q,{focus:true});
 }
 byId('universalForm').addEventListener('submit',submit);
 byId('detailForm').addEventListener('submit',submit);
 moreButton.addEventListener('click',appendPage);
 byId('retrySearch').addEventListener('click',()=>render(readControls()));
 byId('clearSearch').addEventListener('click',e=>{e.preventDefault();for(const k of fields)byId(k).value='';history.pushState(null,'',path({}));render({});byId('q').focus();});
 byId('modifySearch').addEventListener('click',()=>byId('q').focus({preventScroll:true}));
 window.addEventListener('popstate',sync);
 sync();
}
