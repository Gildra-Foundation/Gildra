import type { CSSProperties } from "react";
import { WOW_UI_TEXTURES } from "@/lib/games/wow/assets";
import { AtlasFrame } from "@/components/atlas";
import type { Edition } from "@/lib/arcana/model";
import { raidHubEntries } from "@/components/wow/raid/raidHubData";
import { foreverRaids, raidEncounters } from "@/components/wow/forever/instanceData";
import { tactics } from "@/components/wow/forever/raids/tactics";
import { instanceName } from "@/components/wow/forever/instanceLocalization";
import { Dashboard } from "./Dashboard";

export function AccountPage({lang,edition}:{lang:"en"|"ru";edition?:Edition}) {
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
  return <AtlasFrame lang={lang} still scene={edition==="forever"?"forever":"wow"}>
    <div style={{"--arcana-flourish":`url("${WOW_UI_TEXTURES.flourish}")`} as CSSProperties}>
      <Dashboard lang={lang} version={edition} raids={raids}/>
    </div>
  </AtlasFrame>;
}
