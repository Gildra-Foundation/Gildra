import { ArrowRight } from "lucide-react";
import { AtlasButton, AtlasLinkButton } from "../../src";
import { LootIcon } from "../../src/icons/game";

export default function Example() {
  return (
    <div className="stack">
      <div className="row"><AtlasButton variant="primary">Save the build</AtlasButton><AtlasButton icon={<LootIcon size={18} />}>Loot</AtlasButton><AtlasButton disabled>Closed</AtlasButton><AtlasLinkButton href="/icons/" variant="ghost" iconAfter={<ArrowRight size={16} />}>All icons</AtlasLinkButton></div>
      <div className="row"><AtlasButton size="sm" variant="primary">Apply</AtlasButton><AtlasButton size="sm">Reset</AtlasButton><AtlasButton size="sm" variant="ghost">Cancel</AtlasButton></div>
    </div>
  );
}
