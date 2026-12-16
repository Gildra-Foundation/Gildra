import type { ComponentProps } from "react";
import { DungeonModel as Viewer } from "../shared/dungeons/DungeonModel";
import models from "./dungeonModels.json";

export function DungeonModel(props: Omit<ComponentProps<typeof Viewer>, "classic" | "retailDisplay">) {
  const name = props.name.replace(/^\d+ × /, "");
  return <Viewer {...props} classic={models[name as keyof typeof models]} />;
}
