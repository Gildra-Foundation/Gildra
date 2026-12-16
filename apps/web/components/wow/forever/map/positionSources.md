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
| Shaper’s Terrace | 48141189, 48141188, 48141261 |
| The Drowned City | 48100000, 48100001, 48100002, 48100008 |

## Encounter aliases and summons

- The [route addon](https://github.com/Checkov23/ForeverDungeonRoutes/blob/17b44ec029295307a1ddbf22bb2df2d0bfa8ab73/ForeverDungeonRoutes/Data/DefaultRoutes.lua) associates encounter 3495 (Infurnus) with Magmatus. Stationary spawn 21400025 (NPC 261316) projects to 72.60%, 49.12% on floor 1030651. The route places the encounter at 72.07%, 47.29% in Dark Iron Ingress.

## Blackrock Spire

For map 229 use the [archived Classic creature table](https://github.com/cmangos/classic-db/blob/master/Full_DB/ClassicDB_1_12_1_z2815.sql.gz). Project with x = 100(10.587 − worldY)/886.839 and y = 100(304.398 − worldX)/591.226. Check elevation against [room boundaries](https://github.com/Checkov23/ForeverDungeonRoutes/blob/17b44ec029295307a1ddbf22bb2df2d0bfa8ab73/ForeverDungeonRoutes/Data/Rooms.lua) and compare with [route points](https://github.com/Checkov23/ForeverDungeonRoutes/blob/17b44ec029295307a1ddbf22bb2df2d0bfa8ab73/ForeverDungeonRoutes/Data/DefaultRoutes.lua).

| Lead | Spawn | Floor | Archive % | Route % |
| --- | --- | --- | --- | --- |
| Vosh'gajin | 2290155 | 3 | 55.56, 71.98 | 55.50, 69.77 |
| Halycon | 2290485 | 5 | 39.32, 84.28 | 37.82, 83.92 |
| Emberseer | 2290394 | 8 | 30.29, 27.03 | 29.96, 26.98 |

Invokers 2290256 and 2290252 are below Vosh'gajin. The two elevated approaches use [Bloodaxe Veterans](https://azeroth.wiki/forever/creatures/bloodaxe-veteran) 2290329 and 2290320 at elevations 70.94 and 77.83. Those packs and Gizrul's arrival remain approximate.

## Sunken Temple

Use the build 71139 combat observation for Hazzas in the Chamber of the Dreamer. The [route addon](https://github.com/Checkov23/ForeverDungeonRoutes/blob/17b44ec029295307a1ddbf22bb2df2d0bfa8ab73/ForeverDungeonRoutes/Data/DefaultRoutes.lua#L1368) places encounter 3585 at 49.32, 88.73 on UI map 220, within 2.80% of the map height. The marker indicates combat in the shared room with Morphaz. Neither order nor spawn point is guaranteed.

For the middle Invoker group use ClassicDB 2290252 (−77.619, −452.602, −18.935). Builds 71139 and 71346 (−70.36, −438.95 → 50.69, 63.39) both place combat within 2.7% of the map height of that anchor. Each observation is more than 5% from the two adjacent markers. Logs do not identify individual spawn GUIDs.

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

## Forever combat positions

Data from Efficient Games (https://efficient.games), licensed under CC BY 4.0.
[License](https://creativecommons.org/licenses/by/4.0/) · [EG Link](https://github.com/JIVESCORP/eg-link-output-wowf/blob/main/DATASETS.md#creatures).
Use wowf builds 1.60.1.* and only creatures[NPC].combatLog.positions with the matching instance map ID.
Project world coordinates to the guide artwork. Keep the nearest sample within 3% of image height, weighted by 1.5 horizontally.
This tests horizontal proximity only. Logs do not establish elevation, exact floor, spawn, patrol or pack membership.
The table lists the build suffix and world coordinates alongside the projected percentages.

| Dungeon | Marker | NPC | Build | Map | World X | World Y | Left % | Top % |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ragefire-chasm | 1:56.09:38.02:Oggleflint | 11517 | 70888 | 389 | -147.87 | 37.54 | 56.21 | 38.06 |
| ragefire-chasm | 1:49.48:53.41:Searing Blade Enforcer | 11323 | 70790 | 389 | -223.45 | 87.28 | 49.48 | 53.41 |
| ragefire-chasm | 1:40.93:61.54:Searing Blade Enforcer | 11323 | 70790 | 389 | -274.13 | 151.74 | 40.76 | 63.7 |
| ragefire-chasm | 1:41.02:57.78:Taragaman the Hungerer | 11520 | 70862 | 389 | -244.21 | 149.85 | 41.01 | 57.62 |
| ragefire-chasm | 1:35.19:56.24:Searing Blade Enforcer | 11323 | 70790 | 389 | -237.42 | 192.85 | 35.19 | 56.24 |
| ragefire-chasm | 1:26.56:72.8:Searing Blade Enforcer | 11323 | 70862 | 389 | -318.95 | 256.64 | 26.56 | 72.8 |
| ragefire-chasm | 1:41.52:86.23:Bazzalan | 11519 | 70862 | 389 | -385.14 | 145.91 | 41.54 | 86.23 |
| ragefire-chasm | 1:36.74:90.25:Searing Blade Enforcer | 11323 | 71346 | 389 | -405.4 | 182.66 | 36.57 | 90.35 |
| ragefire-chasm | 1:28.86:86.23:Searing Blade Warlock | 11324 | 70790 | 389 | -385.08 | 239.95 | 28.82 | 86.22 |
| ragefire-chasm | 1:32.93:84.58:Jergosh the Invoker | 11518 | 70938 | 389 | -376.81 | 209.22 | 32.98 | 84.54 |
| the-deadmines | 1:29.14:34.43:Defias Evoker | 1729 | 70862 | 36 | -97.26 | -402.02 | 29.44 | 35.56 |
| the-deadmines | 1:38.62:60.93:Rhahk'Zor | 644 | 70862 | 36 | -191.67 | -453.18 | 38.59 | 60.88 |
| the-deadmines | 1:43.66:60.18:Defias Evoker | 1729 | 70862 | 36 | -185.83 | -487.87 | 44.79 | 59.32 |
| the-deadmines | 1:58.35:70.12:Goblin Engineer | 622 | 70888 | 36 | -224.37 | -565.52 | 58.68 | 69.66 |
| the-deadmines | 1:60.68:57.19:Gilnid | 1763 | 70862 | 36 | -177.05 | -574.28 | 60.24 | 56.96 |
| the-deadmines | 2:63.17:38.92:Captain Greenskin | 647 | 70862 | 36 | -71.92 | -836.26 | 63.87 | 41.24 |
| the-deadmines | 2:60.58:45.81:Edwin VanCleef | 639 | 70862 | 36 | -87.37 | -819.9 | 60.6 | 45.88 |
| the-deadmines | 2:66.67:40.42:Cookie | 645 | 70862 | 36 | -69.82 | -850.53 | 66.73 | 40.61 |
| wailing-caverns | 1:18.16:41.71:Druid of the Fang | 3840 | 70790 | 43 | -49.5 | 371.4 | 18.16 | 41.71 |
| wailing-caverns | 1:12.54:37.86:Druid of the Fang | 3840 | 70862 | 43 | -30.0 | 417.91 | 12.86 | 38.37 |
| wailing-caverns | 1:6.26:25.65:Druid of the Fang | 3840 | 71346 | 43 | 42.79 | 471.89 | 6.7 | 25.91 |
| wailing-caverns | 1:6.28:39.11:Druid of the Fang | 3840 | 70790 | 43 | -35.33 | 476.68 | 6.15 | 39.28 |
| wailing-caverns | 1:13.7:55.05:Druid of the Fang | 3840 | 70790 | 43 | -127.47 | 410.48 | 13.7 | 55.05 |
| wailing-caverns | 1:30.44:41.95:Druid of the Fang | 3840 | 70790 | 43 | -57.39 | 261.85 | 30.66 | 43.06 |
| wailing-caverns | 1:62.57:53.29:Lord Serpentis | 3673 | 70790 | 43 | -118.29 | -24.49 | 63.33 | 53.48 |
| wailing-caverns | 2:66.34:58.22:Druid of the Fang | 3840 | 70790 | 43 | -145.99 | -50.88 | 66.34 | 58.22 |
| wailing-caverns | 2:70.51:63.07:Druid of the Fang | 3840 | 70790 | 43 | -172.85 | -88.82 | 70.66 | 62.81 |
| wailing-caverns | 2:72.05:53.86:Deviate Shambler | 5761 | 71346 | 43 | -120.63 | -100.59 | 72.01 | 53.88 |
| wailing-caverns | 2:65.04:46.06:Druid of the Fang | 3840 | 70790 | 43 | -74.97 | -39.54 | 65.04 | 46.06 |
| wailing-caverns | 2:67.47:34.28:Deviate Shambler | 5761 | 70790 | 43 | -19.52 | -58.52 | 67.21 | 36.58 |
| wailing-caverns | 2:74.02:39.95:Druid of the Fang | 3840 | 70790 | 43 | -44.21 | -119.38 | 74.15 | 40.8 |
| wailing-caverns | 2:77.77:29.33:Deviate Shambler | 5761 | 70790 | 43 | 16.36 | -148.72 | 77.5 | 30.44 |
| wailing-caverns | 2:82.77:32.79:Druid of the Fang | 3840 | 70790 | 43 | 2.99 | -196.23 | 82.92 | 32.72 |
| wailing-caverns | 2:88.18:27.95:Druid of the Fang | 3840 | 70790 | 43 | 30.9 | -242.39 | 88.18 | 27.95 |
| wailing-caverns | 2:87.46:42.98:Deviate Shambler | 5761 | 70790 | 43 | -56.56 | -237.23 | 87.59 | 42.91 |
| wailing-caverns | 2:87.96:54.56:Druid of the Fang | 3840 | 70790 | 43 | -128.2 | -244.27 | 88.4 | 55.17 |
| wailing-caverns | 2:89.33:72.46:Druid of the Fang | 3840 | 70790 | 43 | -231.97 | -253.71 | 89.47 | 72.93 |
| wailing-caverns | 2:94.5:79.34:Druid of the Fang | 3840 | 70790 | 43 | -269.43 | -297.78 | 94.5 | 79.34 |
| wailing-caverns | 2:81.39:78.5:Druid of the Fang | 3840 | 70790 | 43 | -261.88 | -182.86 | 81.39 | 78.05 |
| wailing-caverns | 1:54.74:72.79:Druid of the Fang | 3840 | 70790 | 43 | -231.16 | 50.75 | 54.74 | 72.79 |
| wailing-caverns | 1:56.39:47.46:Verdan the Everliving | 5775 | 70862 | 43 | -81.91 | 32.2 | 56.86 | 47.25 |
| wailing-caverns | 1:46.83:45.35:Druid of the Fang | 3840 | 70790 | 43 | -70.79 | 120.07 | 46.83 | 45.35 |
| shadowfang-keep | 1:65.05:67.35:Vile Bat | 3866 | 70790 | 33 | -244.91 | 2127.04 | 65.02 | 68.09 |
| shadowfang-keep | 1:66.17:71.11:Rethilgore | 3914 | 70790 | 33 | -252.11 | 2122.29 | 66.37 | 71.15 |
| shadowfang-keep | 2:48:28.89:Razorclaw the Butcher | 3886 | 70862 | 33 | -202.3 | 2258.03 | 47.99 | 28.74 |
| shadowfang-keep | 2:29.44:80.39:Baron Silverlaine | 3887 | 70790 | 33 | -275.34 | 2297.35 | 29.48 | 80.32 |
| shadowfang-keep | 1:40.66:62.67:Wailing Guardsman | 3877 | 71139 | 33 | -234.94 | 2210.31 | 41.4 | 63.85 |
| shadowfang-keep | 1:28.41:66.7:Wailing Guardsman | 3877 | 70862 | 33 | -243.37 | 2255.11 | 28.68 | 67.43 |
| shadowfang-keep | 1:27.45:58.53:Commander Springvale | 4278 | 70790 | 33 | -222.59 | 2259.44 | 27.46 | 58.59 |
| shadowfang-keep | 1:33.55:70.47:Wailing Guardsman | 3877 | 70862 | 33 | -252.48 | 2239.79 | 33.03 | 71.31 |
| shadowfang-keep | 3:62.97:52.54:Deathsworn Captain | 3872 | 71139 | 33 | -193.07 | 2123.11 | 63.54 | 53.12 |
| shadowfang-keep | 6:57.39:43.26:Fenrus the Devourer | 4274 | 70790 | 33 | -135.76 | 2168.1 | 57.8 | 43.46 |
| shadowfang-keep | 6:56.79:46.23:Lupine Horror | 3863 | 70790 | 33 | -136.3 | 2168.03 | 57.84 | 43.99 |
| shadowfang-keep | 7:63.87:20.06:Archmage Arugal | 4275 | 70790 | 33 | -76.75 | 2152.41 | 63.9 | 20.03 |
| blackfathom-deeps | 1:32.93:60.18:Ghamoo-ra | 4887 | 70959 | 48 | -443.97 | 209.43 | 33.19 | 60.44 |
| blackfathom-deeps | 1:52.3:55.09:Geilhast | 6243 | 70862 | 48 | -412.65 | 40.92 | 52.25 | 55.13 |
| blackfathom-deeps | 2:51.9:81.59:Twilight Lord Kelris | 4832 | 70959 | 48 | -818.83 | -155.58 | 51.85 | 81.62 |
| blackfathom-deeps | 2:49.27:81.74:Twilight Shadowmage | 4813 | 71037 | 48 | -821.13 | -133.63 | 49.37 | 82.02 |
| blackfathom-deeps | 2:85.63:86.68:Aku'mai | 4829 | 70862 | 48 | -846.03 | -455.57 | 85.78 | 86.24 |
| the-stockade | 1:59.73:36.33:Defias Insurgent | 1715 | 70938 | 34 | 128.3 | -32.96 | 58.91 | 36.63 |
| the-stockade | 1:80.41:44.24:Defias Insurgent | 1715 | 71346 | 34 | 107.27 | -113.06 | 80.1 | 44.97 |
| the-stockade | 1:83.53:51.11:Defias Insurgent | 1715 | 71346 | 34 | 93.45 | -124.08 | 83.01 | 50.45 |
| the-stockade | 1:69.16:30.99:Kam Deepfury | 1666 | 70938 | 34 | 136.13 | -69.67 | 68.62 | 33.52 |
| the-stockade | 1:78.14:45.66:Hamhock | 1717 | 71309 | 34 | 105.52 | -105.79 | 78.17 | 45.66 |
| the-stockade | 1:83.47:50.04:Bazil Thredd | 1716 | 71309 | 34 | 94.13 | -123.15 | 82.76 | 50.18 |
| the-stockade | 1:67.26:31.92:Defias Insurgent | 1715 | 70938 | 34 | 137.74 | -66.29 | 67.73 | 32.88 |
| the-stockade | 1:38.11:24.03:Defias Insurgent | 1715 | 71309 | 34 | 160.05 | 45.71 | 38.11 | 24.03 |
| gnomeregan | 2:45.05:69.86:Mobile Alert System | 7849 | 71309 | 90 | -559.34 | 345.18 | 45.05 | 69.86 |
| gnomeregan | 2:24.56:68.44:Electrocutioner 6000 | 6235 | 70862 | 90 | -554.48 | 502.53 | 24.6 | 68.91 |
| gnomeregan | 3:45.34:88.87:Mobile Alert System | 7849 | 70862 | 90 | -902.79 | 347.61 | 45.34 | 88.87 |
| gnomeregan | 3:43.81:86.53:Crowd Pummeler 9-60 | 6229 | 70862 | 90 | -889.14 | 360.67 | 43.84 | 86.51 |
| gnomeregan | 4:47.89:54.9:Mobile Alert System | 7849 | 70938 | 90 | -675.88 | 526.22 | 47.89 | 54.9 |
| gnomeregan | 4:31.34:29.94:Mekgineer Thermaplugg | 7800 | 70862 | 90 | -531.32 | 670.16 | 31.33 | 29.97 |
| razorfen-kraul | 1:80.84:54.49:Aggem Thorncurse | 4424 | 70888 | 47 | 2082.31 | 1463.54 | 80.84 | 54.45 |
| razorfen-kraul | 1:83.58:55.18:Razorfen Groundshaker | 4523 | 70888 | 47 | 2075.21 | 1439.47 | 84.11 | 55.9 |
| razorfen-kraul | 1:85.44:39.62:Razorfen Groundshaker | 4523 | 71346 | 47 | 2154.65 | 1431.6 | 85.18 | 39.72 |
| razorfen-kraul | 1:87.92:41.32:Death Speaker Jargba | 4428 | 70862 | 47 | 2146.43 | 1411.24 | 87.95 | 41.39 |
| razorfen-kraul | 1:69.17:38.85:Razorfen Groundshaker | 4523 | 70862 | 47 | 2166.45 | 1544.53 | 69.85 | 37.31 |
| razorfen-kraul | 1:56.89:29.79:Overlord Ramtusk | 4420 | 70862 | 47 | 2203.13 | 1640.05 | 56.88 | 29.84 |
| razorfen-kraul | 1:49.6:47.35:Earthcaller Halmgar | 4842 | 71346 | 47 | 2117.18 | 1693.67 | 49.6 | 47.35 |
| razorfen-kraul | 1:26.69:32.35:Death’s Head Priest | 4517 | 70862 | 47 | 2193.69 | 1862.82 | 26.63 | 31.76 |
| razorfen-kraul | 1:26.45:32.49:Charlga Razorflank | 4421 | 70888 | 47 | 2190.4 | 1864.29 | 26.43 | 32.43 |
| scarlet-monastery | 1:78.64:10.78:Herod | 3975 | 70959 | 189 | 1961.68 | -431.75 | 78.67 | 11.61 |
| scarlet-monastery | 2:49:16.92:High Inquisitor Whitemane | 3977 | 70938 | 189 | 1192.18 | 1399.06 | 49.04 | 19.01 |
| scarlet-monastery | 2:55.39:26.05:High Inquisitor Fairbanks | 4542 | 70938 | 189 | 1158.86 | 1354.27 | 55.41 | 26.11 |
| scarlet-monastery | 3:72.06:65.48:Scarlet Torturer | 4306 | 70888 | 189 | 1762.78 | 1123.33 | 71.72 | 64.7 |
| scarlet-monastery | 3:71.56:58.98:Interrogator Vishas | 3983 | 71346 | 189 | 1785.37 | 1125.81 | 71.32 | 59.23 |
| scarlet-monastery | 3:68:57.37:Scarlet Torturer | 4306 | 71346 | 189 | 1792.36 | 1146.09 | 68.05 | 57.54 |
| scarlet-monastery | 3:24.35:50.75:Bloodmage Thalnos | 4543 | 70888 | 189 | 1820.34 | 1416.71 | 24.4 | 50.77 |
| scarlet-monastery | 4:30.84:87.87:Houndmaster Loksey | 3974 | 70959 | 189 | 119.94 | -260.87 | 30.79 | 87.8 |
| scarlet-monastery | 4:83.23:74.55:Arcanist Doan | 6487 | 70959 | 189 | 148.53 | -429.27 | 83.39 | 74.41 |
| uldaman | 1:65.24:80.26:Stonevault Oracle | 4852 | 70938 | 70 | -274.88 | 62.63 | 65.18 | 80.43 |
| uldaman | 1:58.65:75.21:Stonevault Oracle | 4852 | 70938 | 70 | -244.1 | 122.21 | 58.51 | 75.26 |
| uldaman | 1:56.43:84.13:Stonevault Oracle | 4852 | 71091 | 70 | -298.46 | 137.54 | 56.8 | 84.39 |
| uldaman | 1:59.08:93.56:The Lost Dwarves | 6906 | 70938 | 70 | -353.01 | 117.19 | 59.07 | 93.54 |
| uldaman | 1:60.93:93.09:Stonevault Oracle | 4852 | 71037 | 70 | -347.93 | 103.04 | 60.66 | 92.69 |
| uldaman | 1:54.15:73.56:Stonevault Oracle | 4852 | 71091 | 70 | -228.95 | 165.67 | 53.65 | 72.72 |
| uldaman | 1:54.19:72.16:Revelosh | 6910 | 71091 | 70 | -227.77 | 159.38 | 54.35 | 72.52 |
| uldaman | 1:37.27:73.69:Ironaya | 7228 | 71037 | 70 | -233.8 | 297.96 | 38.85 | 73.53 |
| uldaman | 1:42.45:75.17:Stonevault Oracle | 4852 | 71091 | 70 | -243.74 | 267.21 | 42.29 | 75.2 |
| uldaman | 1:28.74:61.83:Obsidian Sentinel | 7023 | 71037 | 70 | -159.77 | 388.45 | 28.72 | 61.11 |
| uldaman | 1:47.41:40.72:Ancient Stone Keeper | 7206 | 70938 | 70 | -54.9 | 220.64 | 47.5 | 43.51 |
| uldaman | 1:27.68:31.91:Shadowforge Darkcaster | 4848 | 71037 | 70 | 14.79 | 397.75 | 27.68 | 31.81 |
| uldaman | 1:25.75:36.08:Galgann Firehammer | 7291 | 71091 | 70 | -10.38 | 414.71 | 25.78 | 36.03 |
| uldaman | 1:21.26:24.7:Grimlok | 4854 | 70938 | 70 | 56.71 | 455.3 | 21.24 | 24.77 |
| uldaman | 2:55.39:50.6:Archaedas | 2748 | 70938 | 70 | 104.34 | 272.31 | 55.38 | 50.63 |
| razorfen-downs | 1:32.39:17.8:Death’s Head Geomancer | 7335 | 70959 | 129 | 2597.02 | 1049.14 | 32.55 | 18.09 |
| razorfen-downs | 1:38.62:25.79:Death’s Head Geomancer | 7335 | 70959 | 129 | 2556.62 | 1010.1 | 38.06 | 26.64 |
| razorfen-downs | 1:44.3:26:Death’s Head Geomancer | 7335 | 70959 | 129 | 2565.99 | 969.19 | 43.83 | 24.66 |
| razorfen-downs | 1:85.83:45.66:Mordresh Fire Eye | 7357 | 70888 | 129 | 2466.62 | 671.44 | 85.82 | 45.68 |
| razorfen-downs | 1:45.01:59.13:Amnennar the Coldbringer | 7358 | 70888 | 129 | 2403.37 | 960.93 | 44.99 | 59.06 |
| zul-farrak | 1:55.39:29.64:Theka the Martyr | 7272 | 71091 | 209 | 1780.91 | 871.74 | 54.45 | 29.38 |
| zul-farrak | 1:44.01:15.12:Witch Doctor Zum'rah | 7271 | 70938 | 209 | 1912.17 | 1016.11 | 44.02 | 15.16 |
| zul-farrak | 1:32.22:18.48:Sandfury Shadowhunter | 7246 | 71091 | 209 | 1896.31 | 1161.95 | 33.47 | 16.88 |
| zul-farrak | 1:30.64:18.41:Nekrum Gutchewer | 7796 | 70938 | 209 | 1883.04 | 1202.87 | 30.52 | 18.32 |
| zul-farrak | 1:30.64:18.26:Shadowpriest Sezz'ziz | 7275 | 70938 | 209 | 1883.98 | 1201.66 | 30.6 | 18.21 |
| zul-farrak | 1:40.98:31.83:Sandfury Shadowhunter | 7246 | 70938 | 209 | 1762.25 | 1061.94 | 40.7 | 31.4 |
| zul-farrak | 1:43.81:35.18:Chief Ukorz Sandscalp | 7267 | 70938 | 209 | 1726.73 | 1018.31 | 43.86 | 35.25 |
| maraudon | 1:34.73:10.78:Noxxion | 13282 | 71091 | 349 | 1131.46 | -191.2 | 34.74 | 10.54 |
| maraudon | 1:16.17:33.98:Razorlash | 12258 | 70938 | 349 | 977.99 | -12.59 | 16.42 | 34.16 |
| maraudon | 1:37.62:69.46:Lord Vyletongue | 12236 | 70938 | 349 | 748.87 | -219.65 | 37.66 | 69.4 |
| maraudon | 1:34.01:66.82:Noxious Slime | 12221 | 70938 | 349 | 761.07 | -182.26 | 33.82 | 67.53 |
| maraudon | 2:24.45:14.37:Celebras the Cursed | 12225 | 70938 | 349 | 726.11 | 77.98 | 24.47 | 14.4 |
| maraudon | 2:40.52:48.2:Landslide | 12203 | 71091 | 349 | 356.09 | -185.73 | 40.58 | 48.3 |
| maraudon | 2:42.91:60.29:Subterranean Diemetradon | 13323 | 70938 | 349 | 224.75 | -225.67 | 43.02 | 60.33 |
| maraudon | 2:46.7:64.74:Theradrim Guardian | 11784 | 70938 | 349 | 169.82 | -307.04 | 47.99 | 65.36 |
| maraudon | 2:48.4:68.56:Tinkerer Gizlock | 13601 | 70938 | 349 | 134.9 | -313.73 | 48.4 | 68.56 |
| sunken-temple | 2:76.05:36.98:Jammal'an the Prophet | 5710 | 71037 | 109 | -426.88 | -87.57 | 76.3 | 37.06 |
| sunken-temple | 2:77.22:41.82:Atal'ai Deathwalker | 5271 | 71139 | 109 | -449.94 | -97.2 | 77.69 | 42.04 |
| sunken-temple | 2:46.11:84.43:Morphaz | 5719 | 71139 | 109 | -648.9 | 108.93 | 48.03 | 84.97 |
| sunken-temple | 2:48.78:86.06:Hazzas | 5722 | 71139 | 109 | -653.93 | 103.74 | 48.78 | 86.06 |
| sunken-temple | 2:68.56:87.43:Shade of Eranikus | 5709 | 71139 | 109 | -659.3 | -31.72 | 68.27 | 87.22 |
| blackrock-depths | 1:44.2:69.56:Bloodhound | 8921 | 71309 | 230 | 508.47 | -102.25 | 44.39 | 72.3 |
| blackrock-depths | 1:46.3:86.24:Bloodhound | 8921 | 71139 | 230 | 399.44 | -118.5 | 45.54 | 83.92 |
| blackrock-depths | 1:47.5:93.41:High Interrogator Gerstahn | 9018 | 71139 | 230 | 310.56 | -146.25 | 47.52 | 93.4 |
| blackrock-depths | 1:48.77:93.39:Bloodhound | 8921 | 71309 | 230 | 310.48 | -152.9 | 47.99 | 93.41 |
| blackrock-depths | 1:46.84:77.38:Bloodhound | 8921 | 71139 | 230 | 461.53 | -136.76 | 46.84 | 77.3 |
| blackrock-depths | 1:55.53:59.62:Bloodhound | 8921 | 71309 | 230 | 634.31 | -267.84 | 56.16 | 58.89 |
| blackrock-depths | 1:49.5:61.68:Houndmaster Grebmar | 9319 | 71139 | 230 | 603.37 | -183.69 | 50.18 | 62.18 |
| blackrock-depths | 2:51.35:90.85:Bloodhound | 8921 | 71309 | 230 | 586.45 | -202.33 | 51.4 | 90.93 |
| blackrock-depths | 2:54.19:96.56:Pyromancer Loregrain | 9024 | 71139 | 230 | 530.17 | -243.93 | 54.16 | 96.53 |
| blackrock-depths | 2:56.03:69.27:Anvilrage Medic | 8894 | 71309 | 230 | 804.02 | -272.11 | 56.03 | 69.27 |
| blackrock-depths | 2:60.68:67.37:Warder Stilgiss | 9041 | 71139 | 230 | 823.39 | -342.28 | 60.69 | 67.35 |
| blackrock-depths | 2:60.48:67.51:The Vault | 9476 | 71139 | 230 | 819.82 | -341.95 | 60.67 | 67.7 |
| blackrock-depths | 2:64.01:59.38:Warbringer Construct | 8905 | 71309 | 230 | 903.42 | -392.39 | 64.01 | 59.38 |
| blackrock-depths | 2:60.58:53.74:Fineous Darkvire | 9056 | 71309 | 230 | 963.11 | -343.53 | 60.77 | 53.44 |
| blackrock-depths | 2:60.49:53.05:Warbringer Construct | 8905 | 71309 | 230 | 967.01 | -339.21 | 60.49 | 53.05 |
| blackrock-depths | 2:55.69:60.33:Lord Incendius | 9017 | 71346 | 230 | 893.95 | -272.64 | 56.07 | 60.32 |
| blackrock-depths | 1:49.73:61.49:Bloodhound | 8921 | 71139 | 230 | 602.74 | -181.82 | 50.04 | 62.25 |
| blackrock-depths | 1:51.72:71.72:Bloodhound | 8921 | 71309 | 230 | 513.94 | -206.05 | 51.77 | 71.72 |
| blackrock-depths | 1:35.1:58.64:Anvilrage Medic | 8894 | 71139 | 230 | 636.45 | 25.83 | 35.29 | 58.66 |
| blackrock-depths | 1:24.05:51.65:Bael'Gar | 9016 | 71139 | 230 | 713.08 | 177.66 | 24.5 | 50.49 |
| blackrock-depths | 1:23.21:55.93:Anvilrage Medic | 8894 | 71309 | 230 | 655.1 | 201.25 | 22.82 | 56.67 |
| blackrock-depths | 1:26.07:48.81:Anvilrage Medic | 8894 | 71309 | 230 | 744.5 | 168.01 | 25.18 | 47.14 |
| blackrock-depths | 1:40.9:58.5:Bloodhound | 8921 | 71309 | 230 | 637.97 | -52.08 | 40.82 | 58.5 |
| blackrock-depths | 1:35.63:56.89:General Angerforge | 9033 | 71309 | 230 | 652.39 | 21.37 | 35.6 | 56.96 |
| blackrock-depths | 2:46.33:81.86:Anvilrage Medic | 8894 | 71309 | 230 | 677.65 | -125.6 | 46.31 | 81.85 |
| blackrock-depths | 2:36.93:64.97:Golem Lord Argelmach | 8983 | 71139 | 230 | 846.8 | 16.28 | 36.9 | 65.01 |
| blackrock-depths | 2:53.19:64.97:Phalanx | 9502 | 71309 | 230 | 855.36 | -224.3 | 52.86 | 64.16 |
| blackrock-depths | 2:49.1:61.83:Ribbly Screwspigot | 9543 | 71309 | 230 | 878.47 | -167.73 | 49.11 | 61.86 |
| blackrock-depths | 2:49.8:60.93:Plugger Spazzring | 9499 | 71139 | 230 | 884.46 | -176.33 | 49.68 | 61.27 |
| blackrock-depths | 2:53.79:48.8:Ambassador Flamelash | 9156 | 71139 | 230 | 1007.68 | -236.47 | 53.67 | 49.0 |
| blackrock-depths | 2:56.69:21.86:The Seven | 9039 | 71139 | 230 | 1281.14 | -282.15 | 56.7 | 21.78 |
| blackrock-depths | 2:81.74:11.83:Magmus | 9938 | 71309 | 230 | 1380.41 | -665.95 | 82.17 | 11.9 |
| blackrock-depths | 2:93.11:11.53:Princess Moira Bronzebeard | 8929 | 71309 | 230 | 1387.62 | -831.31 | 93.14 | 11.19 |
| blackrock-depths | 2:93.11:11.98:Emperor Dagran Thaurissan | 9019 | 71139 | 230 | 1383.24 | -830.46 | 93.08 | 11.62 |
| blackrock-spire | 2:35.13:55.39:Highlord Omokk | 9196 | 71309 | 229 | -22.74 | -300.07 | 35.03 | 55.33 |
| blackrock-spire | 2:35.48:56.01:Spirestone Mystic | 9198 | 71139 | 229 | -30.73 | -308.01 | 35.93 | 56.68 |
| blackrock-spire | 2:44.09:58.48:Spirestone Mystic | 9198 | 71139 | 229 | -35.08 | -395.48 | 45.79 | 57.42 |
| blackrock-spire | 3:55.59:72.01:Shadow Hunter Vosh'gajin | 9236 | 71309 | 229 | -122.05 | -482.43 | 55.59 | 72.13 |
| blackrock-spire | 4:55.23:71.39:Firebrand Invoker | 9262 | 71139 | 229 | -117.41 | -479.48 | 55.26 | 71.34 |
| blackrock-spire | 4:52.23:64.61:Firebrand Invoker | 9262 | 71139 | 229 | -73.47 | -441.27 | 50.95 | 63.91 |
| blackrock-spire | 4:47.56:60.31:Firebrand Invoker | 9262 | 71139 | 229 | -61.2 | -413.02 | 47.77 | 61.84 |
| blackrock-spire | 4:52.89:53.14:War Master Voone | 9237 | 71309 | 229 | -14.64 | -456.85 | 52.71 | 53.96 |
| blackrock-spire | 4:64.97:74.4:Mother Smolderweb | 10596 | 71309 | 229 | -140.73 | -567.03 | 65.13 | 75.29 |
| blackrock-spire | 4:45.41:55.54:Urok Doomhowl | 10584 | 71139 | 229 | -23.46 | -380.96 | 44.15 | 55.45 |
| blackrock-spire | 5:54.79:83.83:Quartermaster Zigris | 9736 | 71346 | 229 | -190.46 | -475.58 | 54.82 | 83.7 |
| blackrock-spire | 5:39.32:84.28:Halycon | 10220 | 71309 | 229 | -194.29 | -328.67 | 38.25 | 84.35 |
| blackrock-spire | 5:39.48:79.3:Gizrul the Slavener | 10268 | 71139 | 229 | -174.27 | -328.65 | 38.25 | 80.96 |
| blackrock-spire | 5:39.4:61:Bloodaxe Veteran | 9583 | 71139 | 229 | -55.86 | -338.82 | 39.4 | 60.93 |
| blackrock-spire | 6:49.4:61.13:Bloodaxe Veteran | 9583 | 71346 | 229 | -50.76 | -423.57 | 48.96 | 60.07 |
| blackrock-spire | 6:55.99:55.24:Overlord Wyrmthalak | 9568 | 71139 | 229 | -24.95 | -486.81 | 56.09 | 55.71 |
| blackrock-spire | 8:30.34:27.1:Pyroguard Emberseer | 9816 | 71309 | 229 | 144.44 | -258.03 | 30.29 | 27.06 |
| blackrock-spire | 9:63.67:36.68:The Beast | 10430 | 71309 | 229 | 94.87 | -553.66 | 63.62 | 35.44 |
| blackrock-spire | 9:33.43:45.36:General Drakkisath | 10363 | 71309 | 229 | 36.45 | -285.99 | 33.44 | 45.32 |
| blackrock-spire | 9:61.78:41.77:Lord Valthalak | 16042 | 71346 | 229 | 47.85 | -532.75 | 61.27 | 43.39 |
| dire-maul | 2:48.55:79.37:Warpwood Tangler | 11464 | 71139 | 429 | -65.91 | -360.82 | 48.55 | 79.37 |
| dire-maul | 2:57.49:74.55:Zevrim Thornhoof | 11490 | 71139 | 429 | -36.33 | -448.99 | 57.59 | 74.82 |
| dire-maul | 2:56.49:68.56:Hydrospawn | 13280 | 71139 | 429 | 1.7 | -427.95 | 55.43 | 68.97 |
| dire-maul | 1:42.61:48.2:Lethtendris | 14327 | 71139 | 429 | -10.55 | -444.12 | 43.02 | 49.17 |
| dire-maul | 2:55.39:26.95:Alzzin the Wildshaper | 11492 | 71139 | 429 | 273.58 | -429.4 | 55.58 | 27.14 |
| dire-maul | 4:32.71:53.28:Tendris Warpwood | 11489 | 71139 | 429 | 12.53 | 469.76 | 34.33 | 53.56 |
| dire-maul | 6:35.03:57.63:Immol'thar | 11496 | 71139 | 429 | -38.08 | 812.44 | 35.01 | 57.62 |
| dire-maul | 6:59.88:23.5:Prince Tortheldrin | 11486 | 71139 | 429 | 140.28 | 620.06 | 60.66 | 21.94 |
| stratholme | 1:64.89:47.22:Thuzadin Necromancer | 10400 | 71309 | 329 | 3848.54 | -3607.43 | 64.18 | 47.86 |
| stratholme | 1:56.39:46.86:Nerub'enkan | 10437 | 71139 | 329 | 3854.98 | -3528.84 | 56.37 | 46.9 |
| stratholme | 1:56.54:44.02:Thuzadin Necromancer | 10400 | 71139 | 329 | 3882.63 | -3535.07 | 56.99 | 42.78 |
| stratholme | 1:73.95:51.95:Black Guard Swordsmith | 11121 | 71309 | 329 | 3821.15 | -3698.66 | 73.25 | 51.95 |
| stratholme | 1:73.19:49.84:Thuzadin Necromancer | 10400 | 71309 | 329 | 3835.26 | -3698.04 | 73.19 | 49.84 |
| stratholme | 1:74.95:46.86:Baroness Anastari | 10436 | 71139 | 329 | 3855.34 | -3715.75 | 74.95 | 46.85 |
| stratholme | 1:68.16:19.91:Maleki the Pallid | 10438 | 71139 | 329 | 4035.81 | -3647.78 | 68.19 | 19.93 |
| stratholme | 1:64.86:22.3:Thuzadin Necromancer | 10400 | 71139 | 329 | 4021.41 | -3618.52 | 65.28 | 22.08 |
| stratholme | 1:57.09:15.12:Magistrate Barthilas | 10435 | 71139 | 329 | 4068.15 | -3534.98 | 56.98 | 15.11 |
| stratholme | 1:37.23:19.91:Baron Rivendare | 10440 | 71309 | 329 | 4035.83 | -3336.31 | 37.22 | 19.93 |
| stratholme | 2:53.49:68.56:Ezra Grimm | 11058 | 71139 | 329 | 3485.47 | -3296.16 | 54.44 | 68.86 |
| stratholme | 2:72.95:19.31:The Unforgiven | 10516 | 71309 | 329 | 3713.95 | -3425.95 | 72.83 | 20.3 |
| stratholme | 2:30.44:39.97:Malor the Zealous | 11032 | 71309 | 329 | 3621.07 | -3126.82 | 30.45 | 40.04 |
| stratholme | 2:12.97:50.6:Crimson Hammersmith | 11120 | 71139 | 329 | 3574.69 | -3001.11 | 12.63 | 49.9 |
| stratholme | 2:3.59:50.15:Cannon Master Willey | 10997 | 71139 | 329 | 3573.57 | -2937.31 | 3.59 | 50.14 |
| stratholme | 2:27.15:75.15:Archivist Galford | 10811 | 71139 | 329 | 3457.37 | -3103.56 | 27.15 | 74.83 |
| scholomance | 3:54.29:14.37:Jandice Barov | 10503 | 71139 | 289 | 268.48 | 74.5 | 54.12 | 14.35 |
| scholomance | 3:30.44:62.43:Rattlegore | 11622 | 71139 | 289 | 137.14 | 171.68 | 30.42 | 62.39 |
| scholomance | 2:44.31:63.92:Marduk Blackpool | 10433 | 71309 | 289 | 150.9 | 115.43 | 44.54 | 63.67 |
| scholomance | 2:48.2:66.17:Vectus | 10432 | 71309 | 289 | 139.58 | 104.41 | 47.04 | 67.53 |
| scholomance | 4:40.62:88.32:Ras Frostwhisperer | 10508 | 71139 | 289 | -25.11 | 141.28 | 40.61 | 88.36 |
| scholomance | 3:72.75:80.84:Instructor Malicia | 10505 | 71309 | 289 | 89.12 | -1.52 | 72.66 | 79.96 |
| scholomance | 3:95.61:45.96:Doctor Theolen Krastinov | 11261 | 71309 | 289 | 179.4 | -91.3 | 94.55 | 46.93 |
| scholomance | 3:71.96:11.98:Lorekeeper Polkelt | 10901 | 71139 | 289 | 274.88 | 1.33 | 71.96 | 12.01 |
| scholomance | 4:67.56:52.1:The Ravenian | 10507 | 71139 | 289 | 103.31 | -1.68 | 67.53 | 52.09 |
| scholomance | 4:84.33:30.84:Lord Alexei Barov | 10504 | 71139 | 289 | 178.72 | -91.02 | 84.35 | 30.78 |
| scholomance | 4:67.07:6.14:Lady Illucia Barov | 10502 | 71309 | 289 | 265.88 | 0.91 | 67.04 | 6.17 |
| scholomance | 4:68.26:30.24:Darkmaster Gandling | 1853 | 71139 | 289 | 179.93 | -4.96 | 68.15 | 30.44 |
| ruins-of-lordaeron | 1:58.8:69.8:The Baron | 250660 | 70790 | 2999 | 1479.2 | 171.96 | 59.44 | 71.12 |
| ruins-of-lordaeron | 1:37.7:64.8:Viktor the Vile | 256035 | 70862 | 2999 | 1510.87 | 388.28 | 38.21 | 66.41 |
| ruins-of-lordaeron | 1:41:53.3:The Abandoned | 250631 | 70790 | 2999 | 1599.2 | 359.91 | 40.99 | 52.96 |
| ruins-of-lordaeron | 1:45.74:63.47:Rath’mael | 250657 | 70790 | 2999 | 1530.0 | 311.62 | 45.74 | 63.47 |
| excavation-site | 1:35.05:64.05:Relic Guardian | 260326 | 70862 | 2998 | -3992.43 | -1909.96 | 34.35 | 64.77 |
| city-of-dalaran | 1:60.9:58.9:Kirin Tor Necromancer | 269134 | 71309 | 2959 | 198.16 | 332.42 | 62.25 | 57.11 |
| city-of-dalaran | 2:52.61:85.01:Arcane Anomaly | 245999 | 71091 | 2959 | 71.49 | 224.56 | 52.61 | 85.01 |
| city-of-dalaran | 2:66:49.8:Arcanic Enigma | 246016 | 71091 | 2959 | 341.32 | 199.08 | 66.54 | 49.01 |
| city-of-dalaran | 2:61.46:41.62:Unstable Sentinel | 246017 | 71346 | 2959 | 363.07 | 262.89 | 61.49 | 41.62 |
| city-of-dalaran | 2:41.49:73.09:Mana Devourer | 246008 | 71091 | 2959 | 93.86 | 353.67 | 41.49 | 73.09 |
| city-of-dalaran | 2:51.78:55.51:Fel Ancient | 246003 | 71309 | 2959 | 238.75 | 312.77 | 51.51 | 55.61 |
| the-drowned-city | 1:70.86:55.29:Zul’Alai | 258905 | 70938 | 2970 | -13321.56 | 2460.82 | 70.86 | 55.29 |
| the-drowned-city | 1:51:70:Var’Taka | 258924 | 70938 | 2970 | -13515.43 | 2787.81 | 52.18 | 68.34 |
| the-drowned-city | 1:53.6:35.85:Captain Dreadrise | 260042 | 70938 | 2970 | -13093.97 | 2739.33 | 53.6 | 35.85 |
| the-drowned-city | 1:19.09:49.93:Min’loth the Serpent | 260243 | 70959 | 2970 | -13322.66 | 3335.87 | 19.09 | 49.93 |
| kroldok-stronghold | 1:23.26:70.77:Twilight Outrider | 258102 | 70959 | 3039 | -7480.27 | -3769.34 | 23.26 | 70.77 |
| kroldok-stronghold | 1:29.25:71.45:Slavecrusher Grox | 258966 | 70938 | 3039 | -7488.82 | -3874.41 | 29.25 | 71.45 |
| kroldok-stronghold | 1:41.12:72.66:Twilight Commander Zarmok | 258972 | 70938 | 3039 | -7504.29 | -4082.36 | 41.12 | 72.66 |
| kroldok-stronghold | 1:37.24:57.21:Nar’gurk | 258964 | 70938 | 3039 | -7317.86 | -4019.73 | 37.24 | 57.21 |
| kroldok-stronghold | 1:68.51:16.69:Overseer Mugg | 258968 | 70938 | 3039 | -6831.8 | -4583.32 | 68.51 | 16.69 |
| alcaz-prison | 1:64:34:Overseer Wrex | 255391 | 71139 | 2994 | -8885.33 | 2886.45 | 64.32 | 33.25 |
| alcaz-prison | 2:39:72:Katerina the Cleaner | 257016 | 71037 | 2994 | -8808.96 | 2970.77 | 38.45 | 72.07 |
| blackmaw-hold | 1:65:60:Bonesnout the Unbroken | 247198 | 71139 | 2974 | 3397.33 | 3377.63 | 64.14 | 59.76 |
| hall-of-thanes | 1:50.9:62.5:Faldrim Anvilmar | 261306 | 70862 | 3065 | 69.27 | 1.45 | 50.86 | 64.78 |
| hall-of-thanes | 1:72.6:49.12:Magmatus | 261316 | 71139 | 3065 | 161.96 | -195.65 | 72.61 | 49.49 |
| hall-of-thanes | 1:51:49.5:Plunder | 261311 | 71139 | 3065 | 168.86 | 0.12 | 51.17 | 48.57 |
| hall-of-thanes | 1:50.9:36:Lesser Stone Golem | 263466 | 71139 | 3065 | 242.97 | -3.27 | 51.66 | 36.5 |
| hall-of-thanes | 1:51:22:Durgen Dirgehammer | 261319 | 71139 | 3065 | 335.04 | 10.16 | 50.34 | 21.53 |

## Opening positions

Data from Efficient Games (https://efficient.games), licensed under CC BY 4.0.
[License](https://creativecommons.org/licenses/by/4.0/) · [EG Link encounters](https://github.com/JIVESCORP/eg-link-output-wowf/blob/main/DATASETS.md#encounters).

For previously approximate bosses, match the leading NPC ID against encounter bosses and require the instance map ID.
Each sample in encounterStarts.json contains the wowf 1.60.1 build suffix, projected left and top percentages,
original world X and Y and encounter ID. The first position of a boss in combat need not match its spawn.
Distinct coordinates may represent multiple pulls. Do not treat them as independent players or kills.

Use the guide floor, the illustrated map transforms above and the Classic UI map extents for older dungeons.
For Wailing Caverns remove the 3.2% margins on both sides of each axis before projection.
Select the recorded point with the most nearby samples, breaking ties by total distance and then newest build.
If no point covers a majority, also consider pairwise midpoints. Require a strict majority within
3% of image height, weighted 1.5 horizontally, from at least two builds. Show the nearby and total sample counts.
Retain route order and approach locations separately so revised boss positions do not renumber saved pulls.

Alcaz Prison floor 1 also uses corrected approach anchors for Ca'zass and the Questioner from
[ForeverDungeonRoutes](https://github.com/Checkov23/ForeverDungeonRoutes/blob/17b44ec029295307a1ddbf22bb2df2d0bfa8ab73/ForeverDungeonRoutes/Data/DefaultRoutes.lua#L10).
The video-based minimap route places the former at 33.89/68.81 and the latter at 24.61/14.49.

For five encounters, use the event ID and map instead of the leading NPC.
The logs omit boss IDs for Ring of Law (230), Balnazzar (478), Kirtonos (2805) and
Deathless Guardians (3478). Avatar of Hakkar (3583) begins with the shade (8440),
before the avatar (8443). These samples describe the encounter area only.
For Atal'alarion (3582), the lower temple shares the horizontal projection of UI map 220.
The resulting position lies inside the central pit on the lower floor.

## Stationary archive positions also seen in combat

Match a single movement-type 0 spawn in the Forever Dungeons archive to
an EG Link combatLog position from the same instance and NPC. For the three
corrections below the separation is under 0.2% of floor height. These are
locations where the enemy was observed, not fixed encounter starts.
The last column is the distance between the projected readings in percent of floor height.

| Dungeon | Enemy | Spawn | NPC | Map | Build suffix | World X | World Y | Left % | Top % | Distance |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| excavation-site | Highland Horror | 26080800 | 260808 | 2998 | 71309 | -3782.1 | -1635.1 | 7.53 | 33.53 | 0.176 |
| kroldok-stronghold | Handler Ashka | 48110004 | 259281 | 3039 | 70938 | -7247.87 | -4493.94 | 64.12 | 51.25 | 0.0 |
| alcaz-prison | Blazeroar | 48150001 | 255702 | 2994 | 71139 | -8901.17 | 2971.5 | 68.47 | 72.86 | 0.014 |

## Split encounter starts and roaming bosses

dispersedStarts.json contains the other sixteen in-bounds openings for six
bosses matched by map and NPC in [EG Link](https://github.com/JIVESCORP/eg-link-output-wowf/tree/main/data/wowf)
(Efficient Games, CC BY 4.0). Same projection and sample format as encounterStarts.
None qualifies as a majority-backed fixed location. For the two movers below,
one recorded opening also falls within 3% of image height of a unique archived
movement type 2 spawn on the same map. Use the actual observation for a
patrol sighting, retaining the distant observation. No line between these
points or direction of movement can be inferred.

| NPC | Map | Archived spawn | Archive X/Y % | Opening X/Y % | Build | Event |
| --- | --- | --- | --- | --- | --- | --- |
| Witherfang 250483 | 2999 | 21300000 | 70.57 / 30.64 | 70.48 / 32.91 | 70790 | 3353 |
| Shadetooth 260325 | 2998 | 26032500 | 26.01 / 40.09 | 26.23 / 38.77 | 71309 | 3481 |

### Blackmaw Hold, map 2974

[First sightings, 25–26 November, client 71139](https://github.com/Karrz1/ForeverCore/blob/fb61a0b14a61394779fae0d84e14f3c49473ea79/sql/custom/world/2026_11_26_41_world_forever_blackmaw_hold_live_spawns.sql)
describe two sightings of both movers. Use the reported horizontal coordinates
only. The reconstructed paths and spawn settings are not evidence.

- Withermaw 247195, observation 48142000, 3734.324 / 3369.234, frame 1029742
  at 73.78 / 24.25. The EG Link 71309 pull (3315) at 3734.58 / 3364.88
  is 4.36 yards away. Use the pull at 74.73 / 24.16 for the patrol marker.
- Impaan 247206, observation 48142002, 3348.147 / 3641.885, frame 1029741
  at 34.45 / 69.98. None of the four pulls is within the 3% threshold.
  Keep the route approach. The closest pull was 61.41 yards away.

## Shaper’s Terrace player pins

[Beester’s Dungeon Maps, player placements](https://github.com/JWPaasse/beesters-dungeon-maps/blob/b076147ff9d1c141cdf583d4c083e8a83c672347/tools/placed_positions.json#L424-L458)
uses the same 3:2 Santiago Reyes artwork. Compare the archived movement-type 0
spawns on map 3001 to these player marks by encounter ID.

- Nanaya, 3502, NPC 261809, spawn 48140010. Archive 72.84/60.28 and
  player 73.50/60.70 differ by 1.08% of map height. Mark as an archive match.
## Guide approaches on illustrated floors

[Forever Dungeon Routes 1.7.1](https://www.curseforge.com/wow/addons/forever-dungeon-routes/files/10300601),
Data/DefaultRoutes.lua, 14 Dec 2026. Approach coordinates as percentages
of the same illustrated floors match the routeBosses points in
[Dungeon Map Position Tracker](https://www.curseforge.com/wow/addons/dungeon-map-position-tracker/files/10183900)
to rounding. Treat these as one route source. They do not establish spawn locations.

- 1029742 Withermaw 23.44/47.73 (route ordering only)
- 1029741 Impaan the Imprisoner 43.07/71.16
- 1030011 Titanosaur 18.36/44.22

Preserve recorded starts
as a separate layer for the two Blackmaw Hold bosses.

## Ruins of Lordaeron approaches

[EG Link 70790](https://github.com/JIVESCORP/eg-link-output-wowf/blob/main/data/wowf/1.60.1.70790/creatures.json)
on map 2999, using frame 1029991 above. The first enemy of each approach
has a combat observation near both the route and a stationary archive entry.

- NPC 250626 at 1534.21, 127.25 projects to 63.83/62.73. Compare spawn
  21300106 at 63.87/63.05 and the approach to the Baron at 63.85/62.00.
- NPC 250622 at 1677.64, 340.18 projects to 42.93/41.02. Compare spawn
  21300045 at 44.07/41.45 and the path north to Bjork at 41.99/41.38.

[Method](https://www.method.gg/wow-forever/dungeons/ruins-of-lordaeron)
describes the two enemy groups. Treat the marks as places to check for
the first enemy, without assuming every mage or ghoul joins the pull.

## Alcaz Prison opening

NPC 255373, map 2994, frame 1029941. The [71037 log](https://github.com/JIVESCORP/eg-link-output-wowf/blob/main/data/wowf/1.60.1.71037/creatures.json)
records −8795.63, 2965.69 (34.17/69.64). Three
[71139 observations](https://github.com/JIVESCORP/eg-link-output-wowf/blob/main/data/wowf/1.60.1.71139/creatures.json)
at 35.72/71.30, 35.33/68.72 and 34.05/71.39 corroborate this combat area.
The [encounter guide](https://www.wowhead.com/forever/guide/alcaz-prison-dungeon-overview-location-rewards)
places two enchantresses with Ca’zass. The first step covers their control
during the same fight. Preserve both existing step links.

## Shaper’s Terrace panel and first-sighting markers

Project the [25 November observations](https://github.com/Karrz1/ForeverCore/blob/fb61a0b14a61394779fae0d84e14f3c49473ea79/sql/custom/world/2026_11_25_82_world_forever_shapers_terrace_live_spawns.sql)
on map 3001 through frame 1030011. Use only directly recorded rows.
The same file retains older hand-placed boss entries which are excluded here.
The [1 December clear](https://github.com/Karrz1/ForeverCore/blob/fb61a0b14a61394779fae0d84e14f3c49473ea79/sql/custom/world/2026_12_01_60_world_forever_shapers_terrace_panel_bosses.sql)
identifies the panel colors and reports the summons after activation.
Coordinates on the illustrated map remain approximate.

| Step | Recorded object or creature | ID | World X, Y | Map X%, Y% |
| --- | --- | --- | --- | --- |
| 1 | Cinder, fire panel | 673520 | -5912.026, -860.622 | 16.25, 70.31 |
| 3 | Snowtalon, ice panel | 672256 | -5439.085, -785.523 | 11.66, 16.46 |
| 4 | Ravasaur Stalker | 261934 | -5627.085, -1200.430 | 43.38, 36.07 |
| 5 | Izha'Rel | 253218 | -5631.651, -1225.237 | 45.30, 36.47 |
| 6 | Vitrix, green panel | 650303 | -5510.299, -1330.030 | 53.76, 22.08 |
| 8 | Bolt, yellow panel | 672255 | -5935.514, -1221.014 | 44.17, 71.32 |

A second stalker at 42.95/35.83 and Tor'Rel at 45.20/36.10 support
the two approach points. The mobile enemies may move away from these
first sightings. The four control locations remain distinct from the
[observed summon points](https://github.com/Karrz1/ForeverCore/blob/fb61a0b14a61394779fae0d84e14f3c49473ea79/src/server/scripts/Custom/Classic/instances/shapers_terrace/classic_instance_shapers_terrace.cpp#L417-L434).
Titanosaur and King Op project to the edge of or outside the painted
floor, so both existing guide markers retain their warnings.

### Krol’dok approach to Grox

The previous approach inherited the boss coordinates. Use the combat sighting nearest the
[entrance route](https://github.com/Checkov23/ForeverDungeonRoutes/blob/17b44ec029295307a1ddbf22bb2df2d0bfa8ab73/ForeverDungeonRoutes/Data/DefaultRoutes.lua#L615)
before Grox on frame 1030391. NPC 258102 has two positions here in
[70959](https://github.com/JIVESCORP/eg-link-output-wowf/blob/cc1a3c7a35079b9d1b5e4fdbbd742d7fbaad036a/data/wowf/1.60.1.70959/creatures.json)
and two more in [71037](https://github.com/JIVESCORP/eg-link-output-wowf/blob/cc1a3c7a35079b9d1b5e4fdbbd742d7fbaad036a/data/wowf/1.60.1.71037/creatures.json)
at (-7471.58, -3780.29) and (-7467.16, -3776.79). All four lie within 1.4% of map height
of the logged point. The observations establish neither patrol size nor a fixed spawn.

## Kormok in Scholomance

[ClassicDB](https://github.com/cmangos/classic-db/blob/master/Full_DB/ClassicDB_1_12_1_z2815.sql.gz)
spawn 2890399 (trigger 16047) at −24.898, 141.242, 84.0468 uses
creature_ai_scripts 1604701 and 1604702 to call creature_ai_summons 33
for NPC 16118. The summon at −21.7459, 141.394, 83.925 projects to
40.59/87.41 on floor 309, beside the trigger at 40.61/88.30.
[Forever guide](https://azeroth.wiki/forever/dungeons/scholomance/kormok)
confirms the laboratory and brazier. The coordinates come from Classic.

## Lord Hel’nurath in Dire Maul West

[ClassicDB](https://github.com/cmangos/classic-db/blob/master/Full_DB/ClassicDB_1_12_1_z2815.sql.gz)
event 8428 summons the Dreadsteed (14502) at −39.0447, 812.591, −29.4525,
or 34.99/57.81 on floor 238. Script 1450204 then calls NPC 14506.
The [Forever ritual guide](https://mobalytics.gg/wow-forever/dungeons/dire-maul-west-guide)
and [room description](https://foreverbase.org/en/db/instance/dire-maul-west/)
identify the same event. Only the circle is marked. The boss can join later.

## Guard Fengus in Dire Maul North

[Forever Dungeons](https://assets.foreverdungeons.com/fc88df8ff5ac8f89ac3d7e29/catalog.json)
spawn 20084379 (385.594, 316.105, 11.2214) projects to 44.82/78.17
on floor 235. [ClassicDB](https://github.com/cmangos/classic-db/blob/master/Full_DB/ClassicDB_1_12_1_z2815.sql.gz)
creature_movement_template 14321 waypoint 22 at 386.586, 316.939, 10.8767
projects to 44.75/78.05. Use the sighting along the path for pull 10.

## Dark Iron Ambassador in Gnomeregan

[Forever Dungeons](https://assets.foreverdungeons.com/fc88df8ff5ac8f89ac3d7e29/catalog.json)
spawn 20300376 (−698.351, 559.918, −282.06) projects to 44.01/58.78
on floor 229. [ClassicDB](https://github.com/cmangos/classic-db/blob/master/Full_DB/ClassicDB_1_12_1_z2815.sql.gz)
spawn 9000180 follows creature_movement_template 6228. Waypoint 11
(−701.512, 561.003, −282.06) projects to 43.89/59.33 at the same elevation.
Retain all 24 points, including the return along the lower levels.

## Mobile Alert Systems in Gnomeregan

Use the [ClassicDB](https://github.com/cmangos/classic-db/blob/master/Full_DB/ClassicDB_1_12_1_z2815.sql.gz)
creature_movement table, ordered by spawn and point. Check each observation
for NPC 7849 against all three recorded paths on map 90. Only one path falls within 3% of the
floor height for each observation. The nearest other paths in the XY plane
are 186.74, 265.75 and 29.61 yards away for pulls 3, 6 and 7 respectively.
The floor is inferred from the corridors on the artwork. Combat positions
identify the area and cannot establish the exact creature GUID.

| Pull | Floor | Spawn | Waypoint | Waypoint % | Observation % | Build |
| --- | --- | --- | --- | --- | --- | --- |
| 3 | 227 | 9000395 | 7 | 44.68, 69.83 | 45.05, 69.86 | 71309 |
| 6 | 228 | 9000396 | 16 | 43.83, 88.49 | 45.34, 88.87 | 70862 |
| 7 | 229 | 9000398 | 2 | 46.28, 53.97 | 47.89, 54.9 | 70938 |

## Warpwood Tangler by the east approach

[Build 71139](https://github.com/JIVESCORP/eg-link-output-wowf/blob/cc1a3c7a35079b9d1b5e4fdbbd742d7fbaad036a/data/wowf/1.60.1.71139/creatures.json)
records NPC 11464 at −65.91, −360.82. Compare all six [ClassicDB](https://github.com/cmangos/classic-db/blob/master/Full_DB/ClassicDB_1_12_1_z2815.sql.gz)
patrol paths in Dire Maul. The combat point is 0.02 yards from the segment
between waypoints 3 and 4 of creature_movement 4290362. The next closest
path is 24.01 yards away. Use the combat position on floor 240 for pull 2.
Keep the northern patrol (4290364) separate on pull 6. The combat log
does not identify the individual creature.

## Druid of the Fang before Skum

On [Forever Dungeons](https://assets.foreverdungeons.com/fc88df8ff5ac8f89ac3d7e29/catalog.json)
map 43, spawn 20086013 of NPC 3840 is at −209.561, −195.677, −62.2591.
Use the cropped floor 279 projection. [ClassicDB](https://github.com/cmangos/classic-db/blob/master/Full_DB/ClassicDB_1_12_1_z2815.sql.gz)
spawn 4300133 follows an eight-point linear path. Its second waypoint is
−195.439, −191.494, −63.4557. The sighting is 6.78 yards from the next
segment. All other archived paths or stationary positions for this NPC are
at least 47.21 yards away. This marks an archived area only. Do not assign
the combat samples near waypoint 3 to pull 23 as they also match pull 27.

### Disputed positions shown only during archive comparison

[ClassicDB](https://github.com/cmangos/classic-db/blob/master/Full_DB/ClassicDB_1_12_1_z2815.sql.gz)
(blob 0a77f5230a3d5d6db968678203dfe3b30c34b8a9) vs
[Forever Dungeons](https://assets.foreverdungeons.com/fc88df8ff5ac8f89ac3d7e29/catalog.json)
(build 70450). World x/y/z and projected percentages on the selected floor:

- Map 129 floor 1, NPC 7354: 1290255 (2364.75,904.524,28.7671) → 52.95/67.23
  vs 20031774 (2453.29,947.528,36.0121) → 46.88/48.50.
- Map 429 floor 4, NPC 11488: 4290558 (-84.3469,543.958,28.6151) → 20.20/81.24
  vs 20084381 (-14.613,542.093,28.6039) → 20.55/61.32.

The route already follows ClassicDB here. It cannot corroborate its own
coordinates. These records do not establish patrol paths or live spawn points.

### Dreamscythe · sunken-temple pull 5

[VMaNGOS](https://github.com/vmangos/core/releases/tag/db_latest), db-sqlite-0b25313.zip
(SHA256 49f23ae471fe48c0d4fbc442ca52dcc89648672a1a0c9021b768776279293317),
creature 300997, NPC 5721, creature_movement, 12 ordered waypoints.
The Forever Dungeons spawn ID is the same record plus 20000000. Count it only once.
The closest logged engagement in dispersedStarts (EG Link 71139) is 55.03/49.3.
Projecting onto segment 2–3 gives 55.41/49.64, a gap of 0.66% of map height.
The guide uses the actual engagement, not the projection. The polyline is historical.

### Illyanna Ravenoak · dire-maul pull 16

[VMaNGOS](https://github.com/vmangos/core/releases/tag/db_latest), db-sqlite-0b25313.zip
(SHA256 49f23ae471fe48c0d4fbc442ca52dcc89648672a1a0c9021b768776279293317),
creature 84381, NPC 11488, creature_movement, 16 ordered waypoints.
The Forever Dungeons spawn ID is the same record plus 20000000. Count it only once.
The closest logged engagement in dispersedStarts (EG Link 71139) is 30.95/83.41.
Projecting onto segment 7–8 gives 30.94/80.95, a gap of 2.46% of map height.
The guide uses the actual engagement, not the projection. The polyline is historical.

### Razorfen Downs · optional encounter

In the same VMaNGOS dump, pool_template 12901 has limit 1. Its pool_creature
records are GUID 31774 (7354, Ragglesnout) and 87241 (7344, Splinterbone
Warrior). They have different coordinates. This is archival context only.
No current Forever probability, replacement rule or position is inferred.
