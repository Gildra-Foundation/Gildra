import { useState } from "react";
import { AtlasSwitch } from "../../src";

export default function Example() {
  const [on, setOn] = useState(true);
  return (
    <div className="stack">
      <AtlasSwitch label="Compare with last week" checked={on} onCheckedChange={setOn} />
      <AtlasSwitch label="Show names on the map" description="Bosses and quest givers" />
      <AtlasSwitch label="Live prices" disabled />
    </div>
  );
}
