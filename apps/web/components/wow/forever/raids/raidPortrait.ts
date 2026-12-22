import { modelThumbnail } from "../modelAppearance";
import { raidModels } from "./raidModels";
import { tactics } from "./tactics";

/** The boss's own picture, or the still of its model where the encounter is not open yet. */
export const raidPortrait = (boss: string) => tactics[boss].notes
  ? `/images/wow/forever/raids/${boss.toLowerCase().replaceAll("’", "").replaceAll(" ", "-")}.webp`
  : modelThumbnail(raidModels[boss][0]);
