Midnight S2 guide snapshot

- NPC identity, portraits and reviewed mechanics use combat.json. Base level, health, positive control flags and patrolling clone IDs use the pinned MDT files in mdt.json. Missing flags do not imply immunity.
- Entrances join map/pois.json and map/maps.json by journalInstanceId and mapId. Coordinates are normalized. Tiles use zoom 2.
- Encounter IDs and order come from JournalEncounter in gear-farm-rewards.json. Explicit NPC lists distinguish council encounters and exclude minibosses.
- Intersect JournalEncounterItem with Raidbots encounter-items (12.1.7.71401, 317809f3a19d61fc7c5c1b99b8b547d6) using both journal and instance -1 sources. Use bonus-upgrade-sets for key tracks. Never infer drop rates or BiS from inclusion.
- Item labels and spell timing/range fields from nether.wowhead.com/tooltip/{item,spell}/{id} locales 0 and 7. Blizzard item icons from wow.zamimg.com/images/wow/icons/medium. Live NPC display metadata verified against wow.zamimg.com/modelviewer/live/meta/npc.
