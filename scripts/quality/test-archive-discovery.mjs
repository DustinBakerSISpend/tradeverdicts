import assert from 'node:assert/strict';
import fs from 'node:fs';
import {paginateArchive,archivePageHref,nearbyPages,sortTradeArchiveLinks} from '../../src/utils/archivePagination.mjs';
import {matchMasterSearch,masterResultUrl} from '../../src/utils/masterSearch.mjs';
import {pairs,nbaPairSlug,nbaPairPath} from '../../src/lib/nba/nba-matchup-data.mjs';
import {isActiveNbaTrade} from '../../src/lib/nba/archive-suppression.mjs';
const sample=[{name:"Herschel Walker",slug:"herschel-walker",league:"nfl",type:"player",count:3},{name:"Luka Dončić",slug:"luka-doncic",league:"nba",type:"player",count:2},{name:"Boston Celtics",slug:"boston-celtics",league:"nba",type:"team",count:214}];
for(const [q,type,slug] of [["Herschel Walkr","player","herschel-walker"],["Luka Doncic","player","luka-doncic"],["Bosotn Celtics","team","boston-celtics"]])assert.equal(matchMasterSearch(sample,q,type)[0].slug,slug);
const names=[{name:"Ron Jackson (born 1953)",slug:"ron-jackson-born-1953",league:"mlb",type:"player",count:3},{name:"Bo Jackson",slug:"bo-jackson",league:"nfl",type:"player",count:2},{name:"Nolan Ryan",slug:"nolan-ryan",league:"mlb",type:"player",count:3}];
assert.deepEqual(matchMasterSearch(names.filter(x=>x.league==="mlb"),"Bo Jackson","player"),[]);
assert.equal(matchMasterSearch(names,"Ron Jackson 1953","player")[0].slug,"ron-jackson-born-1953");
assert.equal(matchMasterSearch(names,"Nolan Ryna","player")[0].slug,"nolan-ryan");
const chrono=[{path:"/z/",tradeDate:"1952-01-01"},{path:"/b/",tradeDate:"2026-01-01"},{path:"/a/",tradeDate:"2026-01-01"}];
assert.deepEqual(sortTradeArchiveLinks(chrono).map(x=>x.path),["/a/","/b/","/z/"]);
assert.equal(masterResultUrl(sample[0]),"/players/herschel-walker/");
assert.equal(masterResultUrl(sample[2]),"/nba/teams/boston-celtics/");
const apostropheNames=[{name:"D'Angelo Russell",slug:"dangelo-russell",league:"nba",type:"player",count:2},{name:"D'Angelo Russell",slug:"another-person",league:"nba",type:"player",count:1}];
assert.equal(matchMasterSearch(apostropheNames,"D’Angelo Russell","player")[0].slug,"dangelo-russell");
assert.equal(matchMasterSearch(apostropheNames,"DʼAngelo Russell","player")[0].slug,"dangelo-russell");

for(const size of [0,1,100,101,13230]){
 const rows=Array.from({length:size},(_,i)=>i),n=paginateArchive(rows).totalPages,merged=[];
 for(let i=1;i<=n;i++)merged.push(...paginateArchive(rows,i).rows);
 assert.deepEqual(merged,rows);
 assert.equal(archivePageHref("/trades/",1),"/trades/");
 if(n>1)assert.equal(archivePageHref("/trades/",2),"/trades/page/2/");
 assert.ok(nearbyPages(1,n).includes(n))
}
assert.equal(new Set(pairs.map(nbaPairSlug)).size,pairs.length);
const active=new Set(JSON.parse(fs.readFileSync(new URL("../../src/data/nba/trades.json",import.meta.url),"utf8")).filter(isActiveNbaTrade).map(x=>x.slug));
for(const pair of pairs){
 assert.equal(new Set(pair.trades.map(x=>x.slug)).size,pair.trades.length);
 assert.ok(pair.trades.every(x=>active.has(x.slug)));
 assert.ok(nbaPairPath(pair).startsWith("/nba/team-to-team-trade-history/"));
}
assert.ok(pairs.find(p=>nbaPairSlug(p)==="charlotte-hornets--denver-nuggets")?.trades.length>=5);
console.log("Passed archive pagination, typo/diacritic search, canonical result links and "+pairs.length+" NBA pair membership checks.");
