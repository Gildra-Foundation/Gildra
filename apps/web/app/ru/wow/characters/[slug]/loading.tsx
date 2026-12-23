import { AtlasFrame } from "@/components/atlas";
import { Skeleton } from "@/components/arcana/Skeleton";

export default function Loading() {
  return <AtlasFrame lang="ru" scene="wow"><Skeleton ru={true} title="Мои персонажи"/></AtlasFrame>;
}
