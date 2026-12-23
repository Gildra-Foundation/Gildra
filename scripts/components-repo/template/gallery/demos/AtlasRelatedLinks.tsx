import { AtlasRelatedLinks } from "../../src";
import { GearIcon, LeaderboardIcon, TalentsIcon } from "../../src/icons/sections";

export default function Example() {
  return <AtlasRelatedLinks label="Related" links={[{ href: "#talents", label: "Talents", icon: <TalentsIcon size={18} /> }, { href: "#gear", label: "Gear", icon: <GearIcon size={18} /> }, { href: "#leaders", label: "Leaderboard", icon: <LeaderboardIcon size={18} /> }]} />;
}
