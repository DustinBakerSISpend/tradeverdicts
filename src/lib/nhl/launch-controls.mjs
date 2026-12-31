import ledger from "../../data/nhl/launch-eligibility.json" with {type:"json"};
const flag=name=>/^(1|true|yes|on)$/i.test(String(process.env[name]||""));
export const isNhlPublicFacing=()=>flag("NHL_PUBLIC_ENABLED");
export const isNhlPreview=()=>flag("NHL_PRIVATE_PREVIEW")&&!isNhlPublicFacing();
export const isNhlVisible=()=>isNhlPublicFacing()||isNhlPreview();
const indexPaths=new Set(ledger.indexPaths);
const pathKey=path=>"/"+String(path).replace(/^\/+|\/+$/g,"")+"/";
export function getNhlRoutePolicy(path="/nhl/"){
 const publicFacing=isNhlPublicFacing();
 const indexEligible=publicFacing&&flag("NHL_INDEX_ENABLED")&&indexPaths.has(pathKey(path));
 return {publicFacing,indexEligible,adEligible:false,sitemapEligible:indexEligible,robots:indexEligible?(pathKey(path).startsWith("/nhl/articles/")?"index,follow,max-image-preview:large":"index,follow"):publicFacing?"noindex,follow":"noindex,nofollow"};
}
export const isNhlSitemapEligiblePath=path=>getNhlRoutePolicy(path).sitemapEligible;
export const reviewedTradeIds=new Set(ledger.reviewedTradeIds);
