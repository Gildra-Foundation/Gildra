import { AtlasButton, notify } from "../../src";

export default function Example() {
  return <AtlasButton onClick={() => notify("Build saved")}>Save the build</AtlasButton>;
}
