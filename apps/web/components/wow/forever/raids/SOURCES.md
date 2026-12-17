# Forever raid journal

- [Blizzard raid overview](https://news.blizzard.com/en-us/article/24303009/world-of-warcraft-forever-raid-overviewlocations-raid-sizes-and-attunement) for size, locations and attunement. Encounter order follows the project roster, not a mandatory route.
- Blizzard game renders via NeverFF at `https://www.neverff.com/wow/raids/bosses/<slug>.webp`. The three encounters with no render use the raid scene. Blizzard zone maps via [WoW Forever Raid](https://wowforeverraid.com/) from `s_3919030j554f5r/map-mount-hyjal.9bf0ee2dd2.webp` and `s_3919030j554f5r/map-dustwallow-marsh.f9d2cf71a9.webp` on img.wowforeverraid.com. The two Hyjal portal locations are community estimates.
- Strategy notes checked against [Method](https://www.method.gg/wow-forever/raids) per encounter and [Hyjal client abilities](https://wowforeverbuilds.com/raids/hyjal-summit).

Run `python3 scripts/forever-auction/raid_journal.py /path/to/db.json` with the WoWSims revision specified by `scripts/forever-auction/raid-proof.json`. This exports reviewed non-excluded drops independently of simulator class support. Names, equipment stats and icons use the matching Forever picker snapshot. Missing rates are unknown.

## Interior maps

The five Forever interiors and standalone SVG path layers are converted from [ForeverDungeonRoutes 17b44ec](https://github.com/Checkov23/ForeverDungeonRoutes/tree/17b44ec029295307a1ddbf22bb2df2d0bfa8ab73), GPL-3.0-or-later. The independent map pack includes the original BLP files, route file, conversion source and license in /images/wow/forever/raids/interior/source.zip. Boss positions are approximate points from the public run described there. The gate is shown instead of speculative prison boss coordinates. Onyxia's Lair uses the Blizzard zone 2159 map from https://wow.zamimg.com/images/wow/maps/enus/original/2159.jpg.

## Pulls and models

- Pull boundaries, tank assignments and escape lanes are recommendations. Check local patrols and casts. Timings are approximate. See [PullPlan for Hyjal](https://pullplan.net/hyjal-summit/bandalar.html), [Hyjal raid feedback](https://www.reddit.com/r/wowforever/comments/1yk2zb3/hyjal_summit_the_stuff_that_actually_cost_us/), [Onyxia](https://pullplan.net/onyxias-lair/onyxia.html), [Barrow Deeps](https://questcorehq.com/wowdb/forever/guides/raids/the-barrow-deeps), [raid leader chapter notes](https://www.youtube.com/watch?v=NefckV7aA5A&t=2015s) and [prison access](https://pullplan.net/barrow-deeps/unlock-final-bosses.html).
- Model references use Classic modelviewer display IDs. Only Onyxia has a direct Classic counterpart here. Do not equate illustrative displays with verified Forever appearances or encounter animations.
- Enemy abilities and priorities checked against the dangerous trash sections on Foreverbase for [The Barrow Deeps](https://foreverbase.org/en/db/instance/the-barrow-deeps/), [Hyjal Summit](https://foreverbase.org/en/db/instance/hyjal-summit/) and [Onyxia’s Lair](https://foreverbase.org/en/db/instance/onyxias-lair/). Group names describe enemy families, not guaranteed pulls.

The catalog background teldrassil-harbor.webp is a generated scene of Teldrassil with the Hyjal Summit card as a style reference, December 2026.

Weekly regional reset hours follow [Blizzard 24320506](https://news.blizzard.com/en-us/article/24320506/world-of-warcraft-forever-raids-now-live). DST is projected using server-region wall clocks.

Role counts are suggested starting groups, not fixed requirements. Compared with [Barrow Deeps](https://wowhandbook.com/raids/barrow-deeps/) and [raid composition examples](https://theforeverguides.com/tools/raid-comp/).

Each entry in timeline.json links to the encounter analysis on PullPlan. The first occurrence of a cast is an example from recorded fights. The anchor can be a mechanic or a phase change. Health transitions use percentages. Do not extrapolate the sample into a fixed timer or predict prison mechanics.

For 69 original timeline references across 19 fights, spell IDs follow the encounter-specific
PullPlan references, verified against the Forever tooltip endpoint
https://nether.wowhead.com/forever/tooltip/spell/1302882?locale=0
(substitute the spell ID, checked 14 Dec 2026). Cast and channel times are
in seconds. Zero denotes an explicitly instant cast. Damage types refer to
the tooltip effect only. Omit unconfirmed fields and phase transitions.
Stalagmite is Stalagmite Upheaval, Horror is Beseech the Mists, Treants is
the Force of Nature seed and Unstable Dream uses the boss cast.

## Chase drops in Forever

Checked each Icy Veins boss guide on 14 December 2026 against the English
equipment name and encounter in the Forever journal. The category describes
relative rarity. Do not copy the general 3% estimate to individual items.
Only show a number from the separate item-specific rates pipeline.

- [Chillhowl](https://www.icy-veins.com/wow-forever/chillhowl-boss-guide) — Chillhowl's Dominion (279493)
- [Elder Tangleclaw](https://www.icy-veins.com/wow-forever/elder-tangleclaw-boss-guide) — Warbelt of the Wildlord (279497)
- [Khalith the Dreadspinner](https://www.icy-veins.com/wow-forever/khalith-the-dreadspinner-boss-guide) — Broodweaver's Sabatons (279496)
- [Well of Sorrow](https://www.icy-veins.com/wow-forever/well-of-sorrow-boss-guide) — Leggings of Overwhelming Power (279495)
- [Amethrax](https://www.icy-veins.com/wow-forever/amethrax-boss-guide) — Vambraces of Echoing Stone (279494)
- [Bandalar](https://www.icy-veins.com/wow-forever/bandalar-boss-guide) — Starbreaker Gauntlets (278496)
- [Ancient of Decay](https://www.icy-veins.com/wow-forever/ancient-of-decay-boss-guide) — Cord of Ancient Burden (278497)
- [Time-Lost Battalion](https://www.icy-veins.com/wow-forever/time-lost-battalion-boss-guide) — Astraea's Promise (278498)
- [Sylvestris Dusksong](https://www.icy-veins.com/wow-forever/sylvestris-dusksong-boss-guide) — Kindred Bands (278499)
- [Old Gloomlurker](https://www.icy-veins.com/wow-forever/old-gloomlurker-boss-guide) — Boots of Hidden Tracks (278503)
- [Gharalis the Abyssal](https://www.icy-veins.com/wow-forever/gharalis-the-abyssal-boss-guide) — Gharalis' Nightmare (278504)
- [Kathris the Haunted](https://www.icy-veins.com/wow-forever/kathris-the-haunted-boss-guide) — Shackles of Lost Sisters (278505)
- [Anara Chillwind](https://www.icy-veins.com/wow-forever/anara-chillwind-boss-guide) — Convergence Plate (278500)
- [Elder Minderel](https://www.icy-veins.com/wow-forever/elder-minderel-boss-guide) — Blackthorne Boots (278501)
- [Tracker Stillwind](https://www.icy-veins.com/wow-forever/tracker-stillwind-boss-guide) — Stillwind's Bindings (278502)
- [Council of Thorns](https://www.icy-veins.com/wow-forever/council-of-thorns-boss-guide) — Ring of Root and Star (278506)
- [Nythus the Dreambound](https://www.icy-veins.com/wow-forever/nythus-the-dreambound-boss-guide) — Dream Prison Shackles (278507)
- [The Wild King](https://www.icy-veins.com/wow-forever/the-wild-king-boss-guide) — Thaloruun, Crown of the Wild King (278488)
- [Onyxia](https://www.icy-veins.com/wow-forever/onyxia-boss-guide) — Black Court Bindings (279047)

## Recorded raid opponents

Data from [Efficient Games](https://efficient.games), licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
[EG Link combatLog](https://github.com/JIVESCORP/eg-link-output-wowf/blob/main/data/wowf/1.60.1.71346/creatures.json),
build 1.60.1.71346. combatLog.json selects NPCs with positions exclusively on
249 or 3052, excluding critters 4075, 16068, 266345. Grouped by raid and
NPC ID, translated for RU (editorial names where client names are missing).
Keep each level's maxHealth and melee range together. Entries count sessions.
Neither spell starts nor successes imply an interrupt, a timer, or a kill.
These records include summons. They do not prove pack membership or spawn points.

[Blizzard raid changes, 10 December 2026](https://us.forums.blizzard.com/en/wow/t/wow-forever-raid-adjustments-%E2%80%93-december-10/2446356/1)
cover thirteen encounters and two raid-wide sets of changes. Preserve log
readings without applying modifiers a second time.

## Prison spell previews, 14 December 2026

[Barrow Deeps, Swing Timer](https://swingtimer.com/raids/barrow-deeps/)
and Umbral Market's client notes for
[Del’lynar](https://umbralmarket.com/forever/guides/barrow-deeps/dellynar-songwood),
[Ravus and Darlissa](https://umbralmarket.com/forever/guides/barrow-deeps/ravus-and-darlissa)
and [Sonya](https://umbralmarket.com/forever/guides/barrow-deeps/sonya-darkhallow)
identify spell candidates. Cross-check spellPreview.json IDs with the Forever
tooltip API (/forever/tooltip/spell/{id}, locales 0 and 7). The client has
English placeholders in ruRU. Russian names are editorial. Icon filenames
follow the client icon keys. For Arcane Orb use cast 1295752, not the
instant payload 1295764. Subjects 1293030 and 1293031 count independently.
The Warden spells do not establish which abilities Sonya actually casts.
Keep recommendations conditional. No sequence, phases, positions or loot
are established by spell descriptions. Exclude these from kill timelines.

### Combat positions on the raid maps

Use only the positions from the above EG Link sample on the same map and NPC ID.
The SHA-256 of creatures.json is 83ee10d3fc436bc7c0845c9d479ce6f8a8578f9b2c19ff3edc9c1cb868b7489d.
For each world (x,y) project to image percentages
[100 × (left − y)/(left − right), 100 × (top − x)/(top − bottom)].
The ForeverDungeonRoutes revision above gives (bottom, right, top, left) in
Data/Pictures.lua for 3052, floor 1030521 (40.12, −1036.2, 1607.41, 1313.58)
and Data/Floors.lua for 249, floor 248 (−223.83, −371.73, 98.25, 111.38).
Round only the final percentages to two decimals. Preserve the source order
for browsing. It is not a timeline. No map 2981 positions in this sample.

## Disputed Hyjal drop, 15 December 2026

[Method](https://www.method.gg/wow-forever/raids/hyjal-summit/gharalis-the-abyssal)
and [WoW Forever Progress](https://wowforeverprogress.com/en/raids/hyjal-summit/gharalis-the-abyssal)
list Dreamless Sky Epaulets (278441) with Gharalis. The [WoWTBC table](https://wowtbc.gg/warcraftforever/loot-tables/raids/hyjal-summit/)
now lists Nythus in its encounter and item data. Neither the 60.tools kill samples
nor NeverFF provides a matching rate. Keep a single record and the old link,
surface the discrepancy in both guides and search, and include the row under
either filter until an observed drop resolves the disagreement.

## Well of Sorrow — spell identification, 15 Dec 2026

[Zephras, NPC 259866](https://zephras.com/forever/enUS/npc/259866/) reports
Summon Tears in nine kills on build 1.60.1.71346. The [instant boss spell](https://nether.wowhead.com/forever/tooltip/spell/1293400?locale=0)
references [the individual tear summon](https://nether.wowhead.com/forever/tooltip/spell/1293401?locale=0).
Index the former. Keep the first occurrence from PullPlan separate from the
observed repeat interval. The summon does not establish a damage school.

For Power Overwhelming, the same Zephras sample identifies the [three-second
boss cast](https://nether.wowhead.com/forever/tooltip/spell/1311134?locale=0).
PullPlan links the [player aura](https://nether.wowhead.com/forever/tooltip/spell/1293537?locale=0)
in [fight 71](https://forever.warcraftlogs.com/reports/4MnvkrafJC1qNWFy?fight=71&type=auras&spells=debuffs&ability=1293537&view=events).
The timeline time refers to the observed effect. Do not shift it by the cast
duration or use the cast's school as the damage school of the aura.

## Nythus — Crushing Brambles, 15 Dec 2026

[Zephras Hyjal deaths by encounter](https://zephras.com/guides/dungeons-raids/hyjal-summit/)
links Nythus to [1271000](https://zephras.com/forever/enUS/spell/1271000/).
The [Forever tooltip](https://nether.wowhead.com/forever/tooltip/spell/1271000?locale=0)
identifies an instant immobilizing effect that prevents actions and deals Nature damage.
Do not infer the damage interval from this tooltip. It differs from the
[recorded fights](https://pullplan.net/hyjal-summit/nythus.html).

## Phase abilities, 15 Dec 2026

Related spells are alternatives or follow-up actions in the named event.
The time applies to the event, not to every related cast. IDs and durations
were checked against the Forever spell tooltips as above.

[The Wild King](https://pullplan.net/hyjal-summit/the-wild-king.html)
chooses one of Spider (1268815), Dread Raven (1268774) and Thunder Lizard
(1268826). Each transformation takes 3 seconds and lasts 30 seconds.
The later Wild Form is a different cast.

[Ancient of Decay](https://pullplan.net/hyjal-summit/ancient-of-decay.html):
+6 to +13 marks the explosions, not the appearance of mushrooms. Spore
Explosion (1315458) takes five seconds for each individual mushroom.

[Kathris](https://pullplan.net/hyjal-summit/kathris.html): the three health
thresholds trigger Soul Tether (1270498). Fractured Soul (1269557) hits
about five seconds after cast start. Omit the disputed damage fraction.
Soul Vigor (1270187) stacks on spawn, independent of whether the souls arrive.

[Time-Lost Battalion](https://pullplan.net/hyjal-summit/time-lost-battalion.html)
records the wave order. Glaive (1289449) and Poison Spear (1294189) belong
to different adds. The approximate first arrival is not a spell timer.

[Onyxia](https://pullplan.net/onyxias-lair/onyxia.html) documents Breath
(1297517), guard Blast Nova (1298428), Bellowing Roar and Lava Eruption
(1297431). [Onyxia kill observations](https://zephras.com/forever/enUS/npc/10184/)
identify Roar as 22686. No event ID for flight, landing or whelp arrival.

December 17, 2026 — optional Umbrinoth after Sonya. [POLAR kill footage](https://www.youtube.com/watch?v=pJ5U-Vzq1nY), [kill coverage](https://www.warcrafttavern.com/forever/news/polar-claims-world-first-barrow-deeps-in-wow-forever/), [unlock method](https://wow.gg/guides/wow-forever-barrow-deeps-final-bosses). The eight main encounters retain their numbering. No inferred loot or map coordinates.
