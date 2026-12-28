import fs from "node:fs";
import path from "node:path";
import {nhlRoutes} from "../../src/lib/nhl/routes.mjs";
const dist=path.resolve("dist");
const routes=nhlRoutes();
const targets=new Set(routes.map(r=>"/nhl/"+(r.params.path?r.params.path+"/":"")));
const errors=[];let n=0,links=0;
for(const route of targets){
 const file=path.join(dist,route,"index.html");
 if(!fs.existsSync(file)){errors.push({route,error:"missing HTML"});continue}
 const html=fs.readFileSync(file,"utf8");n++;
 for(const m of html.matchAll(/\bhref="(\/nhl\/[^"#?]*)(?:[?#][^"]*)?"/g)){
  let dest=m[1];links++;
  if(dest.endsWith(".json")&&fs.existsSync(path.join(dist,dest)))continue;
  if(!dest.endsWith("/"))dest+="/";
  if(!targets.has(dest))errors.push({route,dest,error:"missing route"});
 }
}
const report={status:errors.length?"FAILED":"PASSED",routes:n,links,errors:errors.slice(0,100),errorCount:errors.length};
console.log(JSON.stringify(report,null,2));if(errors.length)process.exitCode=1;
