import { AtlasFrame } from "@/components/atlas";
import type { Edition } from "@/lib/arcana/model";
import { Dashboard } from "./Dashboard";

export function AccountPage({lang,edition}:{lang:"en"|"ru";edition?:Edition}) {
  return <AtlasFrame lang={lang} still scene={edition==="forever"?"forever":"wow"}>
    <Dashboard lang={lang} version={edition}/>
  </AtlasFrame>;
}
