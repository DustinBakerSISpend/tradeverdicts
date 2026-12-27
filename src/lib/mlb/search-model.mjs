// Search is built from the same active trade projection as the archive routes.
// No manually maintained index or duplicated record list.
export const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const clean = s => String(s ?? '').replace(/\s+/gu,' ').trim();
const list = a => Array.isArray(a) ? a : [];
const unique = a => [...new Set(a.map(clean).filter(Boolean))];
export const normalize = s => clean(s).normalize('NFKD').replace(/\p{M}/gu,'')
  .replace(/['\u2018\u2019\u02bc]/gu,'').replace(/&/gu,' and ')
  .replace(/[.]/gu,'').toLowerCase().replace(/[^a-z0-9]+/gu,' ').trim();
const joined = s => normalize(s).replace(/\s+/gu,'');
const dateYear = s => Number(String(s ?? '').match(/\b(?:18|19|20)\d{2}\b/u)?.[0]) || 0;
const GRADE = /^(?:A[+-]?|B[+-]?|C[+-]?|D[+-]?|F)$/u;
const grade = s => GRADE.test(s||'') ? s : /^(?:N\/A|NA|NOT_ASSESSABLE)$/i.test(s||'') ? 'N/A' : 'Pending';
function shortText(s,n=300) {
  s=clean(s);
  return s.length<=n ? s : s.slice(0,n-3).replace(/\s+\S*$/u,'')+'...';
}
export function dateDetails(t) {
  const direct = clean(t.date), label = clean(t.dateLabel), precision = clean(t.datePrecision).toLowerCase();
  const year = dateYear(direct)||dateYear(label)||dateYear(t.headline);
  const full = direct.match(/^((?:18|19|20)\d{2})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/u);
  const imonth = direct.match(/^\d{4}-(0[1-9]|1[0-2])(?:-|$)/u);
  const uncertain = t.dateApproximate===true || /\b(?:approximate|qualified|year|month|unverified)\b/u.test(precision.replaceAll('_',' '));
  const uncertainLabel = /(?:approximate|unverified|unknown|before|after|circa)/iu.test(label);
  const monthLabel = MONTHS.findIndex(m=>new RegExp('\\b'+m+'\\b','iu').test(label))+1;
  const month = /(?:^|_)year(?:$|_)/u.test(precision) ? monthLabel : (imonth ? Number(imonth[1]) : monthLabel);
  // A full ISO date can still be a placeholder when the source only knows the month or year.
  const exact = full&&!uncertain&&!uncertainLabel ? direct : '';
  const meaningfulLabel=label && (!/^\d{4}-\d{2}-\d{2}$/u.test(label) || exact) && label!==direct;
  const display = meaningfulLabel ? label : exact ? exact :
    (month&&year ? MONTHS[month-1]+' '+year : year ? String(year) : 'Date unknown');
  return { year, month, exact, display, sort: exact||([year,String(month||0).padStart(2,'0'),'00'].join('-')) };
}
export function monthNumber(s) {
  const key=normalize(s);
  if(!key) return 0;
  if(/^(?:0?[1-9]|1[0-2])$/u.test(key)) return Number(key);
  return MONTHS.findIndex(m=>normalize(m)===key||normalize(m).slice(0,3)===key)+1 || (key==='sept'?9:0);
}
const franchiseCodes = {
'arizona-diamondbacks':'ARI','atlanta-braves':'ATL','baltimore-orioles':'BAL','boston-red-sox':'BOS',
'chicago-cubs':'CHC','chicago-white-sox':'CWS CHW','cincinnati-reds':'CIN','cleveland-guardians':'CLE',
'colorado-rockies':'COL','detroit-tigers':'DET','houston-astros':'HOU','kansas-city-royals':'KC KCR',
'los-angeles-angels':'LAA','los-angeles-dodgers':'LAD','miami-marlins':'MIA','milwaukee-brewers':'MIL',
'minnesota-twins':'MIN','new-york-mets':'NYM','new-york-yankees':'NYY','athletics':'ATH OAK',
'philadelphia-phillies':'PHI','pittsburgh-pirates':'PIT','san-diego-padres':'SD SDP',
'san-francisco-giants':'SF SFG','seattle-mariners':'SEA','st-louis-cardinals':'STL',
'tampa-bay-rays':'TB TBR','texas-rangers':'TEX','toronto-blue-jays':'TOR','washington-nationals':'WSH WAS WSN'
};
export function buildSearchIndex(trades,players,teams,catalog,logos,{badge=()=>''}={}) {
  const active = trades.filter(t=>!t.duplicateOf && !t.suppressed && !t.suppressedFromArchive);
  const current = new Map(teams.map(t=>[t.slug,t.name]));
  const playerMap = new Map();
  // Include player aliases even when the alias isn't the spelling in a particular transaction.
  for(const p of players) for(const id of list(p.tradeIds)) {
    if(!playerMap.has(id)) playerMap.set(id,[]);
    playerMap.get(id).push(...unique([p.name,...list(p.aliases),p.slug]));
  }
  const output = active.map(t=>{
    const date=dateDetails(t);
    const playerNames=unique([...list(t.assets).flatMap(a=>a.selectedPlayer ? [a.selectedPlayer,a.playerSlug] : a.type==='player'||a.playerId ? [a.asset,a.playerSlug] : a.playerSlug ? [a.playerSlug] : []),...list(playerMap.get(t.id))]);
    const assets=unique(list(t.assets).flatMap(a=>[a.asset,a.selectedPlayer]));
    const sides=list(t.teams).map((source,i)=>{
      const key=t.archiveTeams?.[i]||source;
      const lab=t.labels?.[source]||catalog[key]?.label||current.get(key)||key.replaceAll('-',' ');
      const franchise=current.get(key);
      const mark=logos?.teams?.[key];
      // Match the badge policy of MlbTeamBadge: no current logo for a historic club name.
      const logo=mark?.approvedPrivatePreview&&joined(lab)===joined(mark.name)?mark.src:'';
      const code=badge(key)||franchiseCodes[key]?.split(' ')[0]||'';
      const abbreviations=franchiseCodes[key]?.split(' ')||[];
      const aliases=unique([lab,source,key,franchise, ...abbreviations, ...list(catalog[key]?.aliases)]);
      return {name:lab,grade:grade(t.grades?.[source]),logo,code,aliases};
    });
    const summary=shortText(t.tradeSummary||t.summary||t.description||assets.join(' for '));
    const categories=t.privateCoverageCategory || (sides.every((s,i)=>current.has(t.archiveTeams?.[i]||t.teams[i]))?'mlb-to-mlb':'other-club');
    return {
      slug:t.slug, headline:clean(t.headline||t.title), date:date.display, exact:date.exact, year:date.year,
      month:date.month, sort:date.sort, category:categories, summary, sides,
      players:playerNames, assets
    };
  }).sort((a,b)=>b.sort.localeCompare(a.sort)||a.slug.localeCompare(b.slug));
  if(output.some(x=>!x.slug||!x.headline)||new Set(output.map(x=>x.slug)).size!==output.length) throw new Error('Search index contains a blank or duplicate trade slug');
  return output;
}
// Token prefixes allow partial names; compact tokens allow A.J. vs A J and O'Neil vs ONeil.
// Separate Player and Team fields only search the relevant names, not unrelated prose.
const phraseCache=new Map();
function cachedNormalize(s){if(!phraseCache.has(s))phraseCache.set(s,normalize(s));return phraseCache.get(s);}
function makeTerms(values) {
  const phrases=unique(values).map(cachedNormalize).filter(Boolean);
  const tokens=phrases.flatMap(p=>p.split(' '));
  const compact=phrases.map(p=>p.replace(/\s+/gu,''));
  return {phrases,tokens:new Set(tokens),compact};
}
function matchesTerm(terms,q) {
  const phrase=normalize(q);
  if(!phrase) return true;
  if(terms.phrases.some(p=>p===phrase||p.startsWith(phrase+' ')||p.includes(' '+phrase))) return true;
  const compact=phrase.replace(/\s+/gu,'');
  if(compact.length>=3&&terms.compact.some(p=>p===compact||p.startsWith(compact))) return true;
  const tokens=phrase.split(' ').filter(t=>t!=='vs'&&t!=='versus'&&t!=='trade'&&t!=='trades');
  return tokens.every(t=>terms.tokens.has(t)||(t.length>=3&&[...terms.tokens].some(p=>p.startsWith(t))));
}
export function prepareRows(rows) {
  return rows.map(r=>{
    const teams=r.sides.flatMap(s=>s.aliases);
    const dates=[r.date,r.exact,String(r.year||''),r.month?MONTHS[r.month-1]:'',r.month?MONTHS[r.month-1].slice(0,3):''];
    return {...r,_players:makeTerms(r.players),_teams:makeTerms(teams),
      _universal:makeTerms([r.headline,...r.players,...r.assets,...teams,...dates]),_headline:normalize(r.headline)};
  });
}
export function findTrades(rows,q) {
  const year=clean(q.year), m=clean(q.month), day=clean(q.date), universal=normalize(q.q);
  if(year&&!/^\d{4}$/u.test(year))return [];
  if(m&&!monthNumber(m))return [];
  const matches=rows.filter(r=>(!q.category||r.category===q.category)
    &&(!year||r.year===Number(year))&&(!m||r.month===monthNumber(m))&&(!day||r.exact===day)
    &&matchesTerm(r._players,q.player)&&matchesTerm(r._teams,q.team)&&matchesTerm(r._universal,q.q));
  // Exact phrases come first, then newest dates. Non-relevance filters retain chronology.
  const priority=r=>{
    let n=0;
    if(universal&&r._headline.includes(universal)) n+=100;
    const p=normalize(q.player),t=normalize(q.team);
    if(p&&r._players.phrases.includes(p))n+=60;
    if(t&&r._teams.phrases.includes(t))n+=50;
    return n;
  };
  return matches.sort((a,b)=>priority(b)-priority(a)||b.sort.localeCompare(a.sort)||a.slug.localeCompare(b.slug));
}

// Shared labels and names keep the downloadable index compact (the first search loads it once).
export function packIndex(rows) {
  const clubs=[], names=[], clubMap=new Map(), nameMap=new Map();
  const clubId=s=>{
    const base={name:s.name,logo:s.logo,code:s.code,aliases:s.aliases};
    const key=JSON.stringify(base);
    if(!clubMap.has(key)){clubMap.set(key,clubs.length);clubs.push(base);}
    return clubMap.get(key);
  };
  const nameId=n=>{if(!nameMap.has(n)){nameMap.set(n,names.length);names.push(n);}return nameMap.get(n);};
  const categories=['mlb-to-mlb','historical-major','other-club'];
  return {version:1,clubs,names,rows:rows.map(r=>[
    r.slug,r.headline,r.date,r.exact,r.year,r.month,r.sort,categories.indexOf(r.category),r.summary,
    r.sides.map(s=>[clubId(s),s.grade]),r.players.map(nameId),r.assets.map(nameId)
  ])};
}
export function unpackIndex(p) {
  if(p?.version!==1)throw new Error('Unsupported MLB search index');
  const categories=['mlb-to-mlb','historical-major','other-club'];
  return p.rows.map(([slug,headline,date,exact,year,month,sort,cat,summary,sides,players,assets])=>({
    slug,headline,date,exact,year,month,sort,category:categories[cat],summary,
    sides:sides.map(([i,grade])=>({...p.clubs[i],grade})),
    players:players.map(i=>p.names[i]),assets:assets.map(i=>p.names[i])
  }));
}
