# Illustrated floor checks

The reference is the [Forever Dungeons historical snapshot](https://assets.foreverdungeons.com/fc88df8ff5ac8f89ac3d7e29/catalog.json). The dungeon ID in the catalog selects spawns.json. Use the x and y values for the spawn IDs below, with the six frame coefficients from [ForeverDungeonRoutes Pictures.lua](https://github.com/Checkov23/ForeverDungeonRoutes/blob/17b44ec029295307a1ddbf22bb2df2d0bfa8ab73/ForeverDungeonRoutes/Data/Pictures.lua). Convert to percentages of the artwork with 100(ax+by+c) and 100(dx+ey+f). The city floor in our Dalaran guide comes second, after the Underbelly.

Retain a match only within three percent of floor height, weighting horizontal distance by the artwork aspect ratio. Corrections used stationary enemies and an independent route point from the same addon's DefaultRoutes.lua within that tolerance. An archive match applies to the lead creature only. Patrols and conflicting projections remain approximate. A match for a summoned creature only identifies the summon site.

| Guide | Archived spawn IDs |
| --- | --- |
| Alcaz Prison | 48150003 |
| City of Dalaran | 24599900, 24601700, 24600800, 24600300 |
| Excavation Site | 26032600 |
| Hall of Thanes | 21400025, 21400108 |
| Krol’dok Stronghold | 48110000, 48110001, 48110005, 48110007 |
| Ruins of Lordaeron | 21300238 |
| Shaper’s Terrace | 48140002, 48141189, 48141188, 48141261 |
| The Drowned City | 48100000, 48100001, 48100002, 48100008 |

## Encounter aliases and summons

- The [route addon](https://github.com/Checkov23/ForeverDungeonRoutes/blob/17b44ec029295307a1ddbf22bb2df2d0bfa8ab73/ForeverDungeonRoutes/Data/DefaultRoutes.lua) associates encounter 3495 (Infurnus) with Magmatus. Stationary spawn 21400025 (NPC 261316) projects to 72.60%, 49.12% on floor 1030651. The route places the encounter at 72.07%, 47.29% in Dark Iron Ingress.
- Cinder is an optional summon. Stationary spawn 48140002 (NPC 261974) projects to 16.41%, 69.41% on floor 1030011. Encounter 3503 is at 15.82%, 67.50% on the route. The marker identifies the red panel encounter at Ruby Spring.

## Blackrock Spire

For map 229 use the [archived Classic creature table](https://github.com/cmangos/classic-db/blob/master/Full_DB/ClassicDB_1_12_1_z2815.sql.gz). Project with x = 100(10.587 − worldY)/886.839 and y = 100(304.398 − worldX)/591.226. Check elevation against [room boundaries](https://github.com/Checkov23/ForeverDungeonRoutes/blob/17b44ec029295307a1ddbf22bb2df2d0bfa8ab73/ForeverDungeonRoutes/Data/Rooms.lua) and compare with [route points](https://github.com/Checkov23/ForeverDungeonRoutes/blob/17b44ec029295307a1ddbf22bb2df2d0bfa8ab73/ForeverDungeonRoutes/Data/DefaultRoutes.lua).

| Lead | Spawn | Floor | Archive % | Route % |
| --- | --- | --- | --- | --- |
| Vosh'gajin | 2290155 | 3 | 55.56, 71.98 | 55.50, 69.77 |
| Halycon | 2290485 | 5 | 39.32, 84.28 | 37.82, 83.92 |
| Emberseer | 2290394 | 8 | 30.29, 27.03 | 29.96, 26.98 |

Invokers 2290256 and 2290254 are below Vosh'gajin. The two elevated approaches use [Bloodaxe Veterans](https://azeroth.wiki/forever/creatures/bloodaxe-veteran) 2290329 and 2290320 at elevations 70.94 and 77.83. Those packs and Gizrul's arrival remain approximate.

## Shadowfang Keep

The guide's floors 3, 6 and 7 correspond to UI maps 316 (Wall Walk), 313 (Lower Observatory) and 315 (upper chamber). See the [floor bounds](https://github.com/Checkov23/ForeverDungeonRoutes/blob/17b44ec029295307a1ddbf22bb2df2d0bfa8ab73/ForeverDungeonRoutes/Data/Floors.lua). Projecting the existing guide markers onto these floors gives the following archival matches, all within 0.1% of floor height. The numbers refer to a spawn reference only, including for mobile enemies.

| Lead | Guide floor | Forever Dungeons build 70450 spawn | ClassicDB spawn |
| --- | --- | --- | --- |
| Odo | 3 | 20016257 | 3300141 |
| Deathsworn Captain | 3 | 20099291 | 3300098 |
| Fenrus | 6 | 20018714 | 3300138 |
| Nandos | 7 | 20016237 | 3300137 |
| Arugal | 7 | 20016255 | 3300139 |

The addon encounter labels are offset from the archive. Keep the existing artwork positions. The captain patrols, and Fenrus may move within his room. Neither has a guaranteed intercept point.

## Patrol paths

Each entry in patrols.json identifies the guide floor, marker and lead creature. Project ClassicDB 2815 creature_movement rows for the spawn, falling back to creature_movement_template path 0 for the NPC. Order by point. Each point is a percentage of the floor artwork. The path is open to avoid inventing a return leg.

The reference is the Forever Dungeons archived spawn ID on the same map for the same NPC with movement type 2. Its position matches the listed one-based waypoint within 3% of image height and 3 world units of elevation. Require a waypoint within 3% of the guide marker as well. Exclude paths outside the artwork, large elevation changes and ambiguous pack identities. The overlap supports a historical patrol, without certifying a fixed pull location, the complete route in Forever, or its timing. Captain Greenskin patrols the upper deck according to the [Forever Deadmines guide](https://www.icy-veins.com/wow-forever/deadmines-guide).
