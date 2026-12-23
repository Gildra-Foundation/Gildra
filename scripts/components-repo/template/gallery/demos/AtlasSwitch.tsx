import { useState } from "react";
import { AtlasSwitch } from "../../src";

export default function Example() {
  const [on, setOn] = useState(true);
  return <AtlasSwitch label="Compare with last week" checked={on} onCheckedChange={setOn} />;
}
