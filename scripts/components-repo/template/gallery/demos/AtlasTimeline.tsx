import { AtlasTimeline } from "../../src";

export default function Example() {
  return <AtlasTimeline headingLevel={3} entries={[
    { id: "may", title: "12 May", children: <ul><li>Shield Slam deals 5% more damage.</li><li>Last Stand lasts 12 seconds instead of 15.</li></ul> },
    { id: "april", title: "28 April", children: "The Warden has less health on the hard mode." },
    { id: "march", title: <span lang="ru">9 сентября</span>, children: <span lang="ru">Северные ворота открыты для всех, а не только для тех, кто прошёл цепочку заданий.</span> },
  ]} />;
}
