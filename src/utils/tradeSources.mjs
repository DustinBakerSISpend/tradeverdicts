import { readerSourceLabel, cleanReaderCopy } from './readerCopy.mjs';

// Distinct source URLs remain distinct: transaction filters, page numbers and document
// anchors are evidence, not tracking. Ignore only obvious transport and marketing variants.
export function sourceKey(href) {
  try {
    const u = new URL(href);
    if (!['http:', 'https:'].includes(u.protocol)) return null;
    const host = u.hostname.toLowerCase().replace(/^www\./, '');
    const params = new URLSearchParams(u.search);
    for (const key of [...params.keys()]) if (/^(utm_.*|fbclid|gclid|campaign|ref_src)$/i.test(key)) params.delete(key);
    params.sort();
    return host + (u.pathname.replace(/\/+$/, '') || '/') + (params.size ? '?' + params.toString() : '') + u.hash;
  } catch { return null; }
}
const human = s => String(s || '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
const publisher = h => ({'nba.com':'NBA.com','nhl.com':'NHL.com','nfl.com':'NFL.com','basketball-reference.com':'Basketball Reference','pro-football-reference.com':'Pro Football Reference','baseball-reference.com':'Baseball Reference','basketball.realgm.com':'RealGM','prosportstransactions.com':'Pro Sports Transactions','vikings.com':'Minnesota Vikings','dallascowboys.com':'Dallas Cowboys','steelers.com':'Pittsburgh Steelers','profootballhof.com':'Pro Football Hall of Fame','statsapi.mlb.com':'MLB official data','api-web.nhle.com':'NHL official statistics','pr.nba.com':'NBA Communications','nbcsports.com':'NBC Sports','sltrib.com':'The Salt Lake Tribune'}[h] || h);
const mlbLevels={1:'MLB',11:'Triple-A',12:'Double-A',13:'High-A',14:'Single-A',16:'rookie-level'};
function tradeSourceLabel(source,url,fallback) {
  const u = new URL(url), h=u.hostname.toLowerCase().replace(/^www\./,''), parts=u.pathname.split('/').filter(Boolean), leaf=parts.at(-1)||'';
  const existing=typeof source==='object'?(source?.title||source?.label||''):'';
  if(h==='basketball-reference.com' && parts[0]==='teams' && parts[1]){
    const hit=leaf.match(/^(\d{4})(_transactions)?\.html$/);
    if(hit){const end=Number(hit[1]);return 'Basketball Reference - '+parts[1]+' '+(end-1)+'-'+String(end).slice(-2)+(hit[2]?' transactions':' team statistics');}
  }
  if(h==='basketball.realgm.com' && parts[1]==='teams' && parts[2]){
    const at=parts.findIndex(v=>/^Transaction-History$/i.test(v));
    if(at>=0)return 'RealGM - '+human(parts[2])+' transaction history'+(/^\d{4}$/.test(parts[at+1]||'')?' ('+parts[at+1]+')':'');
  }
  if(h==='prosportstransactions.com'&&u.searchParams.has('Team')){
    const club=human(u.searchParams.get('Team')), offset=Number(u.searchParams.get('start')||'0');
    return 'Pro Sports Transactions - '+club+' trade records'+(Number.isInteger(offset)&&offset>=0?', page '+(Math.floor(offset/25)+1):'');
  }
  if(h==='statsapi.mlb.com'){
    const date=u.searchParams.get('startDate'), end=u.searchParams.get('endDate'), season=u.searchParams.get('season');
    if(parts.includes('transactions'))return 'MLB transaction records'+(date?(date===end?' - '+date:' - '+date+' to '+end):'');
    if(parts.includes('people')){
      const level=(u.searchParams.get('hydrate')||'').match(/sportId=(\d+)/)?.[1];
      return 'MLB official player statistics'+(mlbLevels[level]?' - '+mlbLevels[level]:'');
    }
    if(parts.includes('teams'))return 'MLB official club records'+(season?' - '+season:'');
  }
  if(h==='api-web.nhle.com'&&parts[1]==='player') return fallback ? fallback(url) : 'NHL official player statistics';
  if(existing&&!/^(?:source(?:\s+\d+)?|research source|official|reference)$/i.test(existing)){
    const title=cleanReaderCopy(existing);
    const p=source?.publisher||publisher(h);
    if(p && !title.toLowerCase().startsWith(String(p).toLowerCase()))return p+' - '+title;
    return title;
  }
  const label=fallback?fallback(url):readerSourceLabel('',url);
  // The old host-derived label already contains a readable path. Substitute the familiar publisher.
  return label.startsWith(h+' - ')?publisher(h)+label.slice(h.length):label;
}

export function tradeSourceLinks(sources, fallback) {
  const groups=new Map();
  for(const source of sources||[]){
    const url=typeof source==='string'?source:String(source?.url||'');
    const key=sourceKey(url);
    if(!key)continue;
    const u=new URL(url), host=u.hostname.toLowerCase().replace(/^www\./,'');
    if(host==='tradeverdicts.com'||host.endsWith('.tradeverdicts.com'))continue;
    const old=groups.get(key);
    const best=typeof source==='object'&&Boolean(source?.title||source?.label);
    if(!old||best&&!old.best)groups.set(key,{source,url,best});
  }
  const links=[...groups.values()].map(({source,url})=>({url,label:tradeSourceLabel(source,url,fallback)}));
  // A repeat label does not mean two links are the same evidence. Clarify player-stat
  // source pages and distinguish otherwise identical labels without dropping real sources.
  const repeated=new Map();
  for(const x of links){if(!repeated.has(x.label))repeated.set(x.label,[]);repeated.get(x.label).push(x)}
  for(const same of repeated.values())if(same.length>1)for(const [i,x] of same.entries()){
    const u=new URL(x.url),h=u.hostname.replace(/^www\./,''),p=u.pathname.split('/').filter(Boolean);
    const id=h==='api-web.nhle.com'&&p[1]==='player'?p[2]:null;
    const page=u.hash.match(/^#page=(\d+)$/)?.[1];
    x.label+=id?' (player '+id+')':page?' (page '+page+')':' (record '+(i+1)+')';
  }
  return links;
}
