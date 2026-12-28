// Keep all public trades in the card total, including those without a verdict.
export const blankUncompared = () => ({notApplicable:0,pending:0,review:0});
export function uncomparedCategory(trade) {
  const values=(trade.teams||[]).map(key=>String(trade.grades?.[key]??"").trim().toUpperCase());
  if(values.includes("PENDING")) return "pending";
  if(values.some(value=>["N/A","NA","NR","NOT APPLICABLE","NOT RATED"].includes(value))) return "notApplicable";
  return "review";
}
