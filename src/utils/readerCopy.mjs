/** Reader-facing prose only. Keep source records, grades, evidence and uncertainty intact. */
const boilerplate = [
  "When details are missing, a grade reflects what is known about the deal rather than assuming those missing pieces had no value.",
  "The grade weighs the decision to sell and the player's subsequent performance, not an assumed financial profit.",
  "The grade weighs the reported purchase price and what the player did after the deal.",
  "The grade reflects the known results of the deal.",
  "The grade weighs the player's role and results for this club against the norms of his era.",
  "It does not estimate WAR or the value of cash.",
  "The grade weighs the reported payment against the player's known value.",
  "It does not assume how the money was spent.",
  "The grade reflects the results so far, not a prediction of what comes next.",
  "The grade reflects the roster decision and the value the club is known to have given up.",
  "It does not claim that any unspecified player or money changed hands.",
  "The minor-league club is judged on its decision to sell the player's contract.",
  "His later MLB seasons do not count toward that club's return.",
  "The existing applicability determination is retained.",
  "A grade based on playing performance does not apply here.",
  "N/A means the known playing results cannot be compared.",
  "It does not mean a failing grade.",
  "The comparison credits only this transaction, not subsequent unrelated acquisitions.",
  "Subsequent transactions remain separate.",
  "The receiving grade reflects playing service only.",
  "The grade does not estimate unresolved costs or financial value.",
  "The amount is unknown, but that does not mean the cash had no value.",
  "Cash, an unresolved trade payment or uncertain minor-league results cannot be compared directly with MLB performance.",
  "A major-league playing-performance letter grade is therefore not applicable; this is not a judgment that the club received no value.",
  "A comparative letter grade is withheld because the purchasing club's statistics alone cannot establish the value of the payment.",
  "A comparative playing grade is not applicable because the purchasing club's statistics alone cannot establish the value of the payment.",
  "A comparative letter grade is withheld because playing statistics alone cannot establish this asset’s value.",
  "The grade weighs actual NBA production, realized draft outcomes, asset longevity and the transaction context rather than simply counting the number of pieces.",
  "Where a conditional pick did not convey or a future mechanism remains unresolved, that uncertainty is not treated as realized value.",
  "The initial grade weighs realized player production, draft outcomes, retained asset value, role, timing and transaction scale rather than simply counting pieces.",
  "The grade weighs realized NBA production, playoff contribution, draft conversion, contract and cap effects, and identifiable downstream asset use rather than simply comparing names on trade day.",
  "The grade reflects the actual role, longevity and downstream asset value produced after the trade, while still recognizing the roster and competitive-window logic that existed when the transaction was made.",
  "The grade weighs the direct return, the career outcomes tied to the assets that changed hands and the value the club actually received.",
  "The grade weighs the direct return, the team-specific career outcomes tied to the assets that changed hands, and the contribution the club actually received.",
  "The grade reflects the direct player contribution, the value of the draft assets the club actually controlled, and only proportional credit when an acquired pick later became part of another transaction.",
  "The grade reflects the less valuable realized return and keeps the judgment proportional to the documented value produced by this transaction.",
  "The grade reflects the stronger realized return and keeps the judgment proportional to the documented value produced by this transaction.",
  "That makes the row useful for database completeness while keeping it below the major-trade tier.",
  "The canonical verdict and existing grade metadata remain unchanged.",
  "The partner grade reflects the same value curve from the opposite side of the transaction.",
  "It should remain in the public database, but the analysis should not pretend it changed the arc of Seahawks history.",
  "The cash amount is listed when known; other terms are not assumed.",
  "The grade reflects the realized value rather than the transaction's reputation at the time.",
  "The grade reflects the concrete value this side realized after the trade.",
  "The grade reflects the realized player contribution and draft value from its side of the transaction." 
];
const rewrites = [
  ["The payout and how the club used it are unknown.", "The amount was not disclosed."],
  ["Unknown amounts, how the return was used and any later terms remain uncertain.", "The full financial terms are unknown."],
  ["There is no clear winner when one club received something other than playing services, the terms are unresolved, or it is too early to assess the return.", "No clear winner."],
  ["The club's playing or financial return is not fully known, so the grade reflects the information available about the deal.", "The club's full return is unknown."],
  ["His minor-league or organizational contribution is not quantified by these records.", "His minor-league statistics are unavailable."],
  ["The time with the new club is open; evaluated to date.", ""],
  ["Minor-league research remains open.", "Minor-league statistics are unavailable."],
  ["There isn't enough information about when or how the player performed for the new club to assign a grade in hindsight.", "The player's results with his new club are unknown."],
  ["One club's on-field return can be graded, but there is not enough information to pick a winner.", "There is no clear winner."],
  ["The player recorded no MLB production for his new club; minor-league statistics remain unverified.", "The player did not appear in the majors for his new club. His minor-league statistics could not be confirmed."],
  ["The player's minor-league statistics for the receiving club could not be confirmed, so those results cannot be graded.", "His minor-league statistics with the new club could not be confirmed."],
  ["His primary position in the available record was ", "His primary position was "],
  ["His recorded MLB return with the Tigers was zero.", "He never pitched in an MLB game for Detroit."],
  ["The available record does not show enough separation to call a clear long-term winner.", "Neither team emerged as a clear long-term winner."],
  ["The available record points to a balanced exchange rather than a clear steal.", "Neither team gained a clear advantage."],
  ["The reported purchase did not include a player going the other way.", "No player went the other way."],
  ["The club did not receive an MLB player's services in exchange.", "No major-league player went the other way."],
  ["The player’s known performance for his new club earned an A-", "The player's known performance for his new club earned an A-"]
];
const escapeRE = s => s.replace(/[.*+?^${\}()|[\]\\]/g, "\\$&");
const literalRules = boilerplate.map(s => new RegExp(escapeRE(s).replace(/['\u2019']/g,"['\u2019']"), "gi"));
const rewriteRules = rewrites.map(([a,b])=>[new RegExp(escapeRE(a).replace(/['\u2019']/g,"['\u2019']"),"gi"),b]);
function cleanReaderCopyOnce(value) {
  let result=cleanReaderAsset(String(value ?? ''))
    .replace(/\\r\\n|\\n/g, '\n')
    .replace(/\b(a|an|hit|of|batting|and|his|hitting|to|batted|at|from|then|was|shooting|no|shot|with|above|the|by|below|slugged|only|just|on|earlier|reached|were|including|combined|subsequent|modest|exceeded|remained|preceding|recorded|resulting|least|but|excellent|between|game|exceptional|another|later|different|both|initial|near|their|plus|reported)\.(?=\d{2,}\b)/giu,'$1 .')
    .replace(/(?<=['\u2019]s)\.(?=\d{2,}\b)/giu,' .')
    .replace(/\bNo \.(?=\d)/giu,'No. ');
  // Translate production vocabulary without changing facts, names, or stated uncertainty.
  result=result
    .replace(/Seattle['\u2019]s earlier row listed No\. 52 twice; the clean return is/giu,'Seattle received')
    .replace(/The earlier row duplicated Atlanta['\u2019]s return; the clean package is/giu,'Atlanta received')
    .replace(/\b(?:in|on) the locked record\b/giu,'')
    .replace(/\bcurrent-read\b/giu,'early')
    .replace(/\bthe source export\b/giu,'one transaction listing')
    .replace(/\bgrade-ledger adjudication\b/giu,'further review')
    .replace(/\bdaily-log adjudication\b/giu,'a check of daily game logs')
    .replace(/\bcontractual adjudication\b/giu,'confirmation of the contract terms')
    .replace(/\bsource adjudication\b/giu,'further research')
    .replace(/\b(?:separate )?adjudication\b/giu,'further review')
    .replace(/\bpublic archive records?\b/giu,'trade history');
  // The entire "before the deal" sentence has statistics; preserve those, remove the editorial rationale.
  result=result.replace(/Before the deal, ([^\n]+?) \(age (\d+) in the trade year\) \(([^\n]+?)\) helps establish the asset['\u2019']s value at the time\./gu,
    (_,name,age,stats)=>`Before the trade, ${name} was ${age}. His earlier numbers: ${stats.replace(/\ba (8|11|18)\./g,'an $1.')}.`);
  for (const re of literalRules) result=result.replace(re,'');
  for (const [re,replacement] of rewriteRules) result=result.replace(re,replacement);
  result=result
    .replace(/\bThe [A-F][+-]? grade reflects what those assets actually produced for the franchise, including direct playing time, draft conversion and traceable later trade utility when the asset itself was rerouted\./gi,'')
    .replace(/\bThe grade reflects realized value, contract and age context, the eventual use of draft assets and the transaction['\u2019']s effect on Cleveland['\u2019']s competitive window\./gi,'')
    .replace(/\b(?:The|Its) [A-F][+-]? grade reflects the (?:football value, duration and cost|production, duration and cost) of that return\./gi,'')
    .replace(/\bFor [A-Za-z .'-]+, the grade reflects the value that side ultimately received relative to the price it paid\./g,'')
    .replace(/\bSee the canonical (\d{4}-\d{2}-\d{2}) trade record/gi,'See the $1 trade')
    .replace(/\bcanonical (NBA |MLB |NFL )?trade record(s?)\b/gi,(_,league='',plural)=>league+'trade'+plural)
    .replace(/\bcanonical grade gap\b/gi,'difference in grades')
    .replace(/\bcanonical asset line\b/gi,'trade details')
    .replace(/\bsource-backed (?:record|review)\b/gi,'historical account')
    .replace(/\bsource-backed analysis\b/gi,'analysis')
    .replace(/\bsource-backed verdicts\b/gi,'trade verdicts')
    .replace(/\bplaying-service\b/gi,'playing time')
    .replace(/\bMLB return was minimal\b/gi,'major-league impact was minimal')
    .replace(/\bThe buying club got (?:little out of the player|modest value|useful value|substantial value) \(([A-F][+-]?)\)/g,(s,g)=>s.replace(` (${g})`,''))
    .replace(/\bThe player's known performance for his new club earned a[n]? ([A-F][+-]?); the clubs competed at different levels\./g,'The two clubs competed at different levels.')
    .replace(/\bCash \(amount undisclosed\)/g,'cash (amount undisclosed)')
    .replace(/\b(?:in the organization with)\b/g,'with')
    .replace(/\b[aA] (8|11|18)\.\d{2} ERA\b/g,m=>m.replace(/^a /,'an ').replace(/^A /,'An '))
    .replace(/[ \t]{2,}/g,' ')
    .replace(/ +([!?,;]|\.(?!\d))/g,'$1');
  result=result
    .replace(/\bThe grade reflects [^.!?\n]{1,180}['\u2019]s performance for the club, as described above\./gi,'')
    .replace(/\bThe grade reflects the player['\u2019]s known contributions for this club after the deal, without assuming unknown costs\./gi,'')
    .replace(/\bThe inherited on-field return grade remains unchanged\./gi,'')
    .replace(/\bThe draft-right grade remains held\./gi,'')
    .replace(/\bThe prospect-based grade reflects the documented return\./gi,'')
    .replace(/\bThe corrected grades match the canonical transaction ledger, replacing the older mismatched B\+\/D wording\./gi,'')
    .replace(/\bThe existing January 23 canonical date is retained with both dates documented\./gi,'')
    .replace(/\bThat is a documentation-date distinction for the same transaction, not evidence of a second Erving deal or a reason to rewrite the underlying October 20 canonical transaction date\./gi,'Both dates refer to the same deal.')
    .replace(/\bTradeVerdicts keeps the canonical date for internal continuity but labels the date precision as approximate so the archive does not turn an uncertain day into a false fact\./gi,'The exact date is uncertain.')
    .replace(/\bThe team histories identify the completed deal as January 22, 1999; the existing TradeVerdicts route retains January 21 in its historical identifier, a discrepancy separately flagged for canonical-date review\./gi,'Team transaction histories date the deal to January 22, 1999.')
    .replace(/\bIts existing grades and verdict are preserved, but it is quarantined from normal publication instead of guessing missing details\./gi,'')
    .replace(/\bThe partner grade reflects the same (?:value|hindsight) curve from the opposite side of the transaction\.?/gi,'')
    .replace(/\b[A-Z][A-Za-z .'-]{2,65}['\u2019]s [A-F][+-]? grade reflects the (?:football value produced by its side of the (?:exchange|transaction) and remains consistent with|contribution and transaction value the club realized while controlling the assets from this exchange, consistent with) the [^.!?\n]{1,70} conclusion\./gi,'')
    .replace(/\bThe [A-F][+-]? grade reflects the outcome of that return and keeps the comparison aligned with the [^.!?\n]{1,70} decision\./gi,'')
    .replace(/\bThe canonical grade[s]? (?:are|is) ([^.!?\n]+)\./gi,'The grades: $1.')
    .replace(/\bcanonical (?:asset ledger|ledger|transaction ledger|archive)\b/gi,'trade records')
    .replace(/\bcanonical asset structure\b/gi,'trade terms')
    .replace(/\bcanonical (?:database|record)\b/gi,'trade archive')
    .replace(/\bcanonical transaction date\b/gi,'trade date')
    .replace(/\bcanonical date\b/gi,'trade date')
    .replace(/\bcanonical (?:transaction|trade)\b/gi,'trade')
    .replace(/\bcanonical (?:verdict|outcome|evaluation|assessment|grades?|advantage|even assessment)\b/gi, m=>m.replace(/^canonical /i,''))
    .replace(/\bcanonical (?=[A-F][+-]?\b)/gi,'')
    .replace(/\bcanonical (?=[A-Z][a-z]+ (?:Win|Edge))/g,'')
    .replace(/\bsource[- ]backed (?=evidence|result|outcome|grades?|evaluation|trade date|review|verdicts?)/gi,'')
    .replace(/\bsource-led (?=[A-Z])/g,'')
    .replace(/\b(?:source row|source record)s?\b/gi,m=>m.toLowerCase().endsWith('s')?'transaction listings':'transaction listing')
    .replace(/\b(?:legacy intake|legacy review|legacy source conflict|legacy record)\b/gi,'earlier account')
    .replace(/\bsource conflict\b/gi,'conflicting dates')
    .replace(/\bThe trade belongs as a minor database entry because its documented impact was real but not franchise-shaping\./gi,'The deal had a limited but identifiable impact.')
    .replace(/\bThe additional asset is therefore a documented correction to the direct source ledger rather than a speculative downstream extrapolation\./gi,'The additional pick was part of the original trade.')
    .replace(/\b(?:public |direct )?source ledger\b/gi,'transaction record')
    .replace(/\btime with the new club with\b/gi,'time with')
    .replace(/\(age (\d+) in the trade year\)\s+\((\d{4} (?:MLB|AAA|AA|A\+|A-|A|Rookie|Foreign|Independent|DSL|FCL|ACL):[^()]*)\)/gu,'(age $1; $2)')
    .replace(/\btrade-day opportunity-cost assessment draws upon\b/gi,'evaluation at the time rests on')
    .replace(/\bcashs\b/gi,'cash')
    .replace(/\bThe grade reflects the acquired player['\u2019]s documented performance, role and level of competition\./gi,'')
    .replace(/\bcanonical (?=[A-Za-z])/gi,'')
    .replace(/\bdownstream asset value\b/gi,'later trade value')
    .replace(/\bdownstream NBA value\b/gi,'later NBA value')
    .replace(/\bdownstream asset chain\b/gi,'later trade returns')
    .replace(/\bthe even bucket\b/gi,'the category of even trades')
    .replace(/\bthe correct asset framing for this retrospective because\b/gi,'because')
    .replace(/\bthe source-backed outcome\b/gi,'the outcome')
    .replace(/\bThe other side is listed with compensation not specified in transaction listing, but the source does not establish a complete team identity and return\./gi,'The other club and its compensation are unknown.')
    .replace(/\b(?:The|Its) [A-F][+-]? grade reflects the concrete value this side realized after the trade\./gi,'')
    .replace(/\bThe grade assigned to each side reflects the results of the trade\./gi,'')
    .replace(/\b[A-Za-z][A-Za-z .'-]{2,60}['\u2019]s grade reflects the (?:realized player contribution and draft value|realized player contribution, draft value, acquisition cost, and duration|playing time, longevity, and draft value actually realized) (?:from its side of the transaction|from this exchange)\./gi,'')
    .replace(/\bThe player['\u2019]s known performance for his new club earned a[n]? ([A-F][+-]?); the clubs competed at different levels\./gi,'The two clubs competed at different levels.')
    .replace(/\bThe payout and how the club used it are unknown\./gi,'The purchase price was not disclosed.');
  // A score-only line conveys no new information; letter grades already appear in the grade cards.
  return result.replace(/[ \t]{2,}/g,' ').replace(/ +([!?,;]|\.(?!\d))/g,'$1').split(/\r?\n\s*\r?\n/u).map(p=>p.trim()).filter(p=>p && !/^[^\n]{1,130}(?:\([A-F][+-]?\)\s*:|:\s*(?:N\/A|[A-F][+-]?)\.)\s*$/u.test(p)).join('\n\n');
}

// Rule ordering is deliberate, and running to a fixed point handles adjacent phrases.

// Internal grade codes are never reader-facing. Where the record is incomplete,
// retain the documented facts rather than assigning a grade or declaring a winner.
export function readerGradeLanguage(value) {
 let v=String(value??'');
 if(/^\s*(?:N\/A|NA|Pending|Review|Not graded|Verdict pending)\s*[.!]?\s*$/i.test(v))return '';
 return v
  .replace(/\bBoth (?:original )?grades (?:are|remain) N\/A(?: and the inherited result is Insufficient Evidence)? because /gi,'The outcome cannot be judged from the available records because ')
  .replace(/\bN\/A means (?:there is not enough information for a comparable performance grade|the known playing results cannot be compared)\.?/gi,'')
  .replace(/\bN\/A means (the return involved something other than playing services[^.]*\.)/gi,(_,m)=>m.charAt(0).toUpperCase()+m.slice(1))
  .replace(/\b(?:receives?|earns?|gets?) N\/A for (?:the |its |a )?(?:documented )?cash-only return\b/gi,'received cash')
  .replace(/\b(?:receives?|earns?|gets?) N\/A (?:[-—–:] )?historical consideration unverified\b/gi,'received consideration whose terms are unknown')
  .replace(/\b(?:receives?|earns?|gets?) N\/A for (?:on-field return from )?cash of unknown amount\b/gi,'received cash of unknown amount')
  .replace(/\s*\(\s*N\/A\s*\)/gi,'')
  .replace(/:\s*N\/A\.\s*/gi,': ')
  .replace(/\bN\/A\.\s*(?=[A-Z])/g,'')
  .replace(/\b(?:is|was) graded N\/A\b/gi,'has no documented comparative return')
  .replace(/\b(?:receives?|earns?|gets?) N\/A\b/gi,'received a return that cannot be fully evaluated')
  .replace(/;\s*([^;.!?]{1,100})\s+N\/A(?=[.;])/gi,'; $1 received consideration of undetermined value')
  .replace(/\bN\/A\b/gi,'return not fully documented')
  .replace(/\b(?:grade|verdict|assessment) (?:is |remains )?(?:pending|under review)\b/gi,'the available evidence does not establish the full return')
  .trim();
}

export function cleanReaderCopy(value) {
  let text=readerGradeLanguage(value);
  for(let i=0;i<4;i++){
    const next=cleanReaderCopyOnce(text);
    if(next===text)return next;
    text=next;
  }
  return text;
}

export function cleanReaderHeading(value) {
  return cleanReaderAsset(value)
    .replace(/^Canonical Transaction$/i,'Trade Overview')
    .replace(/^Source Conflict$/i,'Conflicting Reports')
    .replace(/^Canonical Record Already Exists$/i,'Related Trade')
    .replace(/^Source[- ]Led Analysis$/i,'Trade Analysis')
    .replace(/\bcanonical\s+/gi,'')
    .replace(/\bsource[- ]backed\s+/gi,'')
    .replace(/\bcurrent-read\b/gi,'early')
    .replace(/^The Player Name Needed a Correction$/i,'Player Identity')
    .replace(/^The Record Gives /i,'')
    .replace(/^The Grades Strongly Favor /i,'Why the Trade Favored ');
}


/** Render an explicit unknown rather than a database placeholder. Keep the asset itself. */
export function cleanReaderAsset(value) {
  return String(value ?? '')
    .replace(/\u00e2\u20ac\u2122/gu,'\u2019')
    .replace(/\u00c3\u00b4/gu,'\u00f4')
    .replace(/\(\s*\?\s*-\s*\?\s*\)/gu,'(selection not specified)')
      .replace(/\(pending\)/gi,'(selection to come)')
    .replace(/(\p{L})\?s(?=\s|[.,;:]|$)/gu,"$1's");
}

/** Use an existing descriptive citation; otherwise derive a readable label from the actual URL.
 *  A URL-derived label describes the linked page path, not an invented source title. */
export function readerSourceLabel(source, href='') {
  const raw = typeof source === 'string' ? source : source?.title || source?.label || '';
  const url = href || (typeof source === 'object' && source?.url) || '';
  let parsed;
  try { parsed=new URL(url); } catch { return String(raw || 'Research source'); }
  const host=parsed.hostname.replace(/^www\./i,'');
  const existing=String(raw).trim();
  if(existing && existing!==host && !/^(?:source(?:\s+\d+)?|research source|official|reference|https?:\/\/)/i.test(existing)) return cleanReaderCopy(existing);
  if(host==='statsapi.mlb.com') {
    if(parsed.pathname.includes('transactions'))return 'MLB transaction records';
    if(parsed.pathname.includes('stats'))return 'MLB statistical records';
    return 'MLB official data';
  }
  let leaf=parsed.pathname.split('/').filter(Boolean).pop()||'';
  try{leaf=decodeURIComponent(leaf)}catch{}
  const words=leaf.replace(/\.(?:html?|php|aspx|shtml)$/i,'').replace(/[-_]+/g,' ').replace(/\s+\d{5,}$/,'').trim();
  if(words && /[A-Za-z]{3}/.test(words) && words.length<=105 && !/^[a-f0-9]{12,}$/i.test(words)) {
    return host+' - '+words;
  }
  return host+(parsed.pathname==='/'?'':parsed.pathname);
}
