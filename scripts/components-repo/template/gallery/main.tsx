import "@fontsource-variable/inter";
import "@fontsource-variable/alegreya";
import "../src/tokens.css";
import "./gallery.css";
import { createRoot } from "react-dom/client";
import { atlasBridgeClassName, atlasRootAttributes } from "../src/atlasRoot";
import { AtlasValyroScope } from "../src/AtlasValyroScope";
import { Gallery } from "./Gallery";

const root = document.documentElement;
root.classList.add(...atlasBridgeClassName.split(" "));
for (const [name, value] of Object.entries(atlasRootAttributes)) root.setAttribute(name, value);

createRoot(document.getElementById("root")!).render(
  <AtlasValyroScope root locale="en-GB" className="gildra-atlas gallery"><Gallery /></AtlasValyroScope>,
);
