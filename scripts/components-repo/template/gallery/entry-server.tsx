import { renderToString } from "react-dom/server";
import { App, lost, routes } from "./App";
import { atlasBridgeClassName, atlasRootAttributes } from "../src/atlasRoot";
import { motionPreferenceScript } from "../src/motionPreference";

export const paths = Object.keys(routes);
export const root = { className: atlasBridgeClassName, attributes: atlasRootAttributes, script: motionPreferenceScript };
export function render(path: string) {
  const { title, description } = (routes[path] ?? lost)();
  return { title, description, html: renderToString(<App path={path} />) };
}
