import { AtlasDisclosure } from "../../src";

export default function Example() {
  return (
    <div className="stack">
      <AtlasDisclosure open summary="Notes for the second boss"><p>Move the group to the left stair before the third wave.</p></AtlasDisclosure>
      <AtlasDisclosure summary="What changes on the hard mode"><p>Two casts to interrupt instead of one.</p></AtlasDisclosure>
    </div>
  );
}
