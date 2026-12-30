export const NHL_PLAYER_PAGE_SIZE=120;
import {surnameInitial,surnameKey} from "../../utils/archiveDiscovery.mjs";
export const getNhlLastInitial=surnameInitial;
export function nhlPlayerDirectoryRows(model){
 return model.playerRows.map(p=>({type:"player",name:p.name,slug:p.slug,lastInitial:getNhlLastInitial(p.name),surname:surnameKey(p.name),count:model.byPlayer.get(p.id).length,aliases:p.aliases||[]}));
}
