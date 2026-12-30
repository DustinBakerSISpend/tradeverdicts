const fs=require('fs'),p=require('path');
const root=p.resolve(process.argv[2]||'dist'),dest=process.argv[3]||'rendered-audit.json',origin='https://tradeverdicts.com';
const abs=x=>p.toNamespacedPath(p.join(root,x));
const files=new Set(), htmls=[],sitemaps=[];
function walk(rel=''){for(const ent of fs.readdirSync(abs(rel),{withFileTypes:true})){const v=rel?rel+'/'+ent.name:ent.name;if(ent.isDirectory())walk(v);else{files.add('/'+v);if(v.endsWith('.html'))htmls.push(v);if(/^sitemap.*\.xml$/.test(v))sitemaps.push(v)}}}
walk();
const dec=x=>x.replace(/&amp;/gi,'&').replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'").replace(/&#x27;/gi,"'").replace(/&lt;/gi,'<').replace(/&gt;/gi,'>');
const clean=x=>dec(x.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim());
const route=file=>'/'+file.replace(/(^|\/)index\.html$/,'$1');
const actualRoute=new Set(htmls.map(route)); const hist={all:htmls.length,tradePages:0,indexable:0,noindex:0,redirectHtml:0,canonicalMissing:0,canonicalCross:0,titleMissing:0,h1Missing:0,indexableTitleEllipsis:0,brokenInternalTargets:0,brokenInternalLinks:0,sitemapUrls:0,sitemapDuplicateUrls:0,sitemapMissing:0,sitemapNoindex:0,robotsSitemap:false,tradeTitlesMojibake:0,invalidJsonLd:0,privateDraftRoutes:0};
const samples={};function issue(k,v){(samples[k]??=[]);if(samples[k].length<40)samples[k].push(v)}
const noindex=new Set(),canonical=new Map(),broken=new Map(),redirects=new Map();
if(files.has('/_redirects'))for(const l of fs.readFileSync(abs('_redirects'),'utf8').split(/\r?\n/)){const a=l.trim().split(/\s+/);if(a.length>=3&&a[0].startsWith('/')&&!/[*:]/.test(a[0]))redirects.set(a[0],a[1]);}
const safePath=s=>{try{return decodeURIComponent(s)}catch{return s}};
const targetExists=x=>{const y=safePath(x);return files.has(x)||files.has(y)||actualRoute.has(x)||actualRoute.has(y)||actualRoute.has(x.endsWith('/')?x:x+'/')||actualRoute.has(y.endsWith('/')?y:y+'/')||redirects.has(x)||redirects.has(y)||redirects.has(x.endsWith('/')?x:x+'/')||redirects.has(y.endsWith('/')?y:y+'/')};
const seenLinks=new Set();
function attrs(tag){const out={};for(const m of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g))out[m[1].toLowerCase()]=dec(m[2]??m[3]??m[4]);return out;}
for(const file of htmls){
 const h=fs.readFileSync(abs(file),'utf8'),u=route(file),head=h.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1]||h.split(/<body\b/i)[0],title=clean(head.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'');
 const metas=[...head.matchAll(/<meta\b[^>]*>/gi)].map(m=>attrs(m[0])),links=[...head.matchAll(/<link\b[^>]*>/gi)].map(m=>attrs(m[0]));
 if(metas.some(a=>/^refresh$/i.test(a['http-equiv']||''))){hist.redirectHtml++;continue}
 const isNo=metas.some(a=>/^robots$/i.test(a.name||'')&&/(^|[\s,])noindex([\s,]|$)/i.test(a.content||''));
 if(isNo){noindex.add(u);hist.noindex++}else hist.indexable++;
 const c=links.find(a=>a.rel==='canonical')?.href; if(c){canonical.set(u,c);if(!isNo){try{let z=new URL(c,origin);if(z.origin!==origin||z.pathname!==u){hist.canonicalCross++;issue('canonicalCross',{u,c})}}catch{hist.canonicalCross++;issue('canonicalCross',{u,c})}}}else if(!isNo){hist.canonicalMissing++;issue('canonicalMissing',u)}
 const isTrade=/^\/(?:nba\/|mlb\/|nhl\/)?trades\/[^/]+\/$/.test(u)&&!/^\/(?:nba\/|mlb\/|nhl\/)?trades\/page-\d+\/$/.test(u);
 if(/^\/(?:(?:nba|mlb|nhl)\/)?(?:gms\/|draft\/|teams\/[^/]+\/draft\/)/.test(u)){hist.privateDraftRoutes++;issue("privateDraftRoutes",u)}
 for(const match of h.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){if(attrs(match[1]).type==="application/ld+json"){try{JSON.parse(match[2])}catch{hist.invalidJsonLd++;issue("invalidJsonLd",u)}}}
 if(isTrade){hist.tradePages++;if(/\uFFFD|[a-zA-Z]\?[a-zA-Z]/.test(title)){hist.tradeTitlesMojibake++;issue('tradeTitlesMojibake',{u,title})}}
 if(!title&&!isNo){hist.titleMissing++;issue('titleMissing',u)}
 if(!isNo&&!/<h1\b/i.test(h)){hist.h1Missing++;issue('h1Missing',u)}
 if(!isNo&&/…$|\.{3}$/.test(title)){hist.indexableTitleEllipsis++;issue('indexableTitleEllipsis',{u,title})}
 for(const m of h.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').matchAll(/<a\b[^>]*\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)){
  const v=dec(m[1]??m[2]);if(!v||v.startsWith('#')||v.startsWith('mailto:')||v.startsWith('tel:')||v.startsWith('javascript:'))continue;
  let z;try{z=new URL(v,origin+u)}catch{continue}if(z.origin!==origin)continue;
  const path=z.pathname;if(seenLinks.has(path))continue;seenLinks.add(path);
  if(!targetExists(path)){broken.set(path,u);issue('brokenInternalTargets',{target:path,from:u})}
 }
}
hist.brokenInternalTargets=broken.size;
const urls=new Set();
for(const sm of sitemaps){if(/sitemap-index/.test(sm))continue;const data=fs.readFileSync(abs(sm),'utf8');for(const m of data.matchAll(/<loc>([^<]+)<\/loc>/g)){let u;try{u=new URL(dec(m[1])).pathname}catch{continue}if(urls.has(u)){hist.sitemapDuplicateUrls++;issue("sitemapDuplicateUrls",u)}urls.add(u)}}
hist.sitemapUrls=urls.size;for(const u of urls){if(!actualRoute.has(u)&&!actualRoute.has(safePath(u))){hist.sitemapMissing++;issue('sitemapMissing',u)}if(noindex.has(u)){hist.sitemapNoindex++;issue('sitemapNoindex',u)}}
hist.robotsSitemap=files.has('/robots.txt')&&/Sitemap:\s*https:\/\/tradeverdicts\.com\/sitemap-index\.xml/i.test(fs.readFileSync(abs('robots.txt'),'utf8'));
fs.writeFileSync(dest,JSON.stringify({root,metrics:hist,samples,broken:[...broken.entries()],sitemaps},null,2));console.log(JSON.stringify({metrics:hist,samples:Object.fromEntries(Object.entries(samples).map(([k,v])=>[k,v.slice(0,5)]))},null,2));

if(process.argv.includes("--strict")){const fatal=["canonicalMissing","canonicalCross","titleMissing","h1Missing","sitemapMissing","sitemapNoindex","sitemapDuplicateUrls","invalidJsonLd","privateDraftRoutes","brokenInternalTargets","tradeTitlesMojibake"];const problems=fatal.filter(k=>hist[k]);if(!hist.robotsSitemap)problems.push("robotsSitemap");if(problems.length){console.error("Release audit failures:",problems);process.exitCode=1;}}
