# Forever dungeon quest experience

Checked 15 December 2026 against [the NorgannonDB 1.9 quest cache export](https://github.com/zmarotrix/NorgannonDB/blob/d3d144a8b2d32ae7fb6a0390141f35b3aa55d216/data/quests.lua)
by exact quest ID. Only the numerical reward facts are used.
[Reward semantics](https://github.com/zmarotrix/NorgannonDB/blob/d3d144a8b2d32ae7fb6a0390141f35b3aa55d216/SPEC.md#L127-L129)
distinguish 102 records with xpConfirmed from Classic fallback values.
The guide displays the full amount before player-specific adjustments.
Confirmed quests 5122 and 7508 award no XP.

All 83 non-level-60 records also agree with the corresponding Out of Games
quest cards. For example, [84330](https://outof.games/realms/forever/quest/84330-a-wee-bit-o-necromancy/)
and [79360](https://foreverdb.net/quest/79360-elemental-aid) award 16900
and 6950 XP respectively. For level 60, the separate database reports lower
numbers on 17 quests. Do not mix those figures with full cache rewards.

For the 11 class-restricted quests, decode the same quest record's classes
mask with bit (class ID minus one). Match labels against the Forever roster.
Quest 7508 permits both warriors and paladins.

## Reward choices

Data from Efficient Games (https://efficient.games), licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
[Forever client 71346](https://github.com/JIVESCORP/eg-link-output-wowf/blob/cc1a3c7a35079b9d1b5e4fdbbd742d7fbaad036a/data/wowf/1.60.1.71346/quests.enUS.json)
provides the ordered choices and quantities for quests 1139, 7488, 92066,
95924 and 95925. In each case take one item. The first entry is not
guaranteed. English names match the NorgannonDB item IDs. Russian names
for the ten additions are editorial translations.

## Coins

Use rewards.money in copper from the same 71346 snapshot, without
converting experience to currency. For ten of the twenty additions
[recorded turn-ins](https://github.com/JIVESCORP/eg-link-output-wowf/blob/cc1a3c7a35079b9d1b5e4fdbbd742d7fbaad036a/DATASETS.md#turn_ins)
independently include the exact amount. The other ten are cache values.

## Faction

Match Out of Games Forever quest IDs against NorgannonDB race masks and
the client. A broad client race mask alone does not grant access to an
enemy quest giver. For example, [1654](https://outof.games/realms/forever/quest/1654-the-test-of-righteousness/)
uses mask 5 in NorgannonDB and is tagged Alliance. Leave 84330 without a
faction label because the sources disagree. Class limits remain separate.

## Level requirements

Thirteen locale/build cache files each agree on minimum level 15 for
[97288](https://outof.games/realms/forever/quest/97288-unending-torment/)
and 38 for 1475. [Out of Games](https://outof.games/realms/forever/quest/1475-into-the-temple-of-atalhakkar/)
and NorgannonDB report 41 for 1475. Show both figures until an actual
acceptance settles the discrepancy. Prior quest 1469 is a separate step.

## Attunement to the Core

The client has two records with the same title. [Server scans](https://github.com/JIVESCORP/eg-link-output-wowf/blob/cc1a3c7a35079b9d1b5e4fdbbd742d7fbaad036a/data/wowf/1.60.1.71346/quest_scan.json)
returned 7487 for both factions. 7848 is in noData. The client cache for
builds 70888, 70938, 70959, 71037, 71091, 71139, 71309 and 71346 returns
7487 with the same objective (18412), 19800 copper and spell 22877.
NorgannonDB flags 7487 as hidden in Questie but has xpConfirmed and 6600
for this exact ID. Level 60, XP difficulty 5 and multiplier 1.0 also
match quest 5213. The Azeroth Wiki page provides directions only.

## Player-facing spell rewards

Use the client reward displaySpells entry 10140 for 7463, not its
teaching spell 10143. Spell 22877 on 7487 grants the Lothos shortcut.
Check names in the [Russian spell table](https://wago.tools/db2/SpellName/csv?build=1.60.1.71346&locale=ruRU).
Spell 427931 on 78676 only removes quest items. Exclude it.

## Objectives

Short editorial instructions in both languages use the same EG Link
Forever quest caches. Resolve each numeric quest ID in the newest enUS
file containing it up through build 71346. Check objectivesText, description,
objective type, object ID and amount together. A monster ID and an item ID
can refer to different things even when the number matches. On 95682 the
two monster entries are 275045 and 275044. Only 284844 is an item.
For 96394 the description also mentions Anvilmar, while the two counted
goals cover apparitions and souls. The following quest 96395 names Faldrim.
Do not treat delivery or dialogue quests as additional boss kills.

## Earlier steps

Cross-check EG Link nextQuestId pointers with the same NorgannonDB
prerequisites, exclusiveTo and breadcrumbFor fields. An incoming pointer
alone does not prove a hard requirement. Mark five breadcrumbs as optional
and 84319 as related. Keep both predecessors for 92752 and 95776.
The three variants of Call of Air are alternatives, while 92345 leads
to 92344 for the Alliance and 92346 leads elsewhere for the Horde.
Identify similarly named steps by quest ID. For 1475, the final step
of the [temple chain](https://azeroth.wiki/forever/quests/into-the-temple-of-atal-hakkar),
show 1469 even when the character meets the level requirement.
