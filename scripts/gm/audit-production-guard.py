"""Verify that a production build exposes none of the private draft or GM feature routes."""
from pathlib import Path
import json,re
root=Path(__file__).resolve().parents[2]
dist=root/'dist'
if not (dist/'index.html').exists():raise SystemExit('No production build to check')
errors=[]
for prefix in ['', 'nba/','mlb/','nhl/']:
 p=dist/prefix
 for folder in ['draft','gms']:
  if (p/folder).exists():errors.append('Private route directory exists '+str(p/folder))
 for team in (p/'teams').glob('*'):
  if (team/'draft').exists():errors.append('Private class directory exists '+str(team/'draft'))
 for file in [p/'index.html']:
  if file.exists():
   s=file.read_text(encoding='utf8')
   if re.search(r'href="(?:/(?:nba|mlb|nhl))?/(?:gms|draft)/',s):errors.append('Private navigation link in '+str(file))
for p in dist.glob('sitemap*.xml'):
 s=p.read_text(encoding='utf8')
 if re.search(r'<loc>https?://[^/]+(?:/(?:nba|mlb|nhl))?/(?:draft|gms)(?:/|<)',s):errors.append('Private sitemap entry '+p.name)
 if re.search(r'<loc>https?://[^/]+(?:/(?:nba|mlb|nhl))?/teams/[^/]+/draft(?:/|<)',s):errors.append('Private class sitemap entry '+p.name)
for p in [dist/'master-search-index.json',dist/'mlb/search-data.json',dist/'nhl/search-data.json']:
 if p.exists():
  s=p.read_text(encoding='utf8')
  if re.search(r'"(?:path|href|url)"\s*:\s*"(?:/(?:nba|mlb|nhl))?/(?:draft|gms)/',s):errors.append('Private search path '+p.name)
# Check public client assets as well as routes. Private annual data must never
# be bundled or serialized, even if an accidental link isn't present.
count=0; assetCount=0
for file in dist.rglob('*'):
 if file.name=='index.html':count+=1
 if file.suffix not in ('.js','.json','.mjs') or not file.is_file():continue
 assetCount+=1
 try:data=file.read_text(encoding='utf8')
 except UnicodeDecodeError:continue
 if re.search(r"[\"'](?:selectionId|existingTradeSlug|gmComparable|tenureIds)[\"']\s*:",data):
  errors.append('Private source data in public asset '+str(file.relative_to(dist)))
print(json.dumps({'publicHtmlPages':count,'clientAssetsChecked':assetCount,'privateRouteLeaks':errors,'status':'PASS' if not errors else 'FAIL'}))
if errors:raise SystemExit(1)
