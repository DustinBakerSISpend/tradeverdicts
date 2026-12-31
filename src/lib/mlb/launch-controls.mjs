import ledger from "../../data/mlb/launch-eligibility.json" with {type:"json"};
const readFlag=name=>/^(?:1|true|yes|on)$/iu.test(String(process.env?.[name]??"").trim());
export const MLB_LAUNCH_CONTROLS=Object.freeze({
  mlbPublicEnabled:readFlag("MLB_PUBLIC_ENABLED"),
  mlbIndexEnabled:readFlag("MLB_INDEX_ENABLED"),
  mlbAdsEnabled:false
});
const indexPaths=new Set(ledger.indexPaths);
const normalize=p=>{p=String(p||"/mlb/");if(!p.startsWith("/"))p="/"+p;if(p!=="/"&&!p.endsWith("/"))p+="/";return p;};
export const isMlbPublicFacing=()=>MLB_LAUNCH_CONTROLS.mlbPublicEnabled;
export function getMlbRoutePolicy(path="/mlb/") {
  const p=normalize(path);
  const publicFacing=isMlbPublicFacing();
  const indexEligible=publicFacing&&MLB_LAUNCH_CONTROLS.mlbIndexEnabled&&indexPaths.has(p);
  return Object.freeze({publicFacing,publicationReady:publicFacing,indexEligible,adEligible:false,sitemapEligible:indexEligible,
    robots:publicFacing?(indexEligible?(p.startsWith("/mlb/articles/")?"index,follow,max-image-preview:large":"index,follow"):"noindex,follow"):"noindex,nofollow",path:p});
}
export const isMlbSitemapEligiblePath=path=>getMlbRoutePolicy(path).sitemapEligible;
export const getMlbLaunchEligibilitySnapshot=()=>ledger;
