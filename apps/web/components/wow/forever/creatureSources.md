# Dungeon creature identities

Each entry in dungeonIntel.json uses the numeric NPC ID of the creature page. The encounter key is for navigation. A group name does not identify a single NPC. In particular, numbers in model names such as Crowd Pummeler 9-60, Arcane Nullifier X-21 and Electrocutioner 6000 are not NPC IDs.

On 2026-12-14 we compared each NPC with the Forever tooltip by ID (locale 0 and locale 7 for localized names), for example [Swarming Imp](https://nether.wowhead.com/forever/tooltip/npc/255247?locale=0). The rank is the tooltip classification. Creature type 10 is the game's unspecified type, also recorded in the [EverlookDB NPC export](https://everlookdb.com/downloads/npcs.json). Where numeric levels disagree, keep the guide's reference beside the other stats and show the tooltip level separately. Neither value establishes a confirmed live level.

For each member of the Seven and Lost Dwarves the individual Azeroth Wiki page supplies the reference stats and spell IDs. Each card links to its source. We matched spells against the Forever spell records. See [Vile'rel](https://azeroth.wiki/forever/creatures/vile-rel) and [Olaf](https://azeroth.wiki/forever/creatures/olaf).

### Observed maximum health

Data from Efficient Games (https://efficient.games), licensed under CC BY 4.0.
[License](https://creativecommons.org/licenses/by/4.0/) · [EG Link datasets](https://github.com/JIVESCORP/eg-link-output-wowf/blob/main/DATASETS.md#creatures).
For each NPC ID, use the latest available wowf build with nonempty combatLog.maxHealth in creatures.json.
Group distinct readings by level and translate labels. These samples cover only the levels seen in that build.
Keep reference health and historical provenance separate.

### Blackrock Depths containers

WoWSims Forever item sources for NPC 9034, zone 1584, list 11920–11923, 11925–11927 and 11929.
11923 also has a Secret Safe source under 9438. Cross-check [Ladderly](https://ladderly.gg/forever/loot/blackrock-depths)
and [container 169243](https://www.wowforeverfriends.org/objects/169243/chest-of-the-seven/).
These are reference associations. Only the items with recorded openings have a measured frequency.
