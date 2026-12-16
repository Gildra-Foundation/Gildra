import { ForeverLoading } from "@/components/wow/forever/shared/ForeverLoading";

export default function Loading() {
  return <ForeverLoading lang="ru" page="raids" title="Рейды" variant="cards" count={3} />;
}
