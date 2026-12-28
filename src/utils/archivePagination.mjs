export const TRADE_ARCHIVE_PAGE_SIZE=100;
export function paginateArchive(rows, page=1, pageSize=TRADE_ARCHIVE_PAGE_SIZE) {
  const total=rows.length, totalPages=Math.max(1,Math.ceil(total/pageSize));
  if (!Number.isInteger(page) || page<1 || page>totalPages) throw new RangeError("Invalid archive page");
  const offset=(page-1)*pageSize;
  return {rows:rows.slice(offset,offset+pageSize),page,pageSize,total,totalPages,start:total?offset+1:0,end:Math.min(total,offset+pageSize)};
}
export function archivePageHref(base,page){return page===1?base:base+"page/"+page+"/";}
export function nearbyPages(page,totalPages){return [...new Set([1,...Array.from({length:5},(_,i)=>page-2+i).filter(n=>n>=1&&n<=totalPages),totalPages])].sort((a,b)=>a-b);}

export function sortTradeArchiveLinks(rows){return [...rows].sort((a,b)=>String(b.tradeDate||"").localeCompare(String(a.tradeDate||""))||String(a.path||a.slug||"").localeCompare(String(b.path||b.slug||"")));}
