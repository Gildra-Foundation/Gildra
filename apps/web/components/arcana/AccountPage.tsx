import type { CSSProperties } from "react";
import { WOW_UI_TEXTURES } from "@/lib/games/wow/assets";
import { AtlasFrame } from "@/components/atlas";
import type { Edition } from "@/lib/arcana/model";
import { Dashboard } from "./Dashboard";

export function AccountPage({lang,edition}:{lang:"en"|"ru";edition?:Edition}) {
  return <AtlasFrame lang={lang} still scene={edition==="forever"?"forever":"wow"}>
    <div style={{"--arcana-flourish":`url("${WOW_UI_TEXTURES.flourish}")`} as CSSProperties}>
      <Dashboard lang={lang} version={edition}/>
    </div>
  </AtlasFrame>;
}
