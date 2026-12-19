import { redirect } from "next/navigation";
import { guideSlot } from "@/lib/wow/guideSlot";

export default async function CharactersPage({searchParams}:{searchParams:Promise<{lootSlot?:string|string[]}>}) {
  const {lootSlot}=await searchParams;
  const slot=typeof lootSlot==="string" && guideSlot(new URLSearchParams({lootSlot}).toString());
  redirect("/account/retail"+(slot?"?lootSlot="+slot:"")+"#characters");
}
