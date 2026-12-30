export function recentNflMetricRows(p) {
 const s=p?.recentStats;if(!s)return [];
 const out=[];
 const add=(label,v,{positive=false}={})=>{if(typeof v==="number"&&Number.isFinite(v)&&(!positive||v>0))out.push({label,value:v})};
 const pos=String(p.position||"").toUpperCase();
 if(pos==="QB"){
  add("Passing yards",s.passingYards,{positive:true});add("Passing TDs",s.passingTDs);add("Interceptions thrown",s.passingInterceptions);add("Rushing yards",s.rushingYards,{positive:true});
 } else if(["RB","FB","HB","B"].includes(pos)){
  add("Rushing yards",s.rushingYards);add("Receiving yards",s.receivingYards);add("Total TDs",typeof s.rushingTDs==="number"&&typeof s.receivingTDs==="number"?s.rushingTDs+s.receivingTDs:null);add("Receptions",s.receptions);
 } else if(["WR","TE","SE","FL","REC"].includes(pos)){
  add("Receptions",s.receptions);add("Receiving yards",s.receivingYards);add("Receiving TDs",s.receivingTDs);
 } else if(["OL","OT","OG","C","G","T","IOL"].includes(pos)){
  add("Offensive snaps",s.offensiveSnaps,{positive:true});
  add("Games with 50%+ snaps",s.halfSnapGames,{positive:true});
 } else if(pos==="K"){
  if(typeof s.fieldGoalsMade==="number"&&typeof s.fieldGoalsAttempted==="number"&&s.fieldGoalsAttempted>0)out.push({label:"Field goals",value:s.fieldGoalsMade+"/"+s.fieldGoalsAttempted});
 } else if(pos==="P"){
  add("Punts",s.punts,{positive:true});
 } else if(["DE","DL","DT","NT","EDGE","LB","ILB","OLB","CB","DB","FS","SS","S","SAF"].includes(pos)){
  add("Tackles",s.tackles,{positive:true});add("Sacks",s.sacks,{positive:true});add("Interceptions",s.interceptions,{positive:true});add("Passes defended",s.passesDefended,{positive:true});
  if(out.length<4)add("Defensive snaps",s.defensiveSnaps,{positive:true});
 }
 if(typeof s.officialStarts==="number"&&s.officialStarts>0) add("Starts",s.officialStarts);
 if(out.length<3)add("Special teams snaps",s.specialTeamsSnaps,{positive:true});
 if(out.length<4){add("Return yards",typeof s.kickoffReturnYards==="number"&&typeof s.puntReturnYards==="number"?s.kickoffReturnYards+s.puntReturnYards:null,{positive:true})}
 return out.slice(0,5);
}


export function recentNbaMetricRows(p) {
 const t=p?.recentStats?.totals;if(!t||!t.games)return [];
 const out=[];
 const add=(label,value)=>{if(typeof value==="number"&&Number.isFinite(value))out.push({label,value:value.toFixed(1)})};
 add("Minutes per game",t.minutesPerGame);
 if(t.fga>0&&typeof t.fgPct==="number")out.push({label:"Field goal %",value:t.fgPct.toFixed(1)+"%"});
 if(t.threePointAttempts>=10&&typeof t.threePointPct==="number")out.push({label:"3-point %",value:t.threePointPct.toFixed(1)+"%"});
 return out;
}
export function recentNbaSeasonLine(p) {
 if(p?.year!==2025)return "";
 const s=p.recentStats?.seasons?.find(t=>t.season==="2026-27");
 if(!s||!s.games)return "";
 const pieces=[];
 for(const [key,label] of [["pointsPerGame","PTS"],["reboundsPerGame","REB"],["assistsPerGame","AST"],["minutesPerGame","MIN"]])if(typeof s[key]==="number"&&Number.isFinite(s[key]))pieces.push(s[key].toFixed(1)+" "+label);
 return "2026-27 with drafting club: "+pieces.join(", ")+" per game in "+s.games+" games.";
}

