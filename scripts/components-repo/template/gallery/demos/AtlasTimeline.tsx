import { AtlasTimeline } from "../../src";

export default function Example() {
  return <AtlasTimeline entries={[
    { id: "may", title: "12 May", children: "Shield Slam deals 5% more damage." },
    { id: "april", title: "28 April", children: "The Warden has less health." },
    { id: "march", title: "9 March", children: "The north gate opens for everyone." },
  ]} />;
}
