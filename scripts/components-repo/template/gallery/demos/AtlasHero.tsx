import { AtlasHero, AtlasLinkButton } from "../../src";

export const wide = true;

export default function Example() {
  return <AtlasHero
    as="h2" title="Frost Mage" lede="Slow, shatter, repeat." emblem={<img src="/thumbs/crests/specializations/frost-mage.webp" alt="" />}
    breadcrumbs={[{ label: "Classes", href: "#classes" }, { label: "Mage", href: "#mage" }, { label: "Frost" }]}
    actions={<AtlasLinkButton href="#talents" variant="primary">Talents</AtlasLinkButton>}
    stats={[{ value: "A", label: "tier" }, { value: "+21", label: "best key" }, { value: "4%", label: "of groups" }]}
  />;
}
