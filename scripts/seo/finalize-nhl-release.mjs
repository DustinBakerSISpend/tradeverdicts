import fs from "node:fs";
import redirects from "../../src/data/nhl/redirects.json" with {type:"json"};
import path from "node:path";
import assert from "node:assert/strict";
import {fileURLToPath} from "node:url";
import {isNhlVisible,isNhlPublicFacing,getNhlRoutePolicy} from "../../src/lib/nhl/launch-controls.mjs";
import {nhlRoutes} from "../../src/lib/nhl/routes.mjs";
import {generateNhlSitemaps} from "./generate-nhl-sitemaps.mjs";
const dist=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"../../dist");
assert.ok(fs.existsSync(dist),"No generated dist to finalize");
if(!isNhlVisible()){
 for(const name of ["nhl","nhl-logos"])fs.rmSync(path.join(dist,name),{recursive:true,force:true});
 for(const name of fs.readdirSync(dist).filter(n=>/^sitemap-nhl-.*\.xml$|^nhl-sitemap-manifest\.json$/i.test(n)))fs.rmSync(path.join(dist,name));
 for(const name of fs.readdirSync(dist).filter(n=>/^sitemap-.*\.xml$/i.test(n)))assert.ok(!fs.readFileSync(path.join(dist,name),"utf8").includes("https://tradeverdicts.com/nhl/"),"NHL leaked into sitemap "+name);
 console.log("NHL launch disabled; all NHL output removed.");
}else{
 const titles=new Set(),descriptions=new Set();
 const routes=nhlRoutes();
 for(const r of routes){
  const route="/nhl/"+(r.params.path?r.params.path+"/":""),file=path.join(dist,route,"index.html");
  assert.ok(fs.existsSync(file),"Missing NHL page "+route);
  const html=fs.readFileSync(file,"utf8"),policy=getNhlRoutePolicy(route);
  const meta=(name,value)=>assert.deepEqual([...html.matchAll(new RegExp('<meta name="'+name+'" content="([^"]*)"','g'))].map(m=>m[1]),[value],"Invalid NHL "+name+" "+route);
  meta("robots",policy.robots);
  meta("googlebot",policy.robots);
  meta("tradeverdicts:index-eligible",String(policy.indexEligible));
  meta("tradeverdicts:ad-eligible",String(policy.adEligible));
  assert.deepEqual([...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map(m=>m[1]),["https://tradeverdicts.com"+route],"Invalid canonical "+route);
  assert.equal((html.match(/<meta name="description" /g)||[]).length,1,"NHL description tag count "+route);
  const title=html.match(/<title>(.*?)<\/title>/s)?.[1];
  const description=html.match(/<meta name="description" content="([^"]+)"/)?.[1];
  assert.ok(title&&!titles.has(title),"Missing or duplicate NHL title "+route);
  assert.ok(description&&!descriptions.has(description),"Missing or duplicate NHL description "+route);
  assert.ok(r.props.seoDescription.length<=160,"Overlong NHL description "+route);
  titles.add(title);descriptions.add(description);
  assert.equal((html.match(/<h1(?:\s|>)/g)||[]).length,1,"NHL H1 count "+route);
  if(r.props.kind!=="home")assert.ok(html.includes('"@type":"BreadcrumbList"')&&html.includes('aria-label="Breadcrumb"'),"Missing NHL breadcrumb "+route);
 }
 assert.ok(fs.existsSync(path.join(dist,"nhl/search-data.json")));
 generateNhlSitemaps();
 if(isNhlPublicFacing()){ const f=path.join(dist,"_redirects"); const old=fs.existsSync(f)?fs.readFileSync(f,"utf8"):""; const lines=Object.entries(redirects).map(([a,b])=>a+" "+b+" 301!"); const added=lines.filter(line=>!old.includes(line)); if(added.length)fs.appendFileSync(f,"\n"+added.join("\n")+"\n"); }
 console.log("NHL route, metadata, breadcrumb and sitemap verification passed; pages="+routes.length+" public="+isNhlPublicFacing());
}
