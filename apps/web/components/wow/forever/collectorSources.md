# Dungeon loot observations

Retrieved 2026-12-14 from [EverlookDB](https://everlookdb.com/), client build 1.60.1.71346. For an item ID, use the public JSON representation, for example [2079](https://everlookdb.com/item/2079.json). The numerator and denominator are a snapshot. Later observations can change them.

- For ForeverDB.net and [Efficient Games EG Link](https://github.com/JIVESCORP/eg-link-output-wowf) entries, match classic_db.eg_dropped_by by NPC ID and original source. Use drops and n only where both are positive and their ratio agrees with the published chance after rounding. Exclude Classic estimates, including the unrelated classic_db.dropped_by list. EG Link data is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). ForeverDB.net records are attributed to [ForeverDB.net](https://foreverdb.net/) under [GPL-3.0](https://www.gnu.org/licenses/gpl-3.0.html). The selected numerical observations were regrouped by dungeon and translated. Percentages are recomputed from counts.
- For EverlookDB Collector, use players.dropped_by for the matching NPC, map and corpse. The denominator counts looted corpses. [Alcaz Jailer](https://everlookdb.com/npc/255377/alcaz-jailer) is one recorded source, not a claim that the boots are exclusive. The [Shaper’s Terrace sample](https://everlookdb.com/item/280014.json) belongs only to Tor'Rel (261811).
- To resolve unnamed rows, require the NPC ID in that dungeon's [historical spawn records](https://assets.foreverdungeons.com/fc88df8ff5ac8f89ac3d7e29/catalog.json) or its existing encounter records. Each NPC keeps its own observation. Counts are not official chances.

## NPC matches for 13 unnamed items

Match item ID and looted NPC ID against the Forever Dungeons spawn list of
the same dungeon. Use one row per NPC and retain the original item and gear
metadata. These matches use the December 14 and 15 snapshots of Forever Drop Tables
and ForeverDB Collector identified below. Russian NPC names use the existing
Forever glossary or the matching locale 7 NPC tooltip by ID.

### Forever Drop Tables

Forever Drop Tables contributors, https://github.com/valcheffnet/DropTables
([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)). The extracted
Forever Drop Tables rows in collectorSamples.json are also CC BY-SA 4.0.

Use [snapshot 3609c24](https://github.com/valcheffnet/DropTables/tree/3609c24abbdd7382b30a287094e2d1430bee1eba/data).
Submission 247 adds 17 opened windows from six NPCs in the Ruins of Lordaeron.
Eight item rows change because two NPCs each have two tracked items.
Rebuilt the shared buckets with its tools/build_data.py and checked them
against shared.json. Rebuilt again omitting the blackthornes-mit beta import.
Keep the snapshot's reset dates, submission deduplication and quest exclusions.
For each NPC, sum the item's drops and all opened corpse loot windows across
group-size buckets, including buckets with zero drops. No other feed is added.
This measures observations in opened loot windows only. Kills with no loot
are not visible in these instances. For 280012 only Tor'Rel was observed.

### ForeverDB Collector

For the four pairs in Ruins of Lordaeron and Druid of the Fang in Wailing Caverns use [the December 14 recordings](https://github.com/foreverfraddons/forever-db/tree/cfb0d81d9c94b7389cd2eb33f73ed75a15a286fd/combed).
Sum loot["c:<npc>"].i[item] and loot["c:<npc>"].n across those recordings
following tools/build.py merge_recordings. Keep them separate from Drop Tables
and from the similarly named ForeverDB.net and EverlookDB feeds.

For Druid of the Fang (3840) only [this recording](https://github.com/foreverfraddons/forever-db/blob/cfb0d81d9c94b7389cd2eb33f73ed75a15a286fd/combed/dbc-ua33bbe570418xqmtcxw-e1.DBCollectorData.json)
among 37 files records loot. It has one item 3198 in nine observations.
The [weekly buckets](https://github.com/foreverfraddons/forever-db/blob/cfb0d81d9c94b7389cd2eb33f73ed75a15a286fd/ForeverDB_Collector/DBCollector.lua#L665-L676)
repeat those observations. Rechecking the other four pairs leaves their counts unchanged.

### Recorded drops without a denominator

Data from ForeverDB.net (https://foreverdb.net), GPL-3.0. Checked on 2026-12-15.
In the [BestiaryForever export](https://github.com/soyelchecho/BestiaryForever/blob/96c1f886ed7261ec839bd5d55b9b6f793db52a03/data/creatures.json)
match the item under the NPC ID, require forever=true, rateSrc=forever and seen>0.
Each of these NPCs also appears in the corresponding Forever Dungeons spawn archive.
Six previously unnamed items have the following sources.

| Instance | Item | NPC | Name |
| --- | --- | --- | --- |
| 389 | 14722 | 11324 | Searing Blade Warlock |
| 2959 | 3045 | 246890 | Arcane Manaling |
| 2959 | 4711, 9841 | 247003 | Seeking Remnant |
| 2959 | 15934 | 255066 | Fallen Mage |
| 3065 | 3205 | 263396 | Dark Iron Looter |

[ForeverDB 0.91.0](https://www.curseforge.com/wow/addons/foreverdb/files/10233221)
also names Ragefire Trogg (11318) for 14722 in ForeverDB_Helper/Data/Dungeons.lua
under instance 389. Retain the separate source without borrowing the warlock count.
The 3205 entry for Skeletal Miner belongs to map 36. The 14171 rate in the same
release belongs to Captain Greenskin in map 36, so Shadowfang Keep still has no source.

The same export records Defias Strip Miner (4416, item 3184), Aku'mai Snapjaw
(4825, 1454), Twilight Loreseeker (4812, 14182) and Mechano-Flamewalker (6226,
5214). For Wolf Master Nandos (3927), use ForeverDB/Data/Loot.lua in release
0.91.0. The entry 3212:0:f:2::4 indicates four sightings with no kill count.
Never combine these sightings with another feed's denominator or interpret the
unknown percentage as zero. Verog (3395) and Tunnel Rat Digger (1175) lack a
matching instance record in the reviewed archives, so omit their counts.

## Group loot and recording checks, 15 December 2026

[ForeverDB Collector snapshot](https://github.com/foreverfraddons/forever-db/tree/05997533d604b07bdc8754808c06a72e9ae445aa/combed)
has 40 combed files. Rechecking all 40 preserved the five older observations.
Count each file once and omit the weekly buckets and incoming copies.

[EG Link](https://github.com/JIVESCORP/eg-link-output-wowf/tree/cc1a3c7a35079b9d1b5e4fdbbd742d7fbaad036a/data/wowf)
by Efficient Games, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
For groupBuild rows use loot.json for that specific build, keyed by
sources["npc:<ID>|group"]. Report the item's drops over windows, without
an estimated percentage. An opened window does not represent every kill.
Keep other builds and other NPCs separate. Names use the Forever client and
the existing localization glossary. Only accept NPCs on the same dungeon
map in the [spawn archive](https://assets.foreverdungeons.com/fc88df8ff5ac8f89ac3d7e29/catalog.json).

Deadmines: item 3184 on Goblin Shipbuilder (3947), one of one in Collector.
Defias Overseer (634) has 10401 in one of two EG Link windows in build 70938.
Dire Maul: item 4500 on Gordok Warlock (11448), one of eight in Collector.
Keep separate rows for the original sources with unknown odds.

Wailing Caverns: group build 70790 records item 14129 from both 3636 and
3840, item 15307 from 3840 and item 14565 from 3674. For item 12053 use
build 71346 and NPC 3840. Build 70938 also records 7556 from 4850 in
Uldaman and 14840 from 5650 in Zul'Farrak.

## Corrected sources for shared URLs

In Ruins of Lordaeron, item 3195 occurs once in three Collector observations
of Fallen Necromancer (255964). In Hall of Thanes, item 6557 occurs once in
22 group windows for Enraged Apparition (263389) in EG Link build 71139.
The previously listed Verog and Tunnel Rat Digger have no matching spawn
in their respective instances. Resolve legacy filters within those two
guides only. No frequency was transferred between enemies.

## December 15 item-level checks

[EverlookDB item 9771](https://everlookdb.com/item/9771.json) attributes
one drop in 31 observations to NPC 6243 in instance 1604. This is the
ForeverDB.net row under classic_db.eg_dropped_by, build 1.60.1.71346.
The historical guide key Geilhast and the client spelling Gelihast refer
to this same NPC. Keep the existing URL key.

For 10401 (Gilnid), 15928 (Herod) and 8144 (Galgann Firehammer) the
ForeverDB.net rows carry the EverlookDB est flag. The API describes it
as a small sample. Preserve the observed counts and withhold the percent.

EverlookDB Collector corpse observations, same client build. Require
players.dropped_by.source = npc, how = corpse and matching map and NPC:
11981 on 3840 (43), 9771 on 4809 (48) and 10374 on 10418 (329).

Six further ForeverDB.net records in the same API are 3184 on 644 (799),
14129 and 14565 on 3669 (796), 9802 on 3927 (800), 15259 on 4832 and 14182
on 4830 (1604). Require a matching Forever instance and a positive drop
count with a denominator consistent with the published ratio.
