import type { ComponentProps } from "react";
import { DungeonModel as Viewer } from "../shared/dungeons/DungeonModel";
import { modelAppearance } from "./modelAppearance";
import models from "./dungeonModels.json";

export function DungeonModel(props: Omit<ComponentProps<typeof Viewer>, "appearance" | "retailDisplay">) {
  const name = props.name.replace(/^\d+ × /, "");
  const row = models[name as keyof typeof models];
  if (!row) return null;
  const displays = "live" in row && row.live ? row.displays.map(retail => ({ retail })) : row.displays;
  return <Viewer {...props} appearance={modelAppearance(displays, "reference" in row && row.reference)} />;
}
