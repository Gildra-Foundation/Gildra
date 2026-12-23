# World of Warcraft icons for Forever

Filenames are Blizzard FileDataIDs, not item or spell IDs. Inventory comes from
the Forever 1.60.1.70862 item, spell, recipe, profession and class data used on the site.
The extension lists are in apps/web/lib/forever/database/bundledIcons.json.

* PNGs are original icons from the local Gethe/wow-ui-textures archive, revision
  d23deaf8f44a7d280dc974a5c9d5321c013db59b. Matched by full interface/icons
  filename using https://github.com/wowdev/wow-listfile (community-listfile.csv).
* WebP files come from https://foreverdb.net/icons/{FileDataID}.webp .
* JPEG files come from https://wow.zamimg.com/images/wow/icons/large/{FileDataID}.jpg .
* Unavailable texture IDs are listed in `absent`. If no original is usable,
  `lib/forever/database/illustrations.json` maps specific item and spell IDs to
  illustrative game artwork, then the UI falls back to the category emblem.
  These assignments are editorial. They do not change game data or imply that
  Blizzard assigned that icon. Pets and mounts share art within each family.

The 221 illustrations were checked against the Forever 1.60.1.70862 tables
[SpellMisc](https://wago.tools/db2/SpellMisc?build=1.60.1.70862),
[SpellEffect](https://wago.tools/db2/SpellEffect?build=1.60.1.70862),
[Item](https://wago.tools/db2/Item?build=1.60.1.70862) and Wowhead Forever
tooltips by type and ID. 201 spell records and 4 items lacked specific art.
For the remaining 16 spells, the texture IDs were known but no usable image
was available. Recheck those IDs on game updates.

Game artwork belongs to Blizzard Entertainment.
