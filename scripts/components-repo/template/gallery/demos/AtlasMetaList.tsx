import { AtlasMetaList } from "../../src";
import { LootIcon, TimerIcon } from "../../src/icons/game";

export default function Example() {
  return <AtlasMetaList columns={2} items={[
    { icon: <TimerIcon size={18} />, label: "Timer", value: "32:00" },
    { icon: <LootIcon size={18} />, label: "Reward", value: "Item level 272" },
    { label: "Zone", value: "Silver coast" },
    { label: "Group", value: "5 players" },
  ]} />;
}
