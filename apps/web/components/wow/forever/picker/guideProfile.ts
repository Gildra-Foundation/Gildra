import { classTrees, foreverClasses } from "@/lib/data/wow/foreverRoster";
import { foreverWireSlots } from "@/lib/wow/gear/slots";
import type { Lang } from "@/lib/i18n-paths";

export function guideProfile(params: Pick<URLSearchParams, "get">, lang: Lang) {
  const player = foreverClasses.find(row => row.slug === params.get("player"));
  if (!player || !params.get("dungeon")) return;
  const spec = classTrees[player.slug].find(row => row.slug === params.get("spec"));
  return {
    player: player.slug,
    spec: spec?.slug,
    label: [player.name[lang], spec?.name[lang]].filter(Boolean).join(" · "),
  };
}

export function guideDemo(guide: NonNullable<ReturnType<typeof guideProfile>>, profiles: readonly {id:string}[]) {
  const prefix = guide.player + "-";
  return profiles.find(({id}) => guide.spec ? id === prefix + guide.spec : id.startsWith(prefix))?.id ?? "";
}

// Rings, trinkets and generic one-handers fit either side. Leave those choices to the player.
const singleSlots: Partial<Record<number, typeof foreverWireSlots[number]>> = {
  1: "Head", 2: "Neck", 3: "Shoulder", 5: "Chest", 6: "Waist", 7: "Legs", 8: "Feet", 9: "Wrist",
  10: "Hands", 14: "OffHand", 15: "Ranged", 16: "Back", 17: "MainHand", 20: "Chest", 21: "MainHand",
  22: "OffHand", 23: "OffHand", 25: "Ranged", 26: "Ranged", 28: "Ranged",
};

export function guideSlot(inventoryType: string | null) {
  if (!inventoryType || !/^[1-9]\d?$/.test(inventoryType)) return;
  const slot = singleSlots[Number(inventoryType)];
  if (slot) return foreverWireSlots.indexOf(slot);
}
