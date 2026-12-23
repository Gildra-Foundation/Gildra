import { AtlasButton, AtlasLinkButton } from "../../src";
import { LootIcon } from "../../src/icons/game";

export default function Example() {
  return <div className="row"><AtlasButton variant="primary">Save the build</AtlasButton><AtlasButton icon={<LootIcon size={18} />}>Loot</AtlasButton><AtlasLinkButton href="/icons/" variant="ghost">Icons</AtlasLinkButton><AtlasButton disabled>Closed</AtlasButton></div>;
}
