import names from '../../data/mlb/player-disambiguation.json';
import {teamCatalog,teamLabel} from './archive-data.mjs';
export const playerDisplayName=p=>names[p.slug]?p.name+' ('+names[p.slug]+')':p.name;
const norm=s=>String(s??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase();
const teamLabelCounts=new Map();
for(const c of Object.values(teamCatalog)){const k=norm(c.label);teamLabelCounts.set(k,1+(teamLabelCounts.get(k)||0))}
export function teamArchiveDisplayName(k){
 const c=teamCatalog[k],name=teamLabel(k);
 if(!c||c.category==='mlb'||teamLabelCounts.get(norm(name))<2)return name;
 const years=c.firstYear===c.lastYear?String(c.firstYear):c.firstYear+'-'+c.lastYear;
 return name+' (trades '+years+')';
}
