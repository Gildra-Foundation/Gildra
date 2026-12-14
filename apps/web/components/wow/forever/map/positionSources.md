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
