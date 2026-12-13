# Forever dungeon maps and encounter art

The guide roster controls encounter numbers. The lines show one possible route. Some encounters are optional. A numbered marker opens its encounter, and nearby markers use leader lines when space is tight. Missing or ambiguous positions remain unmarked. Pull notes cover selected groups and approaches, without asserting complete spawn data.

## Sources

- Floor images in `public/images/wow/forever/routes` retain the filenames from [ForG](https://forg.gg/en/forever/dungeons/hall-of-thanes). Each file comes from `https://forg.gg/images/wow-forever/dungeon-maps/{filename}`. The filename without the floor and language suffix gives the guide slug. The floor route points use the original coordinate space. Encounter coordinates in `map/routes.json` are percentages. The combined Hall map replaces the old split minimaps.
- Named JPGs in `units` retain filenames from `https://www.method.gg/images/guides/dungeons/{filename}`. [Method](https://www.method.gg/wow-forever/dungeons/hall-of-thanes) also supplies encounter and pull observations alongside the existing guide references. Some entries represent groups, events or their leading creature.
- Numeric PNGs use [ClassicDB](https://github.com/cmangos/classic-db/tree/master/Full_DB) creature model IDs and the corresponding Wowhead model thumbnails at `https://wow.zamimg.com/modelviewer/classic/webthumbs/npc/{id % 256}/{id}.png`, with live thumbnails as fallback. Models can differ from Forever appearances.
- Icon filenames use WoW game icons from `https://wow.zamimg.com/images/wow/icons/large/{filename}`, ForG spell records and the existing Forever icon collection. The art belongs to the original owners. Confirm permission for third-party media before public distribution.
- Ezra Grimm, King Op, Mindless Horror and Warpwood Pod use thematic icons. Non-spell instructions such as escorts, environmental hazards and mechanics without a confirmed icon also use representative art. King Op has no confirmed mechanics in this guide.

Run `node --experimental-strip-types --test components/wow/forever/map/positionPins.test.mjs` from apps/web for map bounds, collisions, floor associations and local file checks.
