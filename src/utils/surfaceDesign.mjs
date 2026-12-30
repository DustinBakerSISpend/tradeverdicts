// Stable reader-facing page families; colors remain in the league themes.
export function surfaceDesign(pathname) {
 const p=String(pathname||'/').split('?')[0].split('/').filter(Boolean);
 if(['nfl','nba','mlb','nhl'].includes(p[0]))p.shift();
 const [section,slug,sub]=p;
 if(!section)return 'home';
 if(section==='draft'||(section==='teams'&&sub==='draft'))return 'draft';
 if(section==='gms')return 'gm';
 if(section==='trades'){
  if(!slug||slug==='page')return 'archive';
  if(['blockbusters','disasters','lopsided','lopsided-wins','most-lopsided','even'].includes(slug))return 'ranking';
  return 'trade';
 }
 if(section==='teams')return !slug?'teams':sub==='trades'?'matchup-detail':'team';
 if(section==='players')return !slug||slug==='page'?'players':'player';
 if(section==='team-to-team-trade-history')return slug?'matchup-detail':'matchup';
 if(section==='browse-by-year')return slug?'archive':'year';
 if(section==='search'||section==='master-search')return 'search';
 if(section==='most-traded-players')return 'ranking';
 if(section==='trade-deadline'||section==='on-this-day'||section==='other-clubs')return 'archive';
 if(['about','advertising','contact','corrections','faq','methodology','privacy-policy','terms'].includes(section))return 'trust';
 return '';
}
