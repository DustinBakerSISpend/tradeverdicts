// Split NHL's approved sitemap URLs by route family, with strict launch policy.
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import {fileURLToPath} from "node:url";
import {nhlRoutes} from "../../src/lib/nhl/routes.mjs";
import {getNhlRoutePolicy} from "../../src/lib/nhl/launch-controls.mjs";
const host="https://tradeverdicts.com";
const dist=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"../../dist");
export function partitionNhlSitemaps(dir,expectedPathKinds){
 const groups=new Map(["trades","players","teams","team-pairs","history"].map(k=>[k,[]]));
 const groupFor=kind=>({trade:"trades",player:"players",team:"teams",pair:"team-pairs"})[kind]||"history";
 const seen=new Set(),edits=[];
 const files=fs.readdirSync(dir).filter(f=>/^sitemap-\d+\.xml$/i.test(f));
 for(const name of files){
  const file=path.join(dir,name),before=fs.readFileSync(file,"utf8");
  const after=before.replace(/<url>([\s\S]*?)<\/url>/g,(entry,body)=>{
   const loc=body.match(/<loc>([^<]+)<\/loc>/)?.[1];
   if(!loc)return entry;
   const u=new URL(loc.replaceAll("&amp;","&"));
   if(u.origin!==host||!u.pathname.startsWith("/nhl/"))return entry;
   assert.equal(u.search,"","Query URL in NHL sitemap "+u.href);
   assert.ok(expectedPathKinds.has(u.pathname),"Unapproved NHL sitemap URL "+u.pathname);
   assert.ok(!seen.has(u.pathname),"Duplicate NHL sitemap URL "+u.pathname);
   seen.add(u.pathname);
   groups.get(groupFor(expectedPathKinds.get(u.pathname))).push(entry);
   return "";
  });
  edits.push([file,after]);
 }
 assert.equal(seen.size,expectedPathKinds.size,"NHL sitemap coverage mismatch");
 for(const route of expectedPathKinds.keys())assert.ok(seen.has(route),"Missing NHL sitemap URL "+route);
 for(const [file,after] of edits)fs.writeFileSync(file,after);
 const indexFile=path.join(dir,"sitemap-index.xml");
 let index=fs.readFileSync(indexFile,"utf8");
 const counts={},sitemapFiles=[];
 for(const [group,entries] of groups){
  const name="sitemap-nhl-"+group+".xml",loc=host+"/"+name;
  counts[group]=entries.length;
  if(!entries.length)continue;
  assert.ok(!index.includes("<loc>"+loc+"</loc>"),"Duplicate NHL sitemap index entry "+name);
  fs.writeFileSync(path.join(dir,name),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+entries.join("\n")+"\n</urlset>\n");
  index=index.replace("</sitemapindex>","  <sitemap><loc>"+loc+"</loc></sitemap>\n</sitemapindex>");
  sitemapFiles.push(name);
 }
 fs.writeFileSync(indexFile,index);
 const report={status:"PASSED",total:seen.size,counts,sitemapFiles};
 fs.writeFileSync(path.join(dir,"nhl-sitemap-manifest.json"),JSON.stringify(report,null,2)+"\n");
 return report;
}
export function generateNhlSitemaps(){
 const expected=new Map();
 for(const route of nhlRoutes()){
  const p="/nhl/"+(route.params.path?route.params.path+"/":"");
  if(getNhlRoutePolicy(p).sitemapEligible)expected.set(p,route.props.kind);
 }
 const result=partitionNhlSitemaps(dist,expected);
 console.log(JSON.stringify(result,null,2));
 return result;
}
