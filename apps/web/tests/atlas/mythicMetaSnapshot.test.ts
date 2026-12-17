import test from "node:test";
import assert from "node:assert/strict";
import { mythicPlusMetaView, type MythicPlusMetaPayload } from "../../lib/games/wow/mythicPlusMetaView.ts";

test("current-week cards and trend use matching period metrics without replacing history", () => {
  const week = { period_id:1094, week:18, average_key:16.9, specs:[], source_url:"", gini:{all:0,dps:0,tank:0,healer:0} };
  const payload: MythicPlusMetaPayload = {
    schema_version:1, source_name:"", source_url:"", fetched_at:"",
    seasons:[{slug:"midnight-season-2", label:"", source_url:"", weeks:[week,{...week,period_id:1093,week:17}]}],
    current_period:{period_id:1094, week:18, season:"", average_key:16.8, affixes:[],keys:2000,characters:7000,unique_characters:6492,source_url:""},
  };
  const result = mythicPlusMetaView(payload);
  assert.equal(result?.week.averageKey,16.8);
  assert.deepEqual(result?.weeks.map(w=>w.averageKey),[16.9,16.8]);
  payload.current_period!.period_id++;
  assert.equal(mythicPlusMetaView(payload)?.week.averageKey,16.9);
  assert.equal(mythicPlusMetaView(payload)?.period,null);
});
