import {normalizeSearch} from "./masterSearch.mjs";

// Do not guess which result the reader wants when a name is ambiguous.
// Return the sole exact match (including aliases), or a sole overall match.
export function preferredSearchDestination(rows, query, names, href) {
  const q=normalizeSearch(query);
  if(!q||!rows.length)return null;
  const exact=rows.filter(row=>names(row).some(name=>normalizeSearch(name)===q));
  const candidates=exact.length?exact:rows;
  const destinations=[...new Set(candidates.map(href).filter(Boolean))];
  return destinations.length===1?destinations[0]:null;
}
export function finishSearch(rows,query,names,href,results) {
  const destination=preferredSearchDestination(rows,query,names,href);
  if(destination){window.location.assign(destination);return;}
  if(rows.length)results?.querySelector("a[href]:not([hidden])")?.focus();
}
export function bindSearchEnter(input,submit) {
  input?.addEventListener("keydown",event=>{
    if(event.key!=="Enter"||event.isComposing||event.repeat)return;
    event.preventDefault();
    submit();
  });
}
