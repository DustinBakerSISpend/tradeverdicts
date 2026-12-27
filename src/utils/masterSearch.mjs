export const normalizeSearch = value => String(value??"").normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[.'?]/gu,"").replace(/[^\p{L}\p{N}]+/gu," ").trim();
export function matchMasterSearch(rows, query, type="all"){
 const q=normalizeSearch(query);
 if(!q)return [];
 const words=q.split(" ");
 return rows.filter(r=>type==="all"||r.type===type).map(r=>{
  const names=[r.name,...(r.aliases||[]),r.slug].map(normalizeSearch);
  let rank=Infinity;
  for(const n of names){
   if(n===q) rank=Math.min(rank,0);
   else if(n.startsWith(q+" ")||n.endsWith(" "+q)) rank=Math.min(rank,1);
   else if(n.startsWith(q)) rank=Math.min(rank,2);
   else if(words.every(w=>n.split(" ").some(t=>t.startsWith(w))))rank=Math.min(rank,3);
   else if(n.includes(q)) rank=Math.min(rank,4);
  }
  return {r,rank};
 }).filter(x=>Number.isFinite(x.rank)).sort((a,b)=>a.rank-b.rank||b.r.count-a.r.count||a.r.name.localeCompare(b.r.name)).map(x=>x.r);
}
export const masterResultUrl = r => (r.league==="nfl"?"":"/"+r.league)+"/"+(r.type==="player"?"players":"teams")+"/"+encodeURIComponent(r.slug)+"/";
