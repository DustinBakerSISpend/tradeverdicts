import { cleanReaderAsset, cleanReaderCopy } from '../../utils/readerCopy.mjs';
import marqueeIndexReview from '../../data/nba/marquee-index-review.json' with {type:'json'};

const landmarkNames = Object.freeze({
  'atlanta-hawks-1968-10-12-82b2218490e6':'Lenny Wilkens and Walt Hazzard Trade: Hawks and SuperSonics',
  'boston-celtics-2013-07-12-15ece16372e1':'Kevin Garnett and Paul Pierce Trade: Nets and Celtics',
  'los-angeles-clippers-trade-2019-07-10-0170':'Paul George for Shai Gilgeous-Alexander Trade: Clippers and Thunder',
  'los-angeles-lakers-trade-2008-02-01-0159':'Pau Gasol Trade: Lakers and Grizzlies',
  'san-antonio-spurs-trade-2018-07-18-0001':'Kawhi Leonard and DeMar DeRozan Trade: Raptors and Spurs',
  'boston-celtics-2007-07-31-8e1d0e379d22':'Kevin Garnett Trade: Celtics and Timberwolves',
  'los-angeles-lakers-trade-2004-07-14-0150':"Shaquille O'Neal Trade: Heat and Lakers",
  '20230209-ff88bb87840a':'Kevin Durant Trade: Nets and Suns',
  'dallas-mavericks-trade-2025-02-02-0149':'Luka Doncic and Anthony Davis Trade: Lakers, Mavericks and Jazz',
  'los-angeles-lakers-trade-1975-06-16-0078':'Kareem Abdul-Jabbar Trade: Lakers and Bucks',
  'los-angeles-lakers-trade-1968-07-09-0050':'Wilt Chamberlain Trade: Lakers and 76ers',
  'denver-nuggets-trade-2011-02-22-0180':'Carmelo Anthony Trade: Knicks and Nuggets',
  '20210116-656453a876f3':'James Harden Trade: Nets, Rockets, Cavaliers and Pacers',
  'milwaukee-bucks-trade-2003-02-20-0119':'Ray Allen and Gary Payton Trade: Bucks and SuperSonics',
  '20230206-9637cb24d30e':'Kyrie Irving Trade: Mavericks and Nets',
  'denver-nuggets-trade-2013-06-27-0187':'Rudy Gobert Draft Rights Trade: Jazz and Nuggets',
  'minnesota-timberwolves-trade-2022-07-06-0109':'Rudy Gobert Trade: Timberwolves and Jazz',
  'richaun-holmes-mavericks-2024-02-08':'Daniel Gafford Trade: Mavericks and Wizards',
  'boston-celtics-2025-07-07-73e8b9f3a33c':'Kristaps Porzingis Trade: Hawks, Celtics and Nets'
});

const normalize=s=>String(s??'').replace(/\s+/gu,' ').trim();
const humanize=s=>normalize(s).split('-').map(x=>x[0]?.toUpperCase()+x.slice(1)).join(' ');
const nameKey=s=>normalize(s).normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase();

export function nbaTradeSummary(trade, fallback='') {
  let s=normalize(trade?.summary||fallback);
  const slug=String(trade?.slug||'');
  const prefix=slug+' historical NBA trade:';
  if(slug && s.toLowerCase().startsWith(prefix.toLowerCase()))s=s.slice(prefix.length).trim();
  return cleanReaderCopy(s);
}

export function nbaTradeHeadline(trade, label=humanize) {
  const year=normalize(trade?.tradeDate||trade?.date).slice(0,4);
  const curated=marqueeIndexReview[trade?.slug]?.headline||landmarkNames[trade?.slug];
  if(curated) return curated+(year?' ('+year+')':'');
  const authored=cleanReaderAsset(normalize(trade?.seoTitle)).replace(/(\p{L})\?(?=\p{Lu})/gu,'$1 - ');
  if(authored && !/[\uFFFD]|\u2026$|\.{3}$/.test(authored))return authored;
  const summary=nameKey(nbaTradeSummary(trade));
  const ledger=(trade?.assetLedger||[]).filter(a=>['player','rights','draft_rights'].includes(String(a?.type||'').toLowerCase())&&a.toTeam&&trade?.teams?.includes(a.toTeam));
  const names=ledger.map(a=>({name:cleanReaderAsset(normalize(a.playerName||a.displayText||a.asset)).replace(/^(?:draft )?rights to\s+/i,''),type:a.type,toTeam:a.toTeam})).filter(a=>a.name&&a.name.length<=65&&!/\d{4}|unknown|unspecified|cash|future consideration/i.test(a.name));
  const picks=[...names].sort((a,b)=>{
    const x=summary.indexOf(nameKey(a.name)),y=summary.indexOf(nameKey(b.name));
    const xPos=x<0?1e6:x,yPos=y<0?1e6:y;
    return xPos-yPos||Number(a.type!=='player')-Number(b.type!=='player');
  });
  if(picks[0]){
    const selected=picks[0];
    return selected.name+(selected.type==='player'?' Trade':' Draft Rights Trade')+': '+label(selected.toTeam)+(year?' ('+year+')':'');
  }
  const entities=(trade?.teams||[]).map(label);
  return entities.join(' / ')+' Trade'+(year?' ('+year+')':'');
}
