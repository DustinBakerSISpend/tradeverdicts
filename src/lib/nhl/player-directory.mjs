export const NHL_PLAYER_PAGE_SIZE=120;
export function getNhlLastInitial(name){
 const parts=String(name||"").trim().replace(/\s*\([^()]*\)\s*$/u,"").split(/\s+/u);
 const tail=parts.at(-1)||"";
 const last=parts.length>=3&&/^(?:Jr\.?|Sr\.?|II|III|IV|V)$/iu.test(tail)?parts.at(-2):tail;
 const first=last.normalize("NFKD").replace(/\p{M}/gu,"").replace(/[^\p{L}]/gu,"").charAt(0).toUpperCase();
 return /^[A-Z]$/.test(first)?first:"";
}
export function nhlPlayerDirectoryRows(model){
 return model.playerRows.map(p=>({type:"player",name:p.name,slug:p.slug,lastInitial:getNhlLastInitial(p.name),count:model.byPlayer.get(p.id).length,aliases:p.aliases||[]}));
}
