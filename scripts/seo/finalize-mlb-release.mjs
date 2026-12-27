import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MLB_LAUNCH_CONTROLS } from "../../src/lib/mlb/launch-controls.mjs";
const dist=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"../../dist");
if(!fs.existsSync(dist))throw Error("No generated dist to finalize");
const outputs=["mlb","mlb-social","team-logos/mlb","mlb-date-index.json","mlb-player-index.json","mlb-search-index.json"];
if(!MLB_LAUNCH_CONTROLS.mlbPublicEnabled){
 for(const name of outputs)fs.rmSync(path.join(dist,name),{recursive:true,force:true});
 console.log("MLB public release disabled. Generated MLB pages and public indexes removed from this build.");
}else{
 for(const name of outputs)if(!fs.existsSync(path.join(dist,name)))throw Error("Expected MLB output missing: "+name);
 console.log("MLB approved-data output present. Index flag:",MLB_LAUNCH_CONTROLS.mlbIndexEnabled,"Ads:",MLB_LAUNCH_CONTROLS.mlbAdsEnabled);
}
