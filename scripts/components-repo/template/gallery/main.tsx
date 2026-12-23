import "@fontsource-variable/inter";
import "@fontsource-variable/alegreya";
import "../src/tokens.css";
import "./gallery.css";
import { createRoot, hydrateRoot } from "react-dom/client";
import { atlasBridgeClassName, atlasRootAttributes } from "../src/atlasRoot";
import { App } from "./App";

const html = document.documentElement;
html.classList.add(...atlasBridgeClassName.split(" "));
for (const [name, value] of Object.entries(atlasRootAttributes)) html.setAttribute(name, value);

const root = document.getElementById("root")!;
const page = <App path={location.pathname.replace(/\/?(index\.html)?$/, "/")} />;
if (root.hasChildNodes()) hydrateRoot(root, page);
else createRoot(root).render(page);
