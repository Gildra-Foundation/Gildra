# Forever dungeon maps and encounter art

The guide roster controls encounter numbers. The lines show one possible route. Some encounters are optional. A numbered marker opens its encounter, and nearby markers use leader lines when space is tight. Missing or ambiguous positions remain unmarked. Pull notes cover selected groups and approaches, without asserting complete spawn data.

## Sources

- Floor images in `public/images/wow/forever/routes` retain the filenames from [ForG](https://forg.gg/en/forever/dungeons/hall-of-thanes). Each file comes from `https://forg.gg/images/wow-forever/dungeon-maps/{filename}`. The filename without the floor and language suffix gives the guide slug. The floor route points use the original coordinate space. Encounter coordinates in `map/routes.json` are percentages. The combined Hall map replaces the old split minimaps.
- Named JPGs in `units` retain filenames from `https://www.method.gg/images/guides/dungeons/{filename}`. [Method](https://www.method.gg/wow-forever/dungeons/hall-of-thanes) also supplies encounter and pull observations alongside the existing guide references. Some entries represent groups, events or their leading creature.
- Numeric PNGs use [ClassicDB](https://github.com/cmangos/classic-db/tree/master/Full_DB) creature model IDs and the corresponding Wowhead model thumbnails at `https://wow.zamimg.com/modelviewer/classic/webthumbs/npc/{id % 256}/{id}.png`, with live thumbnails as fallback. Models can differ from Forever appearances.
- Icon filenames use WoW game icons from `https://wow.zamimg.com/images/wow/icons/large/{filename}`, ForG spell records and the existing Forever icon collection. The art belongs to the original owners. Confirm permission for third-party media before public distribution.
- Ezra Grimm, King Op, Mindless Horror and Warpwood Pod use thematic icons. Non-spell instructions such as escorts, environmental hazards and mechanics without a confirmed icon also use representative art. King Op has no confirmed mechanics in this guide.

Run `node --experimental-strip-types --test components/wow/forever/map/positionPins.test.mjs` from apps/web for map bounds, collisions, floor associations and local file checks.

## Pull map data

The Classic layer samples dangerous enemies near the route in the 19 returning dungeons. Coordinates come from the ClassicDB z2815 creature and creature_template tables and Blizzard [UiMapAssignment](https://wago.tools/db2/UiMapAssignment) floor regions. Horizontal position is (maxY − worldY) / (maxY − minY) and vertical position is (maxX − worldX) / (maxX − minX). Wailing Caverns uses an inset for the cropped map. For overlapping floors, prefer the closest route segment. Markers represent nearby enemies within 11 world units of the first one, filtered to avoid crowding. These are Classic references. They do not establish linked aggro, live Forever coordinates, patrol paths or complete counts. IDs 7470 and 6425 are Classic creature display IDs. Swarming Imp uses Method's swarming-imp-60-thumbnail-fa6a1b4d19952fd6.jpg.

Guide groups use the area of a documented fight or approach. The Hall bridge is a staging point on the route before Durgen. Portrait offsets are for readability. Pull numbers refer to the displayed itinerary, while encounter links keep the guide's original boss numbering.

The marked Classic sample excludes neutral scarabs from the pull sequence. [Scarab](https://keldurn.com/en/classic/db/npc/7269-scarab) is a warning in Theka’s fight. [Sandfury Shadowhunter](https://www.wowhead.com/classic/npc=7246/sandfury-shadowhunter) can cast Hex. The Brinescale Priestess uses a healing symbol. See Method's [Drowned City](https://www.method.gg/wow-forever/dungeons/the-drowned-city), [Blackmaw Hold](https://www.method.gg/wow-forever/dungeons/blackmaw-hold) and [Alcaz Prison](https://www.method.gg/wow-forever/dungeons/alcaz-prison) for the additional enemy tactics.

## Illustrated Forever floors

The nine Forever additions use original 3000 × 2000 JPEGs from [Santiago Reyes](https://sreyesmaps.com/galeria). Keep the signatures and the per-map links from the credit field. See [the author's usage terms](https://sreyesmaps.com/post/proyecto-atlas-de-azeroth-forever). Dalaran starts in the sewers. Pins use percentages of the illustrated floor. The old minimap polylines do not apply to these projections. Locations for Alcaz, Blackmaw, Krol'dok, Shaper's Terrace and The Drowned City are approximate room references.
