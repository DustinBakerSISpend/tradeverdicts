// Shared, source-backed discovery helpers. No extra routes or invented trade events.
import {normalizeSearch} from "./masterSearch.mjs";
export const ALPHABET="ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
export const PLAYER_ARCHIVE_PAGE_SIZE=120;
export const sameEraName=(a,b)=>Boolean(a&&b&&normalizeSearch(a)===normalizeSearch(b));
export function surnameKey(name){
 const words=String(name||"").replace(/\([^)]*\)/g,"").trim().split(/\s+/).filter(Boolean);
 while(words.length>1&&/^(?:jr\.?|sr\.?|ii|iii|iv|v)$/i.test(words.at(-1))) words.pop();
 return normalizeSearch(words.at(-1)||"");
}
export const surnameInitial=name=>{const initial=surnameKey(name)[0]?.toUpperCase();return /^[A-Z]$/.test(initial||"")?initial:"";};
export function surnameSortedRows(rows){
 return [...rows].sort((a,b)=>surnameKey(a.name).localeCompare(surnameKey(b.name))||normalizeSearch(a.name).localeCompare(normalizeSearch(b.name))||a.slug.localeCompare(b.slug));
}
export const archiveHref=(base,page)=>page===1?base:base+"page/"+page+"/";
export function surnameJumps(rows,base,size=PLAYER_ARCHIVE_PAGE_SIZE){
 const out=new Map();
 rows.forEach((p,i)=>{const letter=surnameInitial(p.name);if(letter&&!out.has(letter))out.set(letter,archiveHref(base,Math.floor(i/size)+1)+"#surname-"+letter);});
 return out;
}
export function yearJumps(rows,yearFn,base,size){
 const out=new Map();
 rows.forEach((t,i)=>{const y=yearFn(t);if(!y)return;const year=String(y);if(!out.has(year))out.set(year,{year,count:0,href:archiveHref(base,Math.floor(i/size)+1)+"#year-"+year});out.get(year).count++;});
 return [...out.values()];
}
export function groupYears(rows,yearFn){
 const out=new Map();
 for(const row of rows){const year=String(yearFn(row)||"undated");if(!out.has(year))out.set(year,[]);out.get(year).push(row);}
 return [...out];
}
export function pairSummary(rows,keys,gradeOrder,gradeFn,yearFn){
 const wins=[0,0],largest=[null,null],gaps=[0,0],decades=new Map(),years=[];
 let ties=0,comparable=0;
 for(const t of rows){
  const year=Number(yearFn(t));
  if(year){years.push(year);const decade=Math.floor(year/10)*10;decades.set(decade,(decades.get(decade)||0)+1);}
  const [a,b]=keys.map(k=>gradeOrder.indexOf(gradeFn(t,k)));
  if(a<0||b<0)continue;
  comparable++;if(a===b){ties++;continue;}
  const winner=a>b?0:1,gap=Math.abs(a-b);
  wins[winner]++;if(gap>gaps[winner]){gaps[winner]=gap;largest[winner]=t;}
 }
 const peak=decades.size>1?[...decades].sort((a,b)=>b[1]-a[1]||b[0]-a[0])[0]:null;
 return {wins,ties,comparable,uncompared:rows.length-comparable,largest,peak,first:years.length?Math.min(...years):null,last:years.length?Math.max(...years):null};
}
