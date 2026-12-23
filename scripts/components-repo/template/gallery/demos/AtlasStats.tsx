import { AtlasStats } from "../../src";

export default function Example() {
  return <AtlasStats label="This week" items={[{ value: "+21", label: "best key" }, { value: 8, label: "routes" }, { value: "31:40", label: "average time" }, { value: "4%", label: "of groups" }]} />;
}
