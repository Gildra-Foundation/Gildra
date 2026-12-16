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

### Successful spell casts

Data from Efficient Games (https://efficient.games), licensed under CC BY 4.0.
[License](https://creativecommons.org/licenses/by/4.0/) · [EG Link creatures](https://github.com/JIVESCORP/eg-link-output-wowf/blob/main/DATASETS.md#creatures).
For each exact NPC and spell pair, take combatLog.casts[spellId].successes from
the newest wowf build with a positive count for that pair. Counts are totals
across logs for the build. They do not measure cadence, hit rate or damage.
Keep variants separate even if their localized names match. Check names and effects
against Forever spell records and enUS/ruRU tooltips. Omit unresolved scaling
tokens and mark unknown effects explicitly. Earlier reference sources remain
listed separately for historical stats and abilities.

### Seer's Boots

[Forever Twinking, item 2983](https://www.forevertwinking.com/items/2983) lists Defias Overseer
(NPC 634, zone 1581) with one positive loot window in four on 2026-12-14.
Use the player observations column, excluding Classic figures and zero sightings.
The source only displays a percentage after 100 looted corpses.

### Dungeon spell effects (client 1.60.1.71346)

Matched SpellID and the English SpellName for 762 distinct IDs on 14 Dec 2026.
For 124 missing descriptions use [SpellEffect](https://wago.tools/db2/SpellEffect/csv?build=1.60.1.71346),
following EffectTriggerSpell and summoning records where present. Read duration,
school and radius through SpellMisc, SpellDuration and SpellRadius on the same
build. SpellAuraOptions supplies proc chance and stack limits. A script event
alone does not establish a damage amount, cooldown, target count or server timing.
Descriptions include tactical advice, separate from recorded cast counts.

Cross-checks for scripted actions and context:
[The Drowned City](https://mmonerds.com/guides/the-drowned-city-guide-wow-forever/),
[Deluge](https://mobalytics.gg/wow-forever/dungeons/the-drowned-city-guide),
[Scholomance](https://undying.app/dungeons/scholomance),
[Blackmaw Hold](https://www.method.gg/wow-forever/dungeons/blackmaw-hold).

Effect 165 takes base points as percent of maximum health before mitigation.
For Vicious Maul (1245164) distinguish the initial 30% from periodic damage
(aura 89, base points 10, period 1000 ms, duration 10000 ms). These are client
values, not damage measured on players after mitigation.

For the 24 channels use SpellMisc.Attributes_1 flags 0x04 or 0x40. Display
SpellCastTimes.Base separately from SpellDuration.Duration. An indefinite
duration gets a channel label with no countdown. No duration is a promise
that the NPC will complete a channel uninterrupted.

### Armor measured in Forever

[ArmorDex 1.4.12](https://www.curseforge.com/wow/addons/mob-armor-forever/files/10193936)
ships WoW Forever 1.60.1 combat log readings in Data/BuiltInReadings.lua.
Match bundledArmorByLevel by numeric NPC ID and level. Retain all positive
observations for the guide roster (167 level readings on 141 NPCs). Exclude
the zero entries for Bloodaxe Veteran 9583 because they cannot establish base
armor. No model values, guessed class multipliers or player records are used.
The logs only identify the client version, not the exact patch build. Keep
the previous reference values separate. A recorded level may differ from
the reference range, as for Defias Blackguard 636 at level 21, also observed
by EG Link on build 71139.

Use the same release's bundledPowerProfiles for maximum mana at each level.
An explicit zero denotes a creature with no mana. Omitted values remain
unknown. Keep all 158 observations across 133 NPCs, including Warder Stilgiss
whose mana is recorded without an armor reading.

### Forever Scout encounter observations, 14 Dec 2026

[280013](https://guide.wow4ever.se/en/items/280013) is attributed to Tor'Rel
(261811). [11921](https://guide.wow4ever.se/en/items/11921) and
[11925](https://guide.wow4ever.se/en/items/11925) are attributed to Anger'rel
(9035) in Blackrock Depths. All three are in-instance reports of one hit
in two kills. Display counts scoped to the named member only. No inference
about the chance per chest opening. Exclude the Classic estimate for 11923.

### WoWCensus armor readings

Checked the [Forever bestiary](https://wowcensus.io/forever/npc/) on 14 Dec 2026.
The census slug on each unit points to its Health by level table. Match one
NPC ID, the name and EG Link maximum health on the same level. Exclude Mana Phantom
(multiple IDs). Keep the number of measurements,
which is distinct from a kill count. Skip levels already covered by ArmorDex.
The 50 additional readings cover 40 NPCs, including 20 without any armor data.
They reflect the logs, including atypical values such as Ghamoo-ra.

For 47 NPCs with matched identity and health (including eight
already covered by ArmorDex on all measured levels), use the Melee row
under Attacks on the same NPC page. Values are the observed hit range,
mean damage per hit and number of hits. These are aggregate samples across
players and levels, including absorbed damage. Keep casts and misses separate.

[Magmatus](https://wowcensus.io/forever/npc/magmatus/) has no numeric NPC
link on that page. Cross-check [Forever Wiki](https://www.foreverwiki.net/w/Magmatus/)
for 261316 in Hall of Thanes. His two recorded spell IDs (11970, 1293228)
and all three item IDs (270230, 270231, 271095) match the census links,
as do level 16 and 1,793 HP. The armor value 721 comes from 162 readings,
and the melee sample from 25 hits. Keep both separate from the eight loot runs.

### WoWCensus damage samples for abilities

For 43 NPC/ability pairs across 32 enemies, follow the ability links
in the Attacks table at each unit's census slug. Require both the linked
spell ID and the English spell name to match that NPC's own skill.
Store Hit for, Avg. damage per hit and Hits. One hit can be a periodic
tick or one target of an area effect. Never multiply by cast count.
Exclude rows with zero hits and unmatched IDs 1308474, 1240687 and 6547.
These logs are independent of the client descriptions and EG Link casts.

### AHledger loot windows

Matched the creature ID, instance and item link on 14 Dec 2026.
Preserve the rounded percentage and number of loot windows as published.
Do not infer a kill count, exact number of drops or personal chance.

- [Lady Anacondra](https://ahledger.com/wow-forever/npcs/3671) — item 14568, 0.9% of 320 windows.
- [Old Serra'kis](https://ahledger.com/wow-forever/npcs/4830) — item 252455, 0.4% of 243 windows.
- [Viscous Fallout](https://ahledger.com/wow-forever/npcs/7079) — item 6388, 1.1% of 367 windows.
- [Viscous Fallout](https://ahledger.com/wow-forever/npcs/7079) — item 7330, 0.3% of 367 windows.
- [War Master Voone](https://ahledger.com/wow-forever/npcs/9237) — item 10374, 0.1% of 687 windows.

### EG Link melee samples

Use combatLog.melee from the same wowf build and numeric level as each
health row. EG Link reports the low and high hit **before armor**, and
the number of hits. Exclude unknown levels, do not mix these with
WoWCensus readings on players, and never impute a missing level.
On 14 December this supplied 363 level rows for 301 NPCs, 17,979 hits.
See [creatures](https://github.com/JIVESCORP/eg-link-output-wowf/blob/main/DATASETS.md#creatures).

### EG Link maximum mana

From the health build use positive, distinct combatLog.maxPower["0"]
([PowerType.Mana](https://warcraft.wiki.gg/wiki/Enum.PowerType)).
The 156 readings cover 125 NPCs. Do not assign these values to levels
by array index. The export only keys them by resource type.

### Level conflicts

For 17 of the 20 conflicts, combatLog.levels contains positive counts.
Group the 25 observed NPC and level pairs by the exact set of wowf
build numbers. For example, Theka (7272) appears at level 45 on 70938
and 46 on 71091. Do not treat either build as proof of the full current
range. No positive level samples were available for 6228, 11501 or 16118.

### Cast attempts

castStarts.json lists seven starts for five additional spell IDs from
[Efficient Games EG Link](https://github.com/JIVESCORP/eg-link-output-wowf/tree/main/data/wowf)
(CC BY 4.0), grouped by NPC, spell and build. Display names use Forever
tooltip locales 0 and 7. These pairs have no recorded successes across
the reviewed builds. Exclude them from confirmed ability totals.

### Skill timing from combat logs

Use the "What it does" rows at https://wowcensus.io/forever/npc/{census.slug}/
from 14 December 2026. Match NPC IDs (Magmatus as documented above), then
follow each spell link and require matching numeric ID and English name.
63 pairs on 39 NPCs include 53 approximate combat intervals, 15 mean player
counts per simultaneous hit, nine observed debuff durations and five sets
of actual player interrupts. Preserve the published interrupt denominator.
These are neither cooldowns nor guaranteed full durations. Do not infer
interruptibility from missing successes. Omit Chilled 6136 on Defias Evoker
because it is not the same spell ID as the listed Frost Armor.

[WoWCensus Mana Phantom](https://wowcensus.io/forever/npc/mana-phantom/)
groups 246683 and 269475. Both appear in EG Link combatLog on map 2959
at level 28 with 3,327 HP and Mana Burn 11981 in builds 70888, 71091,
71309 and 71346. Show the combined armor and cast sample with both IDs
explicitly, outside the per-ID census. Keep individual armor unverified.

[Charlga Razorflank](https://wowcensus.io/forever/npc/charlga-razorflank/),
[Gelihast](https://wowcensus.io/forever/npc/gelihast/) and
[Sneed](https://wowcensus.io/forever/npc/sneed/) match NPCs 4421, 6243 and
643 by ID, level and logged maximum health. Sneed's reading duplicates
ArmorDex and is not counted twice. Chain Bolt is spell 8292.

## Client effect categories

For build 1.60.1.71346 use [SpellCategories](https://wago.tools/db2/SpellCategories/csv?build=1.60.1.71346)
with DifficultyID 0 only. Join by SpellID across dungeonIntel, dungeonCasts,
castStarts, raids/combatLog and raids/timeline. The values in spellCategories.json
are [DispelType, Mechanic]. Keep a single unambiguous row with at least one
nonzero field. Do not derive either field from the damage school or name.
Check the labels against [SpellDispelType](https://wago.tools/db2/SpellDispelType/csv?build=1.60.1.71346)
and [SpellMechanic](https://wago.tools/db2/SpellMechanic/csv?build=1.60.1.71346).
The client can classify beneficial spells too. A category does not establish
who can remove an effect or interrupt the cast. A missing row does not imply
immunity. No matches for the sealed raid encounters in this build.
