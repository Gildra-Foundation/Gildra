# Forever guide icons

The mapping in lib/forever/database/guideIcons.json is keyed by Forever record type and ID.
For each spell and item, the icon name comes from
https://nether.wowhead.com/forever/tooltip/{type}/{id}?locale=0 .
Icons are served locally from https://wow.zamimg.com/images/wow/icons/large/{icon}.jpg .
Already bundled raid previews are reused. The spell list covers raid timelines, related abilities
and enemy casts. The item list supplements the existing local FileDataID assets for quest rewards.

The same mapping covers additional Forever library records that omit FileDataID
but have a named icon in their own Wowhead Forever tooltip.
