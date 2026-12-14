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

For 69 occurrences across 19 fights, spell IDs follow the encounter-specific
PullPlan references, verified against the Forever tooltip endpoint
https://nether.wowhead.com/forever/tooltip/spell/1302882?locale=0
(substitute the spell ID, checked 14 Dec 2026). Cast and channel times are
in seconds. Zero denotes an explicitly instant cast. Damage types refer to
the tooltip effect only. Omit unconfirmed fields and phase transitions.
Stalagmite is Stalagmite Upheaval, Horror is Beseech the Mists, Treants is
the Force of Nature seed and Unstable Dream uses the boss cast.
