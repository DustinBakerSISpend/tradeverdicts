import {model} from "../nhl/model.mjs";
import {surnameSortedRows,surnameInitial,surnameKey} from "../../utils/archiveDiscovery.mjs";
import {mergeDraftDirectoryRows} from "./player-integration.js";
export const nhlDraftDirectory=surnameSortedRows(mergeDraftDirectoryRows("nhl",model.playerRows.map(p=>({...p,tradeCount:model.byPlayer.get(p.id)?.length||0}))).map(p=>({...p,count:p.tradeCount||0,lastInitial:surnameInitial(p.name),surname:surnameKey(p.name)})));
