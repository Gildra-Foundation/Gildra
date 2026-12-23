import { FooterNavigation } from "@/components/atlas/FooterNavigation";
import { AtlasFrame } from "@/components/atlas";
import type { Edition } from "@/lib/arcana/model";
import { raidHubEntries } from "@/components/wow/raid/raidHubData";
import { foreverRaids, raidEncounters } from "@/components/wow/forever/instanceData";
import { tactics } from "@/components/wow/forever/raids/tactics";
import { instanceName } from "@/components/wow/forever/instanceLocalization";
import { Dashboard } from "./Dashboard";

export function AccountPage({lang,edition,characterId}:{lang:"en"|"ru";edition?:Edition;characterId?:string}) {
  const raids = {
    retail: raidHubEntries.filter(r=>r.section==="current").map(r=>({
      slug:r.slug, name:r.names[lang],
      bosses:r.bosses.map(b=>({id:r.slug+"/"+b.slug,name:b.names[lang]}))
    })),
    forever:foreverRaids.map(r=>({
      slug:r.id,name:instanceName(r.name,lang),
      bosses:raidEncounters[r.id].map(b=>({id:r.id+"/"+b,name:lang==="ru"?tactics[b]?.ru??b:b}))
    }))
  };
  return <AtlasFrame lang={lang} scene={edition==="forever"?"forever":"wow"}
    footer={{ links: <FooterNavigation locale={lang} forever={edition === "forever"} /> }}>
    <Dashboard characterId={characterId} lang={lang} version={edition} raids={raids}/>
  </AtlasFrame>;
}
