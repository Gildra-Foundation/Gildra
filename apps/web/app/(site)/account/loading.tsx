import { AtlasFrame } from "@/components/atlas";
import { Skeleton } from "@/components/arcana/Skeleton";

export default function Loading() {
  return <AtlasFrame lang="en" scene="wow"><Skeleton ru={false} title="My characters"/></AtlasFrame>;
}
