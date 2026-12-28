/**
 * Conservative display-only corrections for records that currently use a
 * present-day franchise's full name in an earlier, clearly identified era.
 * Never change archive keys, slug, prose, source evidence or grades.
 *
 * Evidence: MLB franchise history (season names) and official rename timelines:
 * https://www.mlb.com/news/mlb-teams-that-have-changed-their-name
 * https://www.mlb.com/news/los-angeles-angels-team-name-history
 * https://www.mlb.com/news/nationals-team-name-history
 * https://www.mlb.com/news/marlins-team-name-origin
 * https://www.mlb.com/news/tampa-bay-rays-team-name-history
 * https://www.mlb.com/news/featured/boston-braves-brief-life-as-bees
 * https://www.mlb.com/news/houston-astros-team-name-history
 * https://www.mlb.com/rangers/history/timeline-1970s
 * https://www.mlb.com/news/washington-senators-history
 * https://www.mlb.com/news/cincinnati-reds-team-name-origin
 *
 * Season-based naming transitions with ambiguous offseason or qualified date
 * remain untouched. The short generic team name "Athletics" isn't treated as
 * a false geographic label. We only repair explicitly incorrect full names.
 */
const between=(n,a,b)=>n>=a&&n<=b;
const details=t=>{
 const year=Number(String(t.date??t.dateLabel??'').match(/\b(?:18|19|20)\d{2}\b/)?.[0]);
 const p=String(t.datePrecision??'').toLowerCase();
 const exact=typeof t.date==='string'&&t.date.length===10&&!/year|month|approx|qualif|report/.test(p)?t.date:null;
 const month=exact?Number(exact.slice(5,7)):null;
 return {year,exact,month};
};
const before=(exact,cutoff)=>!!exact&&exact<cutoff;
const after=(exact,cutoff)=>!!exact&&exact>=cutoff;
// Use broad April–September certainty in a transition year unless a documented
// exact rename/relocation cutoff is available.
const inSeason=m=>m!=null&&m>=4&&m<=9;
export function historicalLabelCorrection(t,key){
 const old=t.labels?.[key],{year:y,exact:d,month:m}=details(t);
 if(!Number.isFinite(y))return null;
 switch(key){
 case 'los-angeles-angels':
  if(old==='Los Angeles Angels'){
   if(between(y,1966,1995)||y===1996&&inSeason(m))return 'California Angels';
   if(between(y,1998,2003)||(y===1997||y===2004)&&inSeason(m))return 'Anaheim Angels';
   if(between(y,2006,2014)||(y===2005||y===2015)&&inSeason(m))return 'Los Angeles Angels of Anaheim';
  }
  break;
 case 'washington-nationals':
  if(old==='Washington Nationals'&&(between(y,1969,2003)||y===2004&&before(d,'2004-10-01')))return 'Montreal Expos';
  break;
 case 'miami-marlins':
  if(old==='Miami Marlins'&&(between(y,1993,2010)||y===2011&&before(d,'2011-10-01')))return 'Florida Marlins';
  break;
 case 'tampa-bay-rays':
  if(old==='Tampa Bay Rays'&&(between(y,1998,2006)||y===2007&&before(d,'2007-10-01')))return 'Tampa Bay Devil Rays';
  break;
 case 'cleveland-guardians':
  if(old==='Cleveland Guardians'){
   if(between(y,1916,2020)||y===1915&&inSeason(m)||y===2021&&before(d,'2021-11-01'))return 'Cleveland Indians';
   if(between(y,1904,1913)||y===1914&&inSeason(m))return 'Cleveland Naps';
  }
  break;
 case 'san-francisco-giants':
  if(old==='San Francisco Giants'){
   if(between(y,1886,1956)||y===1885&&inSeason(m)||y===1957&&inSeason(m))return 'New York Giants';
   if(y===1883||y===1884&&inSeason(m))return 'New York Gothams';
  }
  break;
 case 'los-angeles-dodgers':
  if(old==='Los Angeles Dodgers'){
   if(between(y,1933,1956)||(y===1932||y===1957)&&inSeason(m))return 'Brooklyn Dodgers';
   if(between(y,1915,1930)||(y===1914||y===1931)&&inSeason(m))return 'Brooklyn Robins';
   if(between(y,1900,1909)||(y===1899||y===1910||y===1913)&&inSeason(m))return 'Brooklyn Superbas';
   if((y===1911||y===1912)&&inSeason(m))return 'Brooklyn Dodgers';
   if(between(y,1892,1894)||(y===1891||y===1895)&&inSeason(m))return 'Brooklyn Grooms';
   if([1888,1889,1890,1896,1897,1898].includes(y)&&inSeason(m))return 'Brooklyn Bridegrooms';
   if([1885,1886,1887].includes(y)&&inSeason(m))return 'Brooklyn Grays';
  }
  break;
 case 'milwaukee-brewers':
  if(old==='Milwaukee Brewers'&&y===1969)return 'Seattle Pilots';
  break;
 case 'atlanta-braves':
  if(old==='Atlanta Braves'){
   if(between(y,1884,1905)||(y===1883||y===1906)&&inSeason(m))return 'Boston Beaneaters';
   if(y===1908||y===1909||(y===1907||y===1910)&&inSeason(m))return 'Boston Doves';
   if(y===1911&&inSeason(m))return 'Boston Rustlers';
   if(between(y,1913,1934)||(y===1912||y===1935)&&inSeason(m))return 'Boston Braves';
   if(between(y,1937,1939)||(y===1936||y===1940)&&inSeason(m))return 'Boston Bees';
   if(between(y,1942,1952)||y===1941&&inSeason(m))return 'Boston Braves';
   if(y===1953&&before(d,'1953-03-13'))return 'Boston Braves';
   if(y===1953&&after(d,'1953-04-01')||between(y,1954,1964)||y===1965&&inSeason(m))return 'Milwaukee Braves';
  }
  break;
 case 'baltimore-orioles':
  if(old==='Baltimore Orioles'){
   if(between(y,1902,1952)||y===1953&&inSeason(m))return 'St. Louis Browns';
   if(y===1901&&inSeason(m))return 'Milwaukee Brewers';
  }
  break;
 case 'texas-rangers':
  if(old==='Texas Rangers'&&(between(y,1961,1970)||y===1971&&before(d,'1971-09-20')))return 'Washington Senators';
  break;
 case 'minnesota-twins':
  if(old==='Minnesota Twins'&&(between(y,1901,1959)||y===1960&&before(d,'1960-10-01')))return 'Washington Senators';
  break;
 case 'houston-astros':
  if(old==='Houston Astros'&&(between(y,1962,1963)||y===1964&&before(d,'1964-12-01')))return 'Houston Colt .45s';
  break;
 case 'boston-red-sox':
  if(old==='Boston Red Sox'&&(between(y,1901,1906)||y===1907&&inSeason(m)))return 'Boston Americans';
  break;
 case 'chicago-cubs':
  if(old==='Chicago Cubs'){
   if(between(y,1877,1888)||y===1889&&inSeason(m))return 'Chicago White Stockings';
   if(between(y,1891,1896)||(y===1890||y===1897)&&inSeason(m))return 'Chicago Colts';
   if(between(y,1899,1901)||(y===1898||y===1902)&&inSeason(m))return 'Chicago Orphans';
  }
  break;
 case 'new-york-yankees':
  if(old==='New York Yankees'&&(between(y,1904,1911)||(y===1903||y===1912)&&inSeason(m)))return 'New York Highlanders';
  break;
 case 'philadelphia-phillies':
  if(old==='Philadelphia Phillies'&&(between(y,1884,1888)||(y===1883||y===1889)&&inSeason(m)))return 'Philadelphia Quakers';
  break;
 case 'pittsburgh-pirates':
  if(old==='Pittsburgh Pirates'&&(between(y,1883,1889)||y===1890&&inSeason(m)))return 'Pittsburgh Alleghenys';
  break;
 case 'st-louis-cardinals':
  if(old==='St. Louis Cardinals'){
   if(between(y,1884,1897)||(y===1883||y===1898)&&inSeason(m))return 'St. Louis Browns';
   if(y===1899&&inSeason(m))return 'St. Louis Perfectos';
  }
  break;
 case 'cincinnati-reds':
  if(old==='Cincinnati Reds'&&(between(y,1954,1957)||y===1958&&inSeason(m)))return 'Cincinnati Redlegs';
  break;
 }
 return null;
}
