export const normalizeSearch = value => String(value??"").normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[.'?\u2018\u2019\u02bc]/gu,"").replace(/[^\p{L}\p{N}]+/gu," ").replace(/\bborn\s+(?=\d{4}\b)/gu,"").trim();
const prepared=new WeakMap();
function preparedRows(rows){
  let value=prepared.get(rows);
  if(!value){value=rows.map(r=>({r,names:[r.name,...(r.aliases||[]),r.slug].map(normalizeSearch)}));prepared.set(rows,value);}
  return value;
}
function editDistance(a,b){
  if(Math.abs(a.length-b.length)>2)return 99;
  let prev=Array.from({length:b.length+1},(_,i)=>i),before=null;
  for(let i=1;i<=a.length;i++){
    const next=[i];
    for(let j=1;j<=b.length;j++){
      next[j]=Math.min(prev[j]+1,next[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
      if(before&&i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])next[j]=Math.min(next[j],before[j-2]+1);
    }
    before=prev;prev=next;
  }
  return prev[b.length];
}
function wordPrefix(w,t,index,length){return t===w||((length===1||w.length>=3||index===length-1)&&t.startsWith(w));}
function fuzzyMatch(words,names){
  if(words.join("").length<4)return false;
  return names.some(n=>{const tokens=n.split(" ");return words.every((w,i)=>tokens.some(t=>wordPrefix(w,t,i,words.length)||(w.length>=4&&editDistance(w,t)<=(w.length>=7?2:1))));});
}
export function matchMasterSearch(rows, query, type="all"){
 const q=normalizeSearch(query);
 if(!q)return [];
 const words=q.split(" ");
 const scored=preparedRows(rows).filter(({r})=>type==="all"||r.type===type).map(({r,names})=>{
  let rank=Infinity;
  for(const n of names){
   if(n===q) rank=Math.min(rank,0);
   else if(n.startsWith(q+" ")||n.endsWith(" "+q)) rank=Math.min(rank,1);
   else if(n.startsWith(q)) rank=Math.min(rank,2);
   else if(words.every((w,i)=>n.split(" ").some(t=>wordPrefix(w,t,i,words.length))))rank=Math.min(rank,3);
   else if(words.length===1?n.includes(q):(" "+n).includes(" "+q)) rank=Math.min(rank,4);
  }
  return {r,names,rank};
 });
 const strict=scored.filter(x=>Number.isFinite(x.rank));
 if(!strict.length){for(const item of scored)if(fuzzyMatch(words,item.names)){item.rank=5;strict.push(item);}}
 return strict.sort((a,b)=>a.rank-b.rank||b.r.count-a.r.count||a.r.name.localeCompare(b.r.name)).map(x=>x.r);
}
export const masterResultUrl = r => (r.league==="nfl"?"":"/"+r.league)+"/"+(r.type==="executive"?"gms":r.type==="player"?"players":"teams")+"/"+encodeURIComponent(r.slug)+"/";
