import test from "node:test";
import assert from "node:assert/strict";
import { pickerLocations, rememberSearch, restoreSearch } from "../../components/wow/forever/foreverPickerRestore.ts";
import { validBudget } from "../../components/wow/forever/picker/pickerModel.ts";
import { marketLabel } from "../../components/wow/forever/foreverPickerCopy.ts";
import { allDungeons } from "../../components/wow/forever/instanceFacts.ts";

const hall = "hall-of-thanes";
const job = { id: "a".repeat(32), source: "loot", locations: [hall], slots: [5] };

test("a completed search restores the original slots in all 28 guides and the plain picker", async () => {
  for (const {slug} of allDungeons) {
    const current = {...job, locations:[slug]};
    for (const guide of [slug,null]) {
      const read = async (id:string) => id===current.id ? current : null;
      assert.deepEqual(await restoreSearch(current.id,guide,read),{job:current,slots:[5]});
    }
  }
});

test("reject unrelated results and malformed slot selections", async () => {
  for (const other of [{...job,locations:["uldaman"]},{...job,source:"market"},{id:job.id}]) {
    assert.equal(await restoreSearch(job.id,hall,async()=>other),undefined);
  }
  assert.equal(await restoreSearch(job.id,hall,async()=>null),undefined);
  for(const slots of [[],[1,1],[-1],[17],[0.2]]) {
    assert.equal((await restoreSearch(job.id,hall,async()=>({...job,slots})))?.slots,undefined);
  }
  const combined = {...job,source:"combined",locations:["uldaman",hall],slots:[0,16]};
  assert.deepEqual((await restoreSearch(job.id,hall,async()=>combined))?.slots,[0,16]);
});

test("restore a queued guide job before its first checkpoint and require owner verification", async () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis,"sessionStorage");
  const data = new Map<string,string>();
  Object.defineProperty(globalThis,"sessionStorage",{configurable:true,value:{
    setItem:(key:string,value:string)=>data.set(key,value),getItem:(key:string)=>data.get(key)??null,
  }});
  try {
    rememberSearch(hall,job.id,[5]);
    const other = {...job,id:"b".repeat(32),locations:["uldaman"]};
    const queued = {id:job.id,state:"queued"};
    const read = async (id:string)=>id===job.id?queued:other;
    rememberSearch("",job.id,[4]);
    assert.deepEqual(await restoreSearch(job.id,null,read),{job:queued,slots:[4]});
    assert.equal(await restoreSearch(other.id,null,async()=>null),undefined);
    assert.deepEqual((await restoreSearch(job.id,null,async()=>job))?.slots,[5]);
    assert.deepEqual(await restoreSearch(other.id,hall,read),{job:queued,slots:[5]});
    assert.equal(await restoreSearch(other.id,hall,async id=>id===job.id?null:other),undefined);
    assert.equal(await restoreSearch(undefined,hall,async()=>assert.fail("no active owner")),undefined);
    assert.equal(await restoreSearch(job.id,hall,async()=>({...job,locations:["uldaman"]})),undefined);
  } finally {
    if(descriptor) Object.defineProperty(globalThis,"sessionStorage",descriptor);
    else Reflect.deleteProperty(globalThis,"sessionStorage");
  }
});

test("raid and dungeon guide links both select their own verified drops", async () => {
  const raid = "hyjal-summit";
  const places = [{ id: raid, kind: "raid", count: 191 }, { id: hall, kind: "dungeon", count: 12 }, { id: "empty", kind: "raid", count: 0 }];
  for (const slug of [raid, hall]) assert.equal(pickerLocations(places, slug).guide, slug);
  for (const slug of [null, "empty", "unknown"]) assert.equal(pickerLocations(places, slug).guide, null);
  const { guide } = pickerLocations(places, raid);
  assert.equal(await restoreSearch(job.id, guide, async () => job), undefined);
  const raidJob = { ...job, locations: [raid] };
  assert.deepEqual((await restoreSearch(job.id, guide, async () => raidJob))?.job, raidJob);
});

test("auction choices distinguish rulesets and keep the number first in both languages", () => {
  const name = "Auction House";
  for (const [id, en, ru] of [[110, "PvP", "PvP"], [111, "Normal", "Обычный"], [112, "Hardcore", "Хардкор"]] as const) {
    const house = { id, faction: 1, name };
    assert.equal(marketLabel(house, "en"), `${id} · ${en} · Alliance`);
    assert.equal(marketLabel(house, "ru"), `${id} · ${ru} · Альянс`);
  }
  assert.equal(marketLabel({ id: 120, faction: 2, name }, "ru"), "120 · RP · Орда");
  assert.equal(marketLabel({ id: 125, faction: 3, name }, "en"), "125 · RP-PvP · Blackwater");
  assert.equal(marketLabel({ id: 126, faction: 1, name }, "en"), "126 · Alliance");
  assert.equal(marketLabel({ id: 110, faction: 2, name }, "ru"), "110 · Орда");
});

test("auction budgets accept whole gold within the worker limits", () => {
  for (const value of ["0", "1", "200", "10000000"]) assert.ok(validBudget(value));
  for (const value of ["", "-1", "12.5", "12,5", "10000001", "1e2"]) assert.ok(!validBudget(value));
});

test("the other language receives an isolated picker draft with no imported character data", async () => {
  const { savePickerSwitch, readPickerSwitch, clearPickerSwitch } = await import("../../components/wow/forever/picker/pickerLocale.ts");
  const draft = {
    choice: "mage-fire", source: "market", locations: [], randomProperties: false, house: 110,
    budget: "200", selected: [0], mode: "quick", scenario: "profile" as const, seconds: "120", targets: "1", compare: [],
  };
  for (const lang of ["en", "ru"] as const) {
    const input = { ...draft, profile: "private", inventory: "private", file: "private" };
    savePickerSwitch(lang, hall, input);
    assert.equal(readPickerSwitch(lang, null), undefined);
    assert.equal(readPickerSwitch(lang === "en" ? "ru" : "en", hall), undefined);
    const saved = readPickerSwitch(lang, hall);
    assert.ok(saved && !JSON.stringify(saved).includes("private"));
    for (const [k,v] of Object.entries(draft)) assert.deepEqual(saved[k as keyof typeof saved], v);
    clearPickerSwitch();
    assert.equal(readPickerSwitch(lang, hall), undefined);
    savePickerSwitch(lang, hall, { ...draft, selected: [99] });
    assert.equal(readPickerSwitch(lang, hall), undefined);
    clearPickerSwitch();
  }
});

import { guideDemo, guideProfile, guideSlot } from "../../components/wow/forever/picker/guideProfile.ts";

test("the guide never substitutes a different class or specialization for missing examples", () => {
  const params = new URLSearchParams("dungeon=blackrock-spire&player=mage&spec=arcane");
  const examples = [{id:"warrior-fury"}, {id:"mage-fire"}];
  const arcane = guideProfile(params, "ru")!;
  assert.equal(arcane.label, "Маг · Тайная магия");
  assert.equal(guideDemo(arcane, examples), "");
  assert.equal(guideDemo(arcane, [...examples, {id:"mage-arcane"}]), "mage-arcane");
  params.set("spec", "fire");
  assert.equal(guideDemo(guideProfile(params, "en")!, examples), "mage-fire");
  params.delete("spec");
  assert.equal(guideDemo(guideProfile(params, "en")!, examples), "mage-fire");
  params.delete("dungeon");
  assert.equal(guideProfile(params, "en"), undefined);
});

test("a single loot inventory type selects its simulator slot without guessing a hand or ring", () => {
  for (const [type, index] of [["1", 0], ["16", 3], ["5", 4], ["20", 4], ["17", 14], ["21", 14],
    ["14", 15], ["22", 15], ["23", 15], ["15", 16], ["25", 16], ["26", 16], ["28", 16]] as const) {
    assert.equal(guideSlot(type), index, type);
  }
  for (const type of [null, "", "0", "11", "12", "13", "18", "24", "016", "0x10", "16.0", "16x", "99"]) {
    assert.equal(guideSlot(type), undefined);
  }
});
