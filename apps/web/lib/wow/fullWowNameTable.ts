import { sourceNames } from "./sourceNames";
import { sourceNpcNames } from "./sourceNpcNames";
import { sourceSpellNames } from "./sourceSpellNames";
import { sourceNameMap, type WowNameTable } from "./wowNameTable";

// Every confirmed name (~100 KB): for server code only, a client page must not import it.

export const fullWowNameTable: WowNameTable = {
  source: sourceNameMap(sourceNames),
  npc: sourceNpcNames,
  spell: sourceSpellNames,
};
