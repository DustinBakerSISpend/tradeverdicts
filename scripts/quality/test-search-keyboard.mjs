import assert from "node:assert/strict";
import {preferredSearchDestination} from "../../src/utils/searchKeyboard.mjs";

const row=(name,path,aliases=[])=>({name,path,aliases});
const pick=(rows,q)=>preferredSearchDestination(rows,q,r=>[r.name,...r.aliases],r=>r.path);
const rows=[row("Kwesi Adofo-Mensah","/gms/kwesi-adofo-mensah/"),row("Ozzie Newsome","/gms/ozzie-newsome/")];
assert.equal(pick(rows,"KWESI ADOFO MENSAH"),rows[0].path);
assert.equal(pick([rows[0]],"kwesi"),rows[0].path);
assert.equal(pick(rows,"minnesota"),null);
assert.equal(pick([rows[0]],""),null);
assert.equal(pick([],"kwesi"),null);
assert.equal(pick([row("John Williams","/one/"),row("John Williams","/two/")],"John Williams"),null);
assert.equal(pick([row("Nikola Joki\u0107","/one/"),row("Nikola Joki\u0107 Jr.","/two/")],"Nikola Jokic"),"/one/");
assert.equal(pick([row("John Williams","/same/"),row("John Williams","/same/")],"John Williams"),"/same/");
assert.equal(pick([row("Earvin Johnson","/magic/",["Magic Johnson"]),row("Magic Johnson Jr.","/other/")],"Magic Johnson"),"/magic/");
console.log("Search keyboard destination regression: PASS.");
