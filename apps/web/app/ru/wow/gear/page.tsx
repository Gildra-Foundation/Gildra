import { permanentRedirect } from "next/navigation";
import { guideSlot } from "@/lib/wow/guideSlot";

export default async function Page({ searchParams }: { searchParams: Promise<{ lootSlot?: string | string[] }> }) {
  const { lootSlot } = await searchParams;
  const slot = typeof lootSlot === "string" && guideSlot(new URLSearchParams({ lootSlot }).toString());
  permanentRedirect(`/ru/account/retail${slot ? `?lootSlot=${slot}` : ""}#characters`);
}
