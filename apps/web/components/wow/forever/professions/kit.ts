import { fileIcon } from "@/lib/forever/database/recordIcon";
import { FOREVER_UI_TEXTURES } from "@/lib/games/wow/assets";

export const professionIcon = (fileDataId: number) => fileIcon(fileDataId) ?? FOREVER_UI_TEXTURES.types.recipe;
