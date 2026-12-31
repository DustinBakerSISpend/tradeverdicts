// Regenerate the private, repository-local editorial image catalog after adding or reusing an article.
import fs from "node:fs";
import path from "node:path";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const root=process.cwd();
const dir=path.join(root,"src/data/editorial");
const target=path.join(dir,"photo-library.json");
function jpegSize(b){
 assert(b[0]===255&&b[1]===216,"Not a JPEG");
 for(let i=2;i+8<b.length;){
  if(b[i++]!==255)continue;while(b[i]===255)i++;
  const marker=b[i++];
  if(marker===216||marker===217)continue;
  if(marker===218)break;
  const n=b.readUInt16BE(i);
  if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker))return [b.readUInt16BE(i+5),b.readUInt16BE(i+3)];
  assert(n>=2,"Malformed JPEG marker");i+=n;
 }
 throw Error("JPEG dimensions not found");
}
const records=new Map();
for(const name of fs.readdirSync(dir).filter(n=>n.endsWith(".json")&&n!=="photo-library.json").sort()){
 const a=JSON.parse(fs.readFileSync(path.join(dir,name),"utf8"));
 if(!a.hero||!a.entries||!a.slug)continue;
 const photos=[{photo:a.hero,placement:"headline"},...a.entries.filter(e=>e.photo).map(e=>({photo:e.photo,placement:a.kind==="analysis"?e.heading:"rank "+e.rank,heading:e.heading}))];
 for(const {photo,placement,heading} of photos){
  const src="/articles/"+a.slug+"/"+photo.name+".jpg",file=path.join(root,"public",src);
  assert(fs.existsSync(file),"Missing image "+src);const b=fs.readFileSync(file);
  const [width,height]=jpegSize(b);
  assert(photo.caption&&photo.alt,"Missing caption/alt for "+src);
  const hash=createHash("sha256").update(b).digest("hex");
  const usage={article:a.title,articlePath:a.path,placement,...(heading?{heading}:{})};
  const existing=records.get(src);
  if(existing){existing.uses.push(usage);continue}
  records.set(src,{name:photo.name,league:a.league||"nfl",src,repositoryPath:"public"+src,width,height,bytes:b.length,sha256:hash,caption:photo.caption,alt:photo.alt,uses:[usage]});
 }
}
const files=[...records.values()].sort((a,b)=>a.name.localeCompare(b.name)||a.league.localeCompare(b.league));
assert(files.length>0,"No editorial images");
const next=JSON.stringify({schemaVersion:1,description:"Reusable editorial photographs retained in the TradeVerdicts repository. Search names, captions, alt text or league; reuse existing image paths, and preserve applicable credit.",total:files.length,images:files},null,2)+"\n";
if(process.argv.includes("--check"))assert.equal(fs.readFileSync(target,"utf8"),next,"Editorial photo catalog stale; regenerate it.");
else fs.writeFileSync(target,next,"utf8");
console.log(JSON.stringify({images:files.length,leagues:Object.fromEntries(["nfl","nba","mlb","nhl"].map(l=>[l,files.filter(x=>x.league===l).length])),verifiedFiles:files.length},null,2));
