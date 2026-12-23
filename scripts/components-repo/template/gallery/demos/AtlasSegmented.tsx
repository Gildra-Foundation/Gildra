import { useState } from "react";
import { AtlasSegmented } from "../../src";

export default function Example() {
  const [role, setRole] = useState("all");
  return <AtlasSegmented aria-label="Role" value={role} onValueChange={setRole} options={[{ value: "all", label: "All" }, { value: "tank", label: "Tank" }, { value: "healer", label: "Healer" }, { value: "damage", label: "Damage" }]} />;
}
