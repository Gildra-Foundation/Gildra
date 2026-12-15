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
