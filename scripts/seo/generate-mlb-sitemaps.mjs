// Partition Astro's already-approved MLB URLs into submission-ready sitemaps.
// Never add unapproved URLs or change the NFL/NBA lists.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {MLB_LAUNCH_CONTROLS,getMlbLaunchEligibilitySnapshot} from '../../src/lib/mlb/launch-controls.mjs';
const dir=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../dist');
const host='https://tradeverdicts.com';
const policy=MLB_LAUNCH_CONTROLS;
const active=policy.mlbPublicEnabled&&policy.mlbIndexEnabled;
const expected=new Set(active?getMlbLaunchEligibilitySnapshot().indexPaths:[]);
const groups=new Map(['trades','players','teams','team-pairs','history'].map(k=>[k,[]]));
const generic=fs.readdirSync(dir).filter(f=>/^sitemap-\d+\.xml$/i.test(f));
const all=new Set();const edits=[];
function groupFor(p){
 if(/^\/mlb\/trades\/[^/]+\/$/.test(p)&&!['/mlb/trades/lopsided-wins/','/mlb/trades/disasters/','/mlb/trades/blockbusters/'].includes(p))return 'trades';
 if(/^\/mlb\/players\/[^/]+\/$/.test(p))return 'players';
 if(/^\/mlb\/teams\/[^/]+\/$/.test(p))return 'teams';
 if(/^\/mlb\/team-to-team-trade-history\/[^/]+\/$/.test(p))return 'team-pairs';
 return 'history';
}
for(const name of generic){
 const f=path.join(dir,name);const before=fs.readFileSync(f,'utf8');
 const after=before.replace(/<url>([\s\S]*?)<\/url>/g,(entry,body)=>{
  const loc=body.match(/<loc>([^<]+)<\/loc>/)?.[1];
  if(!loc)return entry;
  const u=new URL(loc.replaceAll('&amp;','&'));
  if(u.origin!==host||!u.pathname.startsWith('/mlb/'))return entry;
  assert(expected.has(u.pathname),'Unexpected MLB sitemap URL '+u.pathname);
  assert(!all.has(u.pathname),'Duplicate MLB sitemap URL '+u.pathname);
  all.add(u.pathname);groups.get(groupFor(u.pathname)).push(entry);
  return '';
 });
 edits.push([f,after]);
}
assert.equal(all.size,expected.size,'MLB sitemap coverage mismatch');
for(const p of expected)assert(all.has(p),'Missing MLB sitemap route '+p);
for(const [f,after] of edits)fs.writeFileSync(f,after,'utf8');
const indexPath=path.join(dir,'sitemap-index.xml');let index=fs.readFileSync(indexPath,'utf8');
const counts={};const names=[];
for(const [key,entries] of groups){
 const name='sitemap-mlb-'+key+'.xml';const f=path.join(dir,name);counts[key]=entries.length;
 if(!entries.length)continue;
 fs.writeFileSync(f,'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+entries.join('\n')+'\n</urlset>\n','utf8');
 const loc=host+'/'+name;
 assert(!index.includes('<loc>'+loc+'</loc>'),'Sitemap index entry already exists');
 index=index.replace('</sitemapindex>','  <sitemap><loc>'+loc+'</loc></sitemap>\n</sitemapindex>');
 names.push(name);
}
fs.writeFileSync(indexPath,index,'utf8');
const report={status:'PASSED',enabled:active,total:all.size,counts,sitemapFiles:names};
fs.writeFileSync(path.join(dir,'mlb-sitemap-manifest.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
