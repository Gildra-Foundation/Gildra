import returningGuides from "./returningGuides.json";
import type { InstanceMap } from "./InstanceMaps";
import type { Lang } from "@/lib/i18n-paths";
type Localized = Record<Lang, string>;
export type DungeonGuide = {
  entrance: Localized;
  preparation?: Localized[];
  route?: { title: Localized; description: Localized; bosses: string[] }[];
  map: string;
  maps?: InstanceMap[];
  viewBox?: string;
  bosses: { name: string; nameRu?: string; portrait?: string; preparation?: Localized[]; mechanics?: { name: string; nameRu?: string; response: Localized; icon?: string; audience?: Localized; roles?: ("tank" | "healer" | "dps")[] }[] }[];
  trash?: { name: string; portrait?: string; ability: string; response: Localized }[];
  sources: string[][];
};
/** Observed encounters and client rosters are reconciled in docs/forever/OTHER-DUNGEONS.md. No inferred pack positions. */
export const dungeonGuides: Record<string, DungeonGuide> = {
  ...returningGuides,
  "ruins-of-lordaeron": {
    "entrance": {
      "en": "Enter through the ruined courtyard above Undercity, in Tirisfal Glades.",
      "ru": "Вход находится в разрушенном дворе над Подгородом, в Тирисфальских лесах."
    },
    "map": "/images/wow/forever/ruins-of-lordaeron/2.webp",
    "bosses": [
      {
        "name": "Witherfang",
        "preparation": [
          {
            "en": "Clear the patrol path before pulling Witherfang and its two escorts. Focus the boss first.",
            "ru": "Зачистите путь патруля перед пулом Сухожвала с двумя спутниками. Сначала убейте босса."
          }
        ],
        "mechanics": [
          {
            "name": "Leech Poison",
            "icon": "/images/wow/forever/icons/136067.webp",
            "response": {
              "en": "Remove the poison from the tank when possible: it drains health and heals the boss. Heal through the damage while it remains.",
              "ru": "По возможности снимайте яд с танка: он вытягивает здоровье и лечит босса. Пока яд действует, восполняйте потерю здоровья."
            }
          }
        ]
      },
      {
        "name": "The Baron",
        "mechanics": [
          {
            "name": "Knockout",
            "icon": "/images/wow/forever/icons/132939.webp",
            "response": {
              "en": "Keep the tank healed through the stun.",
              "ru": "Поддерживайте здоровье танка перед оглушением."
            }
          }
        ]
      },
      {
        "name": "Viktor the Vile",
        "preparation": [
          {
            "en": "Use the chimney in the house southwest of Lordamere Overlook to start this optional encounter. Five waves precede Viktor; conserve mana and let the tank pick him up.",
            "ru": "Для этого необязательного боя активируйте дымоход в доме к юго-западу от Лордамерской заставы. Перед Виктором идут пять волн; берегите ману и дайте танку забрать босса."
          }
        ],
        "mechanics": [
          {
            "name": "Leech Poison",
            "icon": "/images/wow/forever/icons/136067.webp",
            "response": {
              "en": "Remove the poison from the tank when possible: it drains health and heals the boss. Heal through the damage while it remains.",
              "ru": "По возможности снимайте яд с танка: он вытягивает здоровье и лечит босса. Пока яд действует, восполняйте потерю здоровья."
            }
          }
        ]
      },
      {
        "name": "The Abandoned",
        "preparation": [
          {
            "en": "The statue in Market Square starts three waves before the boss appears.",
            "ru": "Статуя на Рыночной площади запускает три волны перед появлением босса."
          }
        ],
        "mechanics": [
          {
            "name": "Life Drain",
            "response": {
              "en": "Stun the boss as Life Drain starts to stop it draining the tank.",
              "ru": "Оглушайте босса в начале «Похищения жизни», чтобы остановить вытягивание жизни из танка."
            }
          }
        ]
      },
      {
        "name": "Bjork",
        "mechanics": [
          {
            "name": "Anti-Magic Shield",
            "icon": "/images/wow/forever/icons/136120.webp",
            "response": {
              "en": "Wait out the shield before spending major spells.",
              "ru": "Переждите щит, прежде чем тратить мощные заклинания."
            }
          }
        ]
      },
      {
        "name": "Rath’mael",
        "mechanics": [
          {
            "name": "Flamestrike",
            "response": {
              "en": "Leave the impact area.",
              "ru": "Выходите из области удара."
            }
          }
        ]
      }
    ],
    "sources": [
      [
        "Wowhead — Leech Poison",
        "https://www.wowhead.com/forever/spell=3358/leech-poison"
      ],
      [
        "Method — Ruins of Lordaeron",
        "https://www.method.gg/wow-forever/dungeons/ruins-of-lordaeron"
      ],
      [
        "ForeverDB — map",
        "https://foreverdb.net/dungeon/2999-ruins-of-lordaeron"
      ],
      [
        "Phylactery — encounter names",
        "https://phylactery.io/instance/2999"
      ]
    ],
    "trash": [
      {
        "name": "Living Monstrosity",
        "ability": "Mighty Blow",
        "response": {
          "en": "Pull it alone. Tank with your back to a wall so the knockback cannot send you into another pack.",
          "ru": "Вытяните отдельно. Танку стоит встать спиной к стене, чтобы отбрасывание не закинуло его в соседнюю группу."
        }
      },
      {
        "name": "Ragged Ghoul · Ghoul",
        "ability": "Melee",
        "response": {
          "en": "Kill Ragged Ghoul first. Pull one group back at a time to avoid the nearby packs.",
          "ru": "Первым убивайте оборванного вурдалака. Отводите по одной группе, чтобы не привлечь соседние."
        }
      },
      {
        "name": "Broodwidow · Venom Lurker",
        "ability": "Web Spin · Poison",
        "response": {
          "en": "Wait for the patrol to pass and pull back. Focus the widow to prevent repeated stuns. Assign poison removal for the tank.",
          "ru": "Пропустите патруль и отведите пауков назад. Сначала убейте вдову, чтобы избежать повторных оглушений. Назначьте игрока для снятия яда с танка."
        }
      },
      {
        "name": "Flesh Golem",
        "ability": "Knockback",
        "response": {
          "en": "Fight away from uncleared packs.",
          "ru": "Держитесь подальше от незачищенных групп."
        }
      },
      {
        "name": "Skeletal Soldiers · Skeletal Mages",
        "ability": "Curse of Agony · Frost Armor",
        "response": {
          "en": "Pull the soldiers back from the Baron. If a mage joins, break line of sight to draw it in. Focus the mage and remove Curse of Agony if possible. Frost Armor slows melee attackers, so let the tank group the enemies before chasing a caster.",
          "ru": "Отведите солдат от Барона. Если в бой вступил маг, зайдите за угол, чтобы он подошёл. Сначала убейте мага и по возможности снимите «Проклятие агонии». «Морозный доспех» замедляет бойцов ближнего боя, поэтому дайте танку собрать врагов."
        }
      }
    ],
    "viewBox": "670 940 760 820"
  },
  "excavation-site": {
    "entrance": {
      "en": "In Wetlands, head west after leaving Dun Algaz; follow the uphill path by the meeting stone.",
      "ru": "В Болотине после выхода из Дун Альгаза идите на запад, затем вверх по тропе у камня встреч."
    },
    "map": "/images/wow/forever/excavation-site/1.webp",
    "bosses": [
      {
        "name": "Saltspine",
        "mechanics": [
          {
            "name": "Dust Storm · Tendon Rip",
            "response": {
              "en": "Keep ranged players outside the dust cloud. The tank is slowed by Tendon Rip.",
              "ru": "Дальним бойцам держаться вне пыльного облака. «Разрыв сухожилия» замедляет танка."
            }
          }
        ]
      },
      {
        "name": "Shadetooth",
        "mechanics": [
          {
            "name": "Terrifying Roar · Enrage",
            "icon": "/images/wow/forever/icons/132111.webp",
            "response": {
              "en": "Clear the nearby bushes first. Control the two Thicket Hunters; save defensive cooldowns for the final enrage.",
              "ru": "Сначала зачистите кусты рядом. Контролируйте двух охотников из чащи; оставьте защитные способности на финальное исступление."
            }
          }
        ]
      },
      {
        "name": "Highland Horror",
        "mechanics": [
          {
            "name": "Entangling Roots · Wild Regeneration",
            "icon": "/images/wow/forever/icons/136100.webp",
            "response": {
              "en": "Interrupt regeneration; fight apart from nearby slimes.",
              "ru": "Прерывайте регенерацию; отделите бой от соседних слизней."
            }
          }
        ]
      },
      {
        "name": "Relic Guardian",
        "mechanics": [
          {
            "name": "Thunderclap · Knockback",
            "response": {
              "en": "Use the Archival Panel to activate the guardian. Keep the tank clear of additional enemies.",
              "ru": "Активируйте стража через архивную панель. Выберите для танка место, где отбрасывание не привлечёт новых врагов."
            }
          }
        ]
      }
    ],
    "sources": [
      [
        "Icy Veins — Excavation Site",
        "https://www.icy-veins.com/wow-forever/excavation-site-wetlands-guide/"
      ],
      [
        "ForeverDB — map and bosses",
        "https://foreverdb.net/dungeon/2998-excavation-site-wetlands"
      ],
      [
        "Method — Excavation Site",
        "https://www.method.gg/wow-forever/dungeons/excavation-site-wetlands"
      ]
    ],
    "trash": [
      {
        "name": "Thicket Hunter",
        "ability": "Infected Wound",
        "response": {
          "en": "Remove the healing reduction; control or kill the escorts before Shadetooth.",
          "ru": "Снимайте эффект снижения лечения; контролируйте или убейте свиту перед Тенезубом."
        }
      }
    ]
  },
  "city-of-dalaran": {
    "preparation": [
      {
        "en": "Complete the attunement before entering. Alliance: An Alarming Request from Emissary Jacques in Southshore. Horde: Key to the City and Prison Break-In from Magus Wordeen Voidglare in Tarren Mill.",
        "ru": "Перед входом выполните цепочку допуска. Альянс: «Тревожная просьба» у эмиссара Жака в Южнобережье. Орда: «Ключ от города» и «Проникновение в тюрьму» у мага Вордина Пустовзора в Мельнице Таррен."
      },
      {
        "en": "To summon Lyn, take the Black Tome upstairs in Arugal’s room in Shadowfang Keep. Use Ambermill’s Leyline Focus in the town hall to make the Tome of Dalaran. In Dalaran, pass Atrexis and enter the side chamber before the ramp to the streets; use the tome at its summoning circle.",
        "ru": "Для призыва Лин возьмите чёрный фолиант наверху комнаты Аругала в Крепости Темного Клыка. Превратите его в фолиант Даларана у средоточия силовых линий в ратуше Янтарной Мельницы. В Даларане после Атрексиса зайдите в боковую комнату перед подъёмом на улицы и используйте том у круга призыва."
      }
    ],
    "entrance": {
      "en": "The sewer approach is outside the northwestern gate. Bring the Tome of Dalaran for Lyn the Ignored.",
      "ru": "Вход в канализацию находится с внешней стороны северо-западных ворот. Для призыва Лин возьмите «Том Даларана»."
    },
    "map": "/images/wow/forever/city-of-dalaran/2.webp",
    "bosses": [
      {
        "name": "Atrexis the Grave Knight",
        "mechanics": [
          {
            "name": "Raise Dead",
            "response": {
              "en": "Clear the patrolling necromancers first.",
              "ru": "Сначала зачистите патруль некромантов."
            }
          },
          {
            "name": "Unholy Frenzy",
            "response": {
              "en": "Purge the frenzy; collect summoned skeletons.",
              "ru": "Рассеивайте бешенство; собирайте призванных скелетов."
            },
            "audience": {
              "en": "Tank and dispels",
              "ru": "Танк и рассеивание"
            }
          }
        ]
      },
      {
        "name": "Lyn the Ignored",
        "mechanics": [
          {
            "name": "Curse of Thorns",
            "icon": "/images/wow/forever/icons/136121.webp",
            "response": {
              "en": "Remove the curse from the tank.",
              "ru": "Снимайте проклятие с танка."
            }
          }
        ]
      },
      {
        "name": "Arcane Anomaly",
        "mechanics": [
          {
            "name": "Focal Blast",
            "icon": "/images/wow/forever/icons/4667417.webp",
            "response": {
              "en": "Move away from the rotating beam.",
              "ru": "Уходите от вращающегося луча."
            }
          }
        ]
      },
      {
        "name": "Arcanic Enigma",
        "mechanics": [
          {
            "name": "Manamorph",
            "icon": "/images/wow/forever/icons/136116.webp",
            "response": {
              "en": "Dispel the transformation; kill the two Mana Phantoms first.",
              "ru": "Рассеивайте превращение; сначала убейте двух фантомов маны."
            }
          },
          {
            "name": "Silence · Summon Manaling",
            "response": {
              "en": "Casters stay back; tank the summoned manalings.",
              "ru": "Заклинатели держатся вдали; танк подбирает призванных элементалей."
            },
            "audience": {
              "en": "Party",
              "ru": "Группа"
            }
          }
        ]
      },
      {
        "name": "Unstable Sentinel",
        "mechanics": [
          {
            "name": "Arcing Smash · Malfunction",
            "icon": "/images/wow/forever/icons/132338.webp",
            "response": {
              "en": "Face away from the party; ranged players stay beyond 25 yards.",
              "ru": "Отверните от группы; дальним бойцам держаться дальше 25 метров."
            }
          }
        ]
      },
      {
        "name": "Fel Ancient",
        "mechanics": [
          {
            "name": "Entangle · Fel Timbers",
            "response": {
              "en": "Break roots and leave the green pools.",
              "ru": "Снимайте корни и выходите из зелёных луж."
            }
          }
        ]
      },
      {
        "name": "Mana Devourer",
        "mechanics": [
          {
            "name": "Debilitate",
            "response": {
              "en": "Clear the whole room before engaging.",
              "ru": "Зачистите всю комнату перед пулом."
            }
          },
          {
            "name": "Drain Vitality",
            "response": {
              "en": "Heal the tank’s persistent damage alongside Debilitate’s group damage.",
              "ru": "Лечите периодический урон танку и групповой урон «Изнурения»."
            },
            "audience": {
              "en": "Healer",
              "ru": "Лекарь"
            }
          }
        ]
      },
      {
        "name": "Shade of the Archmage",
        "mechanics": [
          {
            "name": "Bounding Mana · Arcane Explosion",
            "icon": "/images/wow/forever/icons/236222.webp",
            "response": {
              "en": "Reposition for the returning sphere; leave the explosion radius.",
              "ru": "Смещайтесь от возвращающейся сферы; выходите из радиуса взрыва."
            }
          },
          {
            "name": "Mass Polymorph · Evocation",
            "response": {
              "en": "At empty mana, the boss polymorphs the party and regenerates. Break control if possible.",
              "ru": "Исчерпав ману, босс превращает группу и восстанавливается. По возможности снимайте контроль."
            },
            "audience": {
              "en": "Party",
              "ru": "Группа"
            }
          }
        ]
      }
    ],
    "sources": [
      [
        "Blizzard — dungeon overview",
        "https://news.blizzard.com/en-us/article/24301455/explore-the-new-dungeons-of-world-of-warcraft-forever"
      ],
      [
        "Method — City of Dalaran",
        "https://www.method.gg/wow-forever/dungeons/city-of-dalaran"
      ],
      [
        "ForeverDB — map",
        "https://foreverdb.net/dungeon/2959-city-of-dalaran"
      ],
      [
        "Warcraft Tavern — City of Dalaran",
        "https://www.warcrafttavern.com/forever/guides/city-of-dalaran/"
      ],
      [
        "Warcraft Tavern — Tome of Dalaran",
        "https://www.warcrafttavern.com/forever/news/tome-of-dalaran-mystery-solved-in-wow-forever/"
      ],
      [
        "Wowhead — Drape of Shifting Energy",
        "https://www.wowhead.com/forever/item=273045/drape-of-shifting-energy"
      ]
    ],
    "trash": [
      {
        "name": "Mana Phantom",
        "ability": "Mana Burn",
        "response": {
          "en": "Interrupt.",
          "ru": "Прерывайте."
        }
      },
      {
        "name": "Phantasm",
        "ability": "Reflection Field",
        "response": {
          "en": "Stop magic damage during reflection.",
          "ru": "Остановите магический урон на время отражения."
        }
      },
      {
        "name": "Mindless Horror",
        "ability": "Fear",
        "response": {
          "en": "Stop fear; fight clear of nearby packs.",
          "ru": "Останавливайте страх; деритесь вдали от соседних паков."
        }
      },
      {
        "name": "Kirin Tor Necromancer",
        "ability": "Unholy Frenzy · Skeletons",
        "response": {
          "en": "Purge frenzy; pick up skeleton pairs.",
          "ru": "Рассеивайте бешенство; подбирайте пары скелетов."
        }
      },
      {
        "name": "Saturated Remnant",
        "ability": "Mana Leak",
        "response": {
          "en": "Mana users regroup in its field after death.",
          "ru": "После смерти врага восстановите ману в оставшемся поле."
        }
      },
      {
        "name": "Mana Fiend",
        "ability": "Explosion",
        "response": {
          "en": "Spread out before it dies.",
          "ru": "Разойдитесь перед его смертью."
        }
      }
    ],
    "viewBox": "740 760 560 620"
  },
  "the-drowned-city": {
    "entrance": {
      "en": "Dive into the Sunken Hollow beneath the Vile Reef in Stranglethorn Vale.",
      "ru": "В Тернистой долине нырните под Коварный риф и плывите в затопленную впадину."
    },
    "map": "/images/wow/forever/the-drowned-city/1.jpg",
    "bosses": [
      {
        "name": "Zul’Alai",
        "mechanics": [
          {
            "name": "Monstrous Slam",
            "response": {
              "en": "Step away during the cast to avoid the stun.",
              "ru": "Отойдите во время заклинания, чтобы избежать оглушения."
            }
          },
          {
            "name": "Rotted Strike",
            "response": {
              "en": "Remove the slowing effect from the tank first.",
              "ru": "Сначала снимайте замедляющий эффект с танка."
            }
          },
          {
            "name": "Undying Oath",
            "response": {
              "en": "Save tank defensives for the final enrage.",
              "ru": "Сохраните защиту танка на финальное исступление."
            },
            "roles": [
              "tank"
            ],
            "audience": { "en": "Tank", "ru": "Танк" }
          }
        ]
      },
      {
        "name": "Var’Taka",
        "mechanics": [
          {
            "name": "Harpoon · Cleave",
            "response": {
              "en": "Control the two Brinescale Priestesses. Face the boss away from the party after a pull.",
              "ru": "Контролируйте двух жриц Соленой Чешуи. После притягивания отворачивайте босса от группы."
            }
          }
        ]
      },
      {
        "name": "Captain Dreadrise",
        "mechanics": [
          {
            "name": "Embrine · Waterbolt Volley",
            "response": {
              "en": "Destroy the bubble trapping a player; interrupt the volley.",
              "ru": "Разбейте пузырь с пленённым игроком; прерывайте залп."
            }
          }
        ]
      },
      {
        "name": "Deathless Guardians",
        "mechanics": [
          {
            "name": "Shield Slam",
            "icon": "/images/wow/forever/abilities/ability_warrior_shieldbash.jpg",
            "response": {
              "en": "Control or kill the stunning Guardians while continuing damage on Deathless Marrow, who summons them.",
              "ru": "Контролируйте или убивайте оглушающих стражей, продолжая наносить урон призывающему их Бессмертному Костяку."
            }
          }
        ]
      },
      {
        "name": "Primeval Elemental",
        "preparation": [
          {
            "en": "The optional underwater encounter starts after all Undying Offerings die. Restore resources and refresh underwater breathing before the last one.",
            "ru": "Необязательный подводный бой начинается после гибели всех неумирающих жертв. Перед последним восстановите ресурсы и обновите подводное дыхание."
          }
        ],
        "mechanics": [
          {
            "name": "Waterbolt",
            "response": {
              "en": "Heal the tank through Waterbolt.",
              "ru": "Поддерживайте здоровье танка под «Водяной стрелой»."
            },
            "roles": [
              "healer"
            ],
            "audience": { "en": "Healer", "ru": "Лекарь" }
          },
          {
            "name": "Freeze Water",
            "response": {
              "en": "Prepare for party damage; surface before your breath runs out.",
              "ru": "Готовьтесь к урону по группе; всплывайте до окончания запаса воздуха."
            }
          }
        ]
      },
      {
        "name": "Min’loth the Serpent",
        "mechanics": [
          {
            "name": "Drench · Deluge",
            "response": {
              "en": "Heal the tank through Drench and the party during Deluge.",
              "ru": "Восполняйте урон «Промокания» танку, а во время «Потопа» — всей группе."
            },
            "roles": [
              "healer"
            ],
            "audience": { "en": "Healer", "ru": "Лекарь" }
          },
          {
            "name": "Transform",
            "response": {
              "en": "The serpent phase restores the boss to full health. Keep resources for it.",
              "ru": "В фазе змея босс полностью восстанавливает здоровье. Оставьте на неё ресурсы."
            }
          },
          {
            "name": "Fear · Poison",
            "icon": "/images/wow/forever/icons/136183.webp",
            "response": {
              "en": "In serpent form, remove poison promptly and leave room for feared players.",
              "ru": "В облике змея сразу снимайте яд; оставьте место для игроков под страхом."
            }
          }
        ]
      }
    ],
    "sources": [
      [
        "Wowhead — The Drowned City",
        "https://www.wowhead.com/forever/guide/the-drowned-city-dungeon-overview-location-rewards"
      ],
      [
        "Raiddex — bosses",
        "https://raiddex.com/en/wow-forever/dungeons-and-raids/the-drowned-city"
      ],
      [
        "Rexas — client maps and spells",
        "https://forever.rexas.tools/news/five-new-dungeons-wow-forever"
      ],
      [
        "Warcraft Tavern — Drowned City hands-on",
        "https://www.warcrafttavern.com/forever/news/the-drowned-city-dungeon-preview-in-wow-forever"
      ]
    ],
    "trash": [
      {
        "name": "Brinescale Sorceror",
        "ability": "Fear",
        "response": {
          "en": "Prioritize fear interrupts; pull around corners.",
          "ru": "Приоритет — прерывание страха; вытягивайте за угол."
        }
      },
      {
        "name": "Profane Necro",
        "ability": "Conjure Spirit",
        "response": {
          "en": "Focus before more spirits appear.",
          "ru": "Убейте до появления новых духов."
        }
      },
      {
        "name": "Makrura Snapper · Chasm Crawler",
        "ability": "Sunder Armor · Muscle Tear",
        "response": {
          "en": "Pull conservatively: reduced armor and strength leave the tank vulnerable to heavy melee hits.",
          "ru": "Не объединяйте группы: снижение брони и силы делает танка уязвимым к сильным ударам."
        }
      },
      {
        "name": "Risen Sentry",
        "ability": "Charge · Knockback",
        "response": {
          "en": "Stay close and avoid positions where knockback would pull another pack.",
          "ru": "Держитесь рядом и выбирайте место, где отбрасывание не привлечёт другую группу."
        }
      }
    ],
    "preparation": [
      {
        "en": "Bring underwater breathing for the submerged chamber.",
        "ru": "Подготовьте подводное дыхание для затопленной камеры."
      }
    ]
  },
  "kroldok-stronghold": {
    "trash": [
      {
        "name": "Twilight Outrider",
        "ability": "Hooked Net · Multi-Shot · Shoot",
        "response": {
          "ru": "Отведите всадников за уже зачищенный угол. Дождитесь, пока стрелки подойдут к танку. Разойдитесь до залпа, чтобы он не задел троих. Сеть удерживает цель 10 секунд, поэтому не начинайте следующий бой, пока игрок обездвижен.",
          "en": "Pull the riders around a cleared corner. Let the shooters come to the tank and spread before Multi-Shot can hit three players. The net roots for 10 seconds. Wait for the trapped player before moving on."
        }
      }
    ],
    "entrance": {
      "en": "An ogre stronghold in Riverglades.",
      "ru": "Крепость огров в Ривергледсе."
    },
    "map": "/images/wow/forever/kroldok-stronghold/1.jpg",
    "bosses": [
      {
        "name": "Slavecrusher Grox",
        "preparation": [{"en": "Clear the gnolls in a pocket off the mine path. Wait for the mounted patrol to pass and pull Grox back into that pocket.", "ru": "Уберите гноллов в нише у дороги в шахте. Дождитесь, пока пройдёт конный патруль, и отведите Грокса в зачищенную нишу."}],
        "mechanics": [
          {"name": "Bloodlust", "nameRu": "Кровожадность", "icon": "/images/wow/forever/abilities/spell_nature_bloodlust.jpg", "response": {"en": "When attack speed rises, use a defensive and keep the tank topped up for the stun.", "ru": "При ускорении атак включите защиту и подлечите танка до оглушения."}, "roles": ["tank", "healer"]},
          {"name": "Knockdown", "nameRu": "Нокдаун", "icon": "/images/wow/forever/abilities/ability_golemthunderclap.jpg", "response": {"en": "Shield the tank before the knockdown. Keep healing through the two-second stun.", "ru": "До сбивания с ног дайте танку щит. Продолжайте лечить его во время двухсекундного оглушения."}, "roles": ["healer"]},
          {"name": "Force Compliance", "nameRu": "Вынужденное подчинение", "icon": "/images/wow/forever/abilities/ability_hunter_killcommand.jpg", "response": {"en": "Collect the prisoners on the tank. Kill them together before switching back to Grox.", "ru": "Соберите пленников на танке. Быстро убейте их всей группой и вернитесь к Гроксу."}, "roles": ["tank", "dps"]}
        ]
      },
      {
        "name": "Twilight Commander Zarmok",
        "mechanics": [
          {
            "name": "Bleed",
            "response": {
              "en": "Keep the tank healthy through the bleed; his death opens the gate.",
              "ru": "Поддерживайте здоровье танка при кровотечении; смерть босса открывает ворота."
            }
          }
        ]
      },
      {
        "name": "Handler Ashka",
        "mechanics": [
          {
            "name": "Command: Kill",
            "response": {
              "en": "Snarlfang and Terrorhowl accompany Ashka. Watch for the command targeting a party member.",
              "ru": "Ашку сопровождают Рыкоклык и Жуткий Вой. Следите за командой атаковать участника группы."
            }
          }
        ]
      },
      {
        "name": "Nar’gurk",
        "mechanics": [
          {
            "name": "Convert",
            "response": {
              "en": "Control lasts up to 20 seconds, or until the victim falls below half health.",
              "ru": "Контроль длится до 20 секунд или пока здоровье жертвы не упадёт ниже половины."
            }
          }
        ]
      },
      {
        "name": "Overseer Mugg",
        "mechanics": [
          {
            "name": "Mugg’s Fury",
            "response": {
              "en": "Attack speed rises until Mugg changes weapons. Watch the tank during long weapon phases.",
              "ru": "Скорость атак растёт до смены оружия. Следите за танком, если фаза оружия затягивается."
            }
          }
        ]
      }
    ],
    "sources": [
      [
        "Raiddex — bosses",
        "https://raiddex.com/en/wow-forever/dungeons-and-raids/kroldok-stronghold"
      ],
      [
        "Rexas — client maps and spells",
        "https://forever.rexas.tools/news/five-new-dungeons-wow-forever"
      ],
      [
        "ConquestCapped — Krol’dok Stronghold",
        "https://conquestcapped.com/guides/wow-forever/wow-forever-kroldok-stronghold-guide/"
      ]
    ]
  },
  "alcaz-prison": {
    "preparation": [
      {
        "en": "Defeat Overseer Wrex and loot his keyring before descending: it opens the lower floor.",
        "ru": "Перед спуском победите надзирателя Рекса и заберите связку ключей: она открывает нижний этаж."
      }
    ],
    "entrance": {
      "en": "Explore the prison on Alcaz Island, off the coast of Dustwallow Marsh.",
      "ru": "Тюрьма на острове Алькац у побережья Пылевых топей."
    },
    "map": "/images/wow/forever/alcaz-prison/1.jpg",
    "bosses": [
      {
        "name": "Overseer Wrex",
        "preparation": [
          {
            "en": "Wait for Wrex to enter a side room. Pull enemies from a different room back down the entrance corridor. Stop runners before they reach the doorway. Clear all three side rooms and the round hall before engaging Wrex.",
            "ru": "Дождитесь, пока Рекс войдёт в боковую комнату. Вытяните врагов из другой комнаты в коридор у входа. Останавливайте бегущих до двери. До пула Рекса зачистите все три комнаты и круглый зал."
          }
        ],
        "mechanics": [
          {
            "name": "Reinforcements",
            "response": {
              "en": "Check every room before pulling. Any survivors join Wrex, even from a room behind you. Loot his keyring before descending.",
              "ru": "Проверьте каждую комнату. Все оставшиеся в живых враги придут на помощь Рексу, даже из комнаты за спиной. Перед спуском заберите связку ключей."
            }
          },
          {
            "name": "Mortal Strike",
            "nameRu": "Смертельный удар",
            "icon": "/images/wow/forever/icons/132355.webp",
            "response": {
              "en": "Keep the tank healthy before the strike. Use a defensive while healing is reduced and save a large heal for when the effect ends.",
              "ru": "Держите здоровье танка высоким до удара. Пока лечение ослаблено, используйте защитную способность. Оставьте сильное исцеление на конец эффекта."
            },
            "roles": [
              "tank",
              "healer"
            ]
          }
        ]
      },
      {
        "name": "Tidemistress Ca’zass",
        "preparation": [{
          "en": "The two enchantresses join Ca’zass. Hold the boss away from the controlled add. Once both adds are down, switch to Ca’zass and keep an interrupt for Frostbolt Volley.",
          "ru": "Две чародейки вступают в бой вместе с Ка’засс. Держите босса в стороне от цели под контролем. После гибели обеих чародеек переключитесь на Ка’засс и оставьте прерывание на «Залп ледяных стрел»."
        }],
        "mechanics": [
          {"name": "Frost Nova", "nameRu": "Кольцо льда", "icon": "/images/wow/forever/abilities/spell_frost_frostnova.jpg", "response": {"en": "Remove the root first from anyone trapped in the blizzard.", "ru": "В первую очередь освободите тех, кто примёрз в зоне метели."}, "roles": ["healer"]},
          {"name": "Frostbolt Volley", "nameRu": "Залп ледяных стрел", "icon": "/images/wow/forever/abilities/spell_frost_frostbolt02.jpg", "response": {"en": "Interrupt the volley to keep the party mobile. Dispel the slow on players still in the storm.", "ru": "Прервите залп, чтобы группа могла двигаться. Снимите замедление с тех, кто остался в метели."}, "roles": ["healer", "dps"]},
          {"name": "Blizzard", "nameRu": "Снежная буря", "icon": "/images/wow/forever/abilities/spell_frost_icestorm.jpg", "response": {"en": "Move sideways out of the ice. Assign a second interrupt for the enchantresses’ Polymorph.", "ru": "Выйдите из метели вбок. Назначьте отдельное прерывание на превращение от чаровниц."}, "roles": ["tank", "healer", "dps"]}
        ]
      },
      {
        "name": "Katerina the Cleaner",
        "mechanics": [
          {
            "name": "Alcaz Chaplains",
            "response": {
              "en": "Mark the two chaplains. Control one outside area damage and interrupt the other’s heals. Kill both before focusing Katerina.",
              "ru": "Отметьте обоих капелланов. Одного держите в контроле вне зоны массовых атак, второму прерывайте лечение. Убейте обоих до переключения на Катерину."
            },
            "roles": [
              "tank",
              "dps"
            ]
          },
          {
            "name": "Grievous Garrote",
            "nameRu": "Жестокая гаррота",
            "icon": "/images/wow/forever/abilities/ability_rogue_bloodsplatter.jpg",
            "response": {
              "en": "Heal the bleeding player above 90% immediately. A small heal that leaves them below the threshold will not stop the next tick. Use a potion if the healer is busy.",
              "ru": "Сразу поднимите здоровье цели выше 90%. Пока здоровье ниже порога, кровотечение продолжится. Если лекарь занят, выпейте зелье здоровья."
            },
            "roles": [
              "healer",
              "dps",
              "tank"
            ]
          },
          {
            "name": "Deadly Poison",
            "nameRu": "Смертельный яд",
            "icon": "/images/wow/forever/icons/136067.webp",
            "response": {
              "en": "Cure the poison on the tank. If the healer is treating a bleed, have another player remove it or use a defensive.",
              "ru": "Снимите яд с танка. Пока лекарь останавливает кровотечение, поручите снятие яда другому игроку или используйте защитную способность."
            },
            "roles": [
              "tank",
              "healer"
            ]
          }
        ]
      },
      {
        "name": "The Questioner",
        "preparation": [{
          "en": "For The Man in the Iron Chains, leave the Questioner alive until you defeat Blazeroar and accept the quest. Return for the key. Clear the side groups separately before pulling the boss.",
          "ru": "Для задания «Человек в железных цепях» оставьте Дознавателя в живых. Победите Огнерыка, возьмите задание и вернитесь за ключом. До боя с Дознавателем выведите боковые группы по одной."
        }],
        "mechanics": [
          {"name": "Rend", "icon": "/images/wow/forever/abilities/ability_gouge.jpg", "response": {"en": "Keep the tank healed through the bleed.", "ru": "Лечите танка, пока действует кровотечение."}},
          {"name": "Drain Life", "icon": "/images/wow/forever/abilities/spell_shadow_lifedrain02.jpg", "response": {"en": "Interrupt the channel or dispel it.", "ru": "Прервите вытягивание жизни или снимите эффект."}}
        ]
      },
      {
        "name": "Blazeroar",
        "preparation": [
          {
            "en": "Fight Zarla near a stone pillar. Save burst damage for the transformation at 30% health. Once the dragon falls, visit the cell beyond the room before returning to the Questioner.",
            "ru": "Сражайтесь с Зарлой у каменной колонны. Сохраните усиления урона до превращения на 30% здоровья. После победы над драконом загляните в камеру за залом и только потом возвращайтесь к Дознавателю."
          }
        ],
        "mechanics": [
          {
            "name": "Fireball",
            "nameRu": "Огненный шар",
            "icon": "/images/wow/forever/icons/135812.webp",
            "response": {
              "en": "Phase 1. Fireball cannot be interrupted. Keep the tank in sight when moving between pillars.",
              "ru": "Фаза 1. Огненный шар нельзя прервать. При смене позиции у колонн держите танка в поле зрения."
            },
            "roles": [
              "tank",
              "healer"
            ]
          },
          {
            "name": "Flamestrike",
            "nameRu": "Огненный столб",
            "icon": "/images/wow/forever/icons/135826.webp",
            "response": {
              "en": "Step out of the flames. If Zarla stays inside, the tank can step behind a pillar to bring her out. Keep the healer in sight.",
              "ru": "Выйдите из огня. Если Зарла осталась в нём, танку стоит зайти за колонну, чтобы она подошла. Сохраняйте прямую видимость с лекарем."
            },
            "roles": [
              "tank",
              "healer",
              "dps"
            ]
          },
          {
            "name": "Flame Breath",
            "nameRu": "Пламенное дыхание",
            "icon": "/images/wow/forever/icons/135805.webp",
            "response": {
              "en": "Phase 2. Face the dragon away from the party. Only the tank should be in front. Fight from a flank.",
              "ru": "Фаза 2. Разверните дракона от группы. Перед ним остаётся только танк. Атакуйте сбоку."
            },
            "roles": [
              "tank",
              "dps"
            ]
          },
          {
            "name": "Thrash",
            "nameRu": "Взбучка",
            "icon": "/images/wow/forever/icons/132152.webp",
            "response": {
              "en": "Watch for a burst of extra swings. Guard the tank even while healing the party.",
              "ru": "Будьте готовы к серии дополнительных ударов. Следите за здоровьем танка и во время лечения группы."
            },
            "roles": [
              "tank",
              "healer"
            ]
          },
          {
            "name": "Fear",
            "nameRu": "Страх",
            "icon": "/images/wow/forever/icons/136183.webp",
            "response": {
              "en": "Top up the tank before the party loses control for four seconds. Use fear protection if available.",
              "ru": "Подлечите танка до того, как группа потеряет контроль на четыре секунды. По возможности используйте защиту от страха."
            },
            "roles": [
              "healer",
              "dps"
            ]
          },
          {
            "name": "Searing Scales",
            "nameRu": "Обжигающая чешуя",
            "icon": "/images/wow/forever/abilities/inv_misc_monsterscales_08.jpg",
            "response": {
              "en": "Prepare party healing for repeated fire damage. Use offensive cooldowns and switch away from fire spells in dragon form.",
              "ru": "Подготовьте групповое лечение к периодическому урону огнём. Используйте усиления урона и смените огненные заклинания на другую школу."
            },
            "roles": [
              "healer",
              "dps"
            ]
          }
        ]
      }
    ],
    "sources": [
      [
        "Method — Alcaz Prison",
        "https://www.method.gg/wow-forever/dungeons/alcaz-prison"
      ],
      [
        "ConquestCapped — Alcaz Prison",
        "https://conquestcapped.com/guides/wow-forever/wow-forever-alcaz-prison-guide/"
      ],
      [
        "Raiddex — bosses",
        "https://raiddex.com/en/wow-forever/dungeons-and-raids/alcaz-prison"
      ],
      [
        "Rexas — client maps",
        "https://forever.rexas.tools/news/five-new-dungeons-wow-forever"
      ]
    ],
    "trash": [
      {
        "name": "Strashaz Enchantress",
        "ability": "Polymorph",
        "response": {
          "en": "Assign a player to interrupt Polymorph on the active enchantress. Keep a second interrupt for the boss so the healer can keep casting.",
          "ru": "Назначьте игрока, который будет сбивать «Превращение» активной чародейке. Оставьте второе прерывание на босса, чтобы лекарь мог продолжать лечение."
        }
      }
    ]
  },
  "blackmaw-hold": {
    "trash": [
      {
        "name": "Swarming Imp",
        "ability": "Soulburst",
        "response": {
          "ru": "Сразу переключитесь на бесов Импаана. Добивайте по одному, после каждого взрыва дайте лекарю поднять группу. В радиусе 30 м три взрыва подряд могут накрыть всех.",
          "en": "Switch to the imps as soon as Impaan summons them. Focus one at a time and let the healer recover between deaths. Each explosion hits within 30 yards."
        }
      }
    ],
    "entrance": {
      "en": "Enter the furbolg tunnel in northern Azshara near 38.4, 32.6; follow it to the instance portal.",
      "ru": "Войдите в туннель фурболгов на севере Азшары, примерно в точке 38.4, 32.6, и следуйте до портала."
    },
    "preparation": [
      {
        "en": "For Claws That Rend, Tusks that Gore, visit both Withermaw and Bonesnout the Unbroken: the quest needs drops from two separate branches.",
        "ru": "Для задания «Рвущие когти, пронзающие клыки» нужны предметы с Гнилопасти и Костерыла Несломленного. Пройдите обе ветки подземелья."
      },
      {
        "en": "Moontouched Wanderer is a rare encounter; it does not appear in every run.",
        "ru": "Лунный скиталец — редкий противник, который появляется не в каждом прохождении."
      }
    ],
    "map": "/images/wow/forever/blackmaw-hold/1.jpg",
    "bosses": [
      {
        "name": "Withermaw",
        "mechanics": [
          {"name": "Maul", "nameRu": "Трепка", "icon": "/images/wow/forever/abilities/trade_engineering.jpg", "response": {"en": "Watch the upper right of the grotto map for the bear. Clear a retreat lane, wait for the patrol to separate, then pull back and face it away from the party.", "ru": "Проверьте верхнюю правую часть карты грота. Зачистите путь отхода, дождитесь, пока медведь отойдёт от других врагов, отведите его назад и разверните спиной к группе."}, "roles": ["tank"]},
          {"name": "Writhing Mass", "nameRu": "Корчащаяся масса", "icon": "/images/wow/forever/abilities/achievement_halloween_worms_01.jpg", "response": {"en": "Pick up the maggots next to the boss and cleave them down as they emerge.", "ru": "Собирайте личинок под боссом и убивайте их уроном по площади сразу после появления."}, "roles": ["tank", "dps"]},
          {"name": "Intimidating Roar", "nameRu": "Устрашающий рев", "icon": "/images/wow/forever/abilities/ability_golemthunderclap.jpg", "response": {"en": "Clear patrols first. Use fear prevention before the roar so nobody runs into the next pack.", "ru": "Сначала уберите патрули. Перед рёвом защитите группу от страха, чтобы никто не вбежал в соседний пак."}, "roles": ["tank", "healer"]}
        ]
      },
      {
        "name": "Impaan the Imprisoner",
        "mechanics": [
          {"name": "Imps!!", "nameRu": "Бесы!", "icon": "/images/wow/forever/abilities/inv_imp3_purple.jpg", "response": {"en": "Scout west of the route marker if the patrol is out of sight. Pull back to cleared ground. Use the four-second summon to mark the first imp. Kill all three one at a time to break the shield, healing between explosions.", "ru": "Если патруля не видно, проверьте участок западнее метки. Отведите босса на зачищенную площадку. За четыре секунды призыва отметьте первого беса. Чтобы снять щит, убейте всех трёх по очереди, восстанавливая здоровье между взрывами."}},
          {"name": "Improved Shadowbolt", "nameRu": "Бесящая стрела Тьмы", "icon": "/images/wow/forever/abilities/spell_shadow_shadowbolt.jpg", "response": {"en": "Interrupt the cast to reduce tank damage.", "ru": "Прерывайте каст, чтобы снизить урон по танку."}}
        ]
      },
      {
        "name": "Elder Shaman Bloodmane",
        "mechanics": [
          {"name": "Feral Spirit", "nameRu": "Дух дикого зверя", "icon": "/images/wow/forever/abilities/spell_nature_spiritwolf.jpg", "response": {"en": "Let the tank pick up both wolves before using area attacks.", "ru": "Дайте танку забрать обоих волков до массовых атак."}},
          {"name": "Purge", "nameRu": "Очищение", "icon": "/images/wow/forever/abilities/spell_nature_purge.jpg", "response": {"en": "Heal the stunned player and replace the lost buff.", "ru": "Подлечите оглушённого игрока и верните снятый положительный эффект."}},
          {"name": "Chain Lightning", "nameRu": "Цепная молния", "icon": "/images/wow/forever/abilities/spell_nature_chainlightning.jpg", "response": {"en": "Interrupt and spread out.", "ru": "Прерывайте каст и держите дистанцию друг от друга."}}
        ]
      },
      {
        "name": "Bonesnout the Unbroken",
        "mechanics": [
          {"name": "Profane Bulwark", "nameRu": "Нечестивый оплот", "icon": "/images/wow/forever/abilities/inv_jewelcrafting_crimsonboar.jpg", "response": {"en": "Find the four channeling ritualists around the thicket. Each kill removes 25% protection. Save burst until all four are dead.", "ru": "Убейте четырёх ритуалистов, поддерживающих заклинание в чаще. Каждый снимает 25% защиты. Сильные атаки оставьте до гибели последнего."}, "roles": ["tank", "dps"]},
          {"name": "Trample", "nameRu": "Топот", "icon": "/images/wow/forever/abilities/spell_nature_natureswrath.jpg", "response": {"en": "Top up melee after the hit before the next stomp.", "ru": "После удара подлечите бойцов ближнего боя до следующего топота."}, "roles": ["healer"]},
          {"name": "Stomp", "nameRu": "Топот", "icon": "/images/wow/forever/abilities/ability_warstomp.jpg", "response": {"en": "Shield the tank during the wind-up. The stun stops healing for two seconds.", "ru": "При замахе дайте танку щит. Во время оглушения лекарь две секунды не сможет лечить."}, "roles": ["tank", "healer"]}
        ]
      },
      {
        "name": "Varrox Bleakhoof",
        "mechanics": [
          {"name": "Fear", "nameRu": "Страх", "icon": "/images/wow/forever/abilities/spell_shadow_possession.jpg", "response": {"en": "Clear the retreat path before pulling. Remove fear before the player reaches another pack.", "ru": "Заранее зачистите путь отхода. Снимите страх, пока игрок не добежал до другого пака."}, "roles": ["healer"]},
          {"name": "Shadow Bolt Volley", "nameRu": "Залп стрел Тьмы", "icon": "/images/wow/forever/abilities/spell_shadow_shadowbolt.jpg", "response": {"en": "Interrupt the volley. If it gets through, restore party health before the next mark expires.", "ru": "Прервите залп. Если пропустили его, подлечите группу до взрыва следующей метки."}, "roles": ["healer", "dps"]},
          {"name": "Nightmare Detonation", "nameRu": "Взрыв кошмара", "icon": "/images/wow/forever/abilities/sha_ability_warrior_bloodnova_nightmare.jpg", "response": {"en": "Take the mark to the edge, wait for the explosion and step out of the pool. Leave a path back to the group.", "ru": "Вынесите метку к краю, дождитесь взрыва и выйдите из лужи. Оставьте проход обратно к группе."}, "roles": ["tank", "healer", "dps"]},
          {"name": "Crimson Wrest", "nameRu": "Багровое подчинение", "icon": "/images/wow/forever/abilities/spell_shadow_felmending.jpg", "response": {"en": "Forces players toward Varrox and prevents actions for six seconds. Reposition as soon as control returns.", "ru": "Заставляет игроков идти к Варроксу и лишает возможности действовать на шесть секунд. Восстановите позиции, как только вернётся управление."}}
        ]
      },
      {
        "name": "Blackmaw Behemoth",
        "mechanics": [
          {"name": "Improvised Weapon", "nameRu": "Самодельное оружие", "icon": "/images/wow/forever/abilities/inv_pet_diseasedbearcub.jpg", "response": {"en": "Mark Clawbert and focus him first. Restore brings the behemoth back to full health, so splitting damage wastes time. The tank should use a defensive when the boss picks him up.", "ru": "Отметьте Клоберта и всей группой бейте его первым. «Восстановление» полностью исцеляет босса, поэтому делить урон невыгодно. Когда босс поднимет Клоберта, танку стоит применить защиту."}},
          {"name": "Best Served Cold", "nameRu": "Холодная месть", "icon": "/images/wow/forever/abilities/spell_nature_lightningbolt.jpg", "response": {"en": "When Clawbert reaches 1 health, the boss starts an eight-second cast and heals to full. Use the transition to spread out, heal the group and assign the next interrupt to Thunder Roar.", "ru": "Когда у Клоберта останется 1 ед. здоровья, босс начнёт восьмисекундное заклинание и полностью исцелится. За это время разойдитесь, подлечите группу и назначьте игрока, который прервёт громовой рёв."}, "roles": ["tank", "dps"]},
          {"name": "Lightning Bolt", "nameRu": "Молния", "icon": "/images/wow/forever/abilities/spell_nature_lightning.jpg", "response": {"en": "Interrupt Clawbert’s Lightning Bolt while he is active. Restore cannot be interrupted. Keep attacking Clawbert throughout the heal.", "ru": "Пока Клоберт в бою, прерывайте его «Молнию». «Восстановление» прервать нельзя. Продолжайте бить Клоберта во время лечения."}},
          {"name": "Bestial Roar", "icon": "/images/wow/forever/abilities/ability_druid_demoralizingroar.jpg", "response": {"en": "Interrupt to prevent the damage penalty.", "ru": "Прерывайте рык, чтобы группа не потеряла урон."}},
          {"name": "Thunder Roar", "icon": "/images/wow/forever/abilities/spell_nature_thunderclap.jpg", "response": {"en": "Once Clawbert is gone, interrupt Thunder Roar to prevent the group stun.", "ru": "Когда Клоберт исчезнет, прерывайте громовой рёв, чтобы избежать оглушения всей группы."}},
          {"name": "Whirlwind", "icon": "/images/wow/forever/abilities/ability_whirlwind.jpg", "response": {"en": "Move out of melee range during the spin.", "ru": "Отойдите от босса на время вращения."}}
        ]
      },
      {
        "name": "Unbound Spirit",
        "mechanics": [
          {"name": "Profane Protection", "nameRu": "Нечестивая защита", "icon": "/images/wow/forever/abilities/sha_spell_fire_felfire_nightmare.jpg", "response": {"en": "Speak to Elder Bramblesnap. Focus the totem he channels into while the tank collects beasts. Kill the beasts between totems. Repeat for all three.", "ru": "Поговорите со старейшиной. Бейте тотем, в который он направляет энергию. Танк собирает зверей, группа убивает их между тотемами. Всего тотемов три."}, "roles": ["tank", "dps"]},
          {"name": "Devour", "nameRu": "Пожирание", "icon": "/images/wow/forever/abilities/spell_nature_elementalabsorption.jpg", "response": {"en": "During immunity, finish any surviving beasts instead of spending cooldowns on the spirit.", "ru": "Пока дух неуязвим, добейте оставшихся зверей. Приберегите сильные атаки для духа."}, "roles": ["tank", "dps"]},
          {"name": "Fire Nova", "nameRu": "Кольцо огня", "icon": "/images/wow/forever/abilities/spell_shaman_improvedfirenova.jpg", "response": {"en": "After the third totem, heal the group between fire pulses. Stay within reach of the tank.", "ru": "После третьего тотема восполняйте здоровье группы между волнами огня. Держите танка в радиусе лечения."}, "roles": ["healer"]},
          {"name": "Fireball", "nameRu": "Огненный шар", "icon": "/images/wow/forever/abilities/spell_fire_flamebolt.jpg", "response": {"en": "Rotate interrupts once the spirit is vulnerable so the healer can focus on the fire pulses.", "ru": "Когда дух станет уязвим, прерывайте огненные шары по очереди, чтобы лекарь мог лечить группу после волн огня."}, "roles": ["dps"]}
        ]
      },
      {
        "name": "Moontouched Wanderer",
        "mechanics": [
          {"name": "Moonfire", "nameRu": "Лунный огонь", "icon": "/images/wow/forever/abilities/spell_nature_starfall.jpg", "response": {"en": "Dispel the periodic magic damage.", "ru": "Рассейте магический эффект периодического урона."}},
          {"name": "Enrage", "nameRu": "Исступление", "icon": "/images/wow/forever/abilities/spell_shadow_unholyfrenzy.jpg", "response": {"en": "Use a defensive as the boss starts hitting faster.", "ru": "Используйте защиту, когда босс начнёт бить быстрее."}}
        ]
      }
    ],
    "sources": [
      [
        "ForeverDB — Crimson Wrest",
        "https://foreverdb.net/spell/1246456"
      ],
      [
        "ConquestCapped — Blackmaw Hold",
        "https://conquestcapped.com/guides/wow-forever/wow-forever-blackmaw-hold-guide/"
      ],
      [
        "Raiddex — bosses",
        "https://raiddex.com/en/wow-forever/dungeons-and-raids/blackmaw-hold"
      ],
      [
        "Rexas — client maps",
        "https://forever.rexas.tools/news/five-new-dungeons-wow-forever"
      ],
      [
        "ForeverDB — Writhing Mass",
        "https://foreverdb.net/spell/1302780"
      ],
      [
        "ForeverDB — Profane Bulwark",
        "https://foreverdb.net/spell/1277406"
      ],
      [
        "ForeverDB — Profane Protection",
        "https://foreverdb.net/spell/1247237"
      ]
    ]
  },
  "shapers-terrace": {
    "trash": [
      {
        "name": "Ravasaur Stalker",
        "ability": "Tendon Rip · Rend",
        "response": {
          "ru": "Заведите ящера на свободную площадку до боя с охотниками. Замедление на 25% длится 8 секунд. Стойте рядом с группой, чтобы не пришлось догонять танка через соседнюю стаю.",
          "en": "Bring the stalker onto clear ground before the hunters. Tendon Rip slows by 25% for eight seconds. Stay together so nobody has to chase the tank through another pack."
        }
      },
      {
        "name": "Ravasaur Juvenile",
        "ability": "Rend",
        "response": {
          "ru": "Соберите молодых ящеров у танка. После убийства проверьте кровотечение. Оно наносит урон каждые 3 секунды в течение 15 секунд, даже если цель уже вышла из боя.",
          "en": "Gather juveniles on the tank. Check for Rend after the kill. The bleed ticks every three seconds for 15 seconds, so top up its target before the next pull."
        }
      }
    ],
    "entrance": {
      "en": "Travel to the titan terrace above Un’Goro Crater.",
      "ru": "Терраса титанов над кратером Ун’Горо."
    },
    "preparation": [
      {
        "en": "For Nanaya, bring 60 Un’Goro Power Crystals per party, 15 each of red, blue, green and yellow. Assign each color to one player. Whoever activates a panel needs all 15 of that color in their bags.",
        "ru": "Для призыва Нанаи группе нужно 60 кристаллов силы из Ун’Горо, по 15 красных, синих, зелёных и жёлтых. Заранее распределите цвета. У того, кто нажмёт на панель, должны быть в сумке все 15 кристаллов её цвета."
      }
    ],
    "map": "/images/wow/forever/shapers-terrace/1.jpg",
    "bosses": [
      {
        "name": "Titanosaur",
        "mechanics": [
          {"name": "Terrifying Roar", "nameRu": "Ужасающий рев", "icon": "/images/wow/forever/abilities/ability_devour.jpg", "response": {"en": "Clear nearby patrols before the fear.", "ru": "До страха уберите соседние патрули."}},
          {"name": "Mighty Blow", "nameRu": "Могучий удар", "icon": "/images/wow/forever/abilities/inv_gauntlets_05.jpg", "response": {"en": "Keep cleared space behind you for the knockback.", "ru": "Встаньте спиной к зачищенной части зала."}}
        ]
      },
      {
        "name": "Ravasaur Hunters",
        "preparation": [{"en": "Check the north side of the tar pits for stealthed stalkers. Clear them away from the patrol. Pulling either hunter brings both. Let the tank pick up Izha'Rel and Tor'Rel together, then focus Tor'Rel before he enrages.", "ru": "На северной стороне смоляных ям проверьте траву на скрытых ящеров. Отведите их от патруля и убейте отдельно. Если задеть одного охотника, придут оба. Дайте танку забрать Ижа'Рела и Тор'Рела, затем сосредоточьте урон на Тор'Реле до его исступления."}],
        "mechanics": [
          {"name": "Frost Shock", "nameRu": "Ледяной шок", "icon": "/images/wow/forever/abilities/spell_frost_frostshock.jpg", "response": {"en": "Izha'Rel slows the tank. Dispel the slow before moving the pair.", "ru": "Ижа'Рел замедляет танка. Снимите замедление перед перемещением пары."}, "roles": ["healer"]},
          {"name": "Chilled", "nameRu": "Окоченение", "icon": "/images/wow/forever/abilities/spell_frost_frostarmor02.jpg", "response": {"en": "Melee attacking Izha'Rel are slowed. Keep hitting Tor'Rel first to avoid this effect.", "ru": "Удары по Ижа'Релу замедляют бойцов ближнего боя. Сначала бейте Тор'Рела."}, "roles": ["dps"]},
          {"name": "Fiery Talons", "nameRu": "Огненные когти", "icon": "/images/wow/forever/abilities/spell_shaman_lavaburst.jpg", "response": {"en": "Tor'Rel stacks a burn on the tank. Dispel it promptly and focus Tor'Rel together.", "ru": "Тор'Рел накладывает на танка суммирующийся ожог. Снимайте его сразу и всей группой добейте Тор'Рела."}, "roles": ["healer", "dps"]},
          {"name": "Berserk", "nameRu": "Берсерк", "icon": "/images/wow/forever/abilities/ability_druid_challangingroar.jpg", "response": {"en": "Save a defensive for Tor'Rel at about 30% health. Finish him before switching to Izha'Rel.", "ru": "Приберегите защиту к 30% здоровья Тор'Рела. Добейте его и только потом переключайтесь на Ижа'Рела."}, "roles": ["tank", "healer", "dps"]}
        ]
      },
      {
        "name": "Thunderhoof",
        "mechanics": [
          {"name": "Lightning Bolt", "nameRu": "Молния", "icon": "/images/wow/forever/abilities/spell_nature_lightning.jpg", "response": {"en": "Interrupt the cast to reduce tank damage.", "ru": "Прерывайте каст, чтобы снизить урон по танку."}},
          {"name": "Shock", "nameRu": "Шок", "icon": "/images/wow/forever/abilities/spell_nature_wispheal.jpg", "response": {"en": "Top up the tank between casts.", "ru": "Восполняйте здоровье танка между заклинаниями."}},
          {"name": "Chain Lightning", "nameRu": "Цепная молния", "icon": "/images/wow/forever/abilities/spell_nature_chainlightning.jpg", "response": {"en": "Spread out to limit jumps between players.", "ru": "Разойдитесь, чтобы молния не перескакивала между игроками."}},
          {"name": "Thunderclap", "nameRu": "Раскат грома", "icon": "/images/wow/forever/abilities/spell_nature_thunderclap.jpg", "response": {"en": "Dispel the attack speed reduction from melee.", "ru": "Снимайте замедление атак с бойцов ближнего боя."}},
          {"name": "Lightning Cloud", "nameRu": "Грозовая туча", "icon": "/images/wow/forever/abilities/spell_nature_callstorm.jpg", "response": {"en": "A cloud forms at a player\u2019s location. Move at least 7 yards away and keep that patch clear for 15 seconds. The tank should move the boss if the cloud covers melee.", "ru": "Туча появляется на месте одного из игроков. Отойдите дальше чем на 7 м и обходите этот участок 15 секунд. Если туча накрыла бойцов ближнего боя, танку нужно отвести босса."}}
        ]
      },
      {
        "name": "Venomridge",
        "mechanics": [
          {"name": "Poison Bolt Volley", "nameRu": "Ядовитый град", "icon": "/images/wow/forever/abilities/spell_nature_corrosivebreath.jpg", "response": {"en": "Remove poison from the party quickly.", "ru": "Сразу снимайте яд с группы."}},
          {"name": "Tendon Rip", "nameRu": "Повреждение сухожилий", "icon": "/images/wow/forever/abilities/ability_criticalstrike.jpg", "response": {"en": "Allow extra time to reposition while slowed.", "ru": "Начинайте отходить заранее из-за замедления."}}
        ]
      },
      {
        "name": "Direhorn Matriarch",
        "mechanics": [
          {"name": "Puncture", "nameRu": "Прокол", "icon": "/images/wow/forever/abilities/ability_warrior_shieldbreak.jpg", "response": {"en": "Save tank cooldowns for high stacks.", "ru": "Оставьте защиту танка на высокие стаки."}},
          {"name": "Tail Lash", "nameRu": "Удар хвостом", "icon": "/images/wow/forever/abilities/ability_racial_tailswipe.jpg", "response": {"en": "Stand on either flank, away from the tail.", "ru": "Встаньте сбоку, подальше от хвоста."}},
          {"name": "Trihorn Charge", "nameRu": "Рывок трирога", "icon": "/images/wow/forever/abilities/ability_warrior_bullrush.jpg", "response": {"en": "Stay within eight yards to avoid a charge.", "ru": "Держитесь в пределах восьми метров, чтобы избежать рывка."}}
        ]
      },
      {
        "name": "Cinder",
        "preparation": [{
          "en": "Clear the fire elementals at Ruby Spring in the west. Move ranged players back before using 15 red crystals at the panel.",
          "ru": "У западного рубинового источника убейте огненных элементалей. Дайте стрелкам и заклинателям отойти, затем вставьте в панель 15 красных кристаллов."
        }],
        "mechanics": [
          {"name": "Conflagration", "nameRu": "Воспламенение", "icon": "/images/wow/forever/abilities/spell_fire_incinerate.jpg", "response": {"en": "Protect the player next on threat while the tank is incapacitated.", "ru": "Пока танк обездвижен, защищайте второго игрока по угрозе."}},
          {"name": "Roar", "nameRu": "Рык", "icon": "/images/wow/forever/abilities/ability_druid_demoralizingroar.jpg", "response": {"en": "Prepare for faster melee swings.", "ru": "Подготовьтесь к учащённым ударам по танку."}},
          {"name": "Radiating Heat", "nameRu": "Излучение жара", "icon": "/images/wow/forever/abilities/spell_fire_immolation.jpg", "response": {"en": "Ranged players should stay clear of the fire aura.", "ru": "Бойцам дальнего боя стоит выйти из огненной ауры."}}
        ]
      },
      {
        "name": "King Op",
        "preparation": [{"en": "This rare white gorilla may be absent. Clear the approach before engaging and let the tank establish threat.", "ru": "Редкая белая горилла появляется не всегда. Зачистите подход и дайте танку набрать угрозу."}],
        "mechanics": [{"name": "Shock", "nameRu": "Шок", "response": {"en": "This hit is instant. Keep the tank healthy between swings instead of saving an interrupt for Shock.", "ru": "Урон проходит мгновенно. Подлечивайте танка между ударами. Прервать шок нельзя."}, "icon": "/images/wow/forever/abilities/spell_nature_wispheal.jpg"}]
      },
      {
        "name": "Snowtalon",
        "preparation": [{
          "en": "Find the ice panel in the cave behind the northwestern waterfall. Use 15 blue crystals. Have the tank pull the boss out of the dome so ranged players can stay clear of Frost Nova.",
          "ru": "За северо-западным водопадом найдите пещеру с ледяной панелью. Вставьте 15 синих кристаллов. Танк выводит босса из-под купола, чтобы дальняя группа могла держаться вне радиуса Кольца льда."
        }],
        "mechanics": [
          {"name": "Frost Nova", "nameRu": "Кольцо льда", "icon": "/images/wow/forever/abilities/spell_frost_frostnova.jpg", "response": {"en": "Keep ranged players outside the root.", "ru": "Бойцам дальнего боя стоит держаться вне радиуса приморозки."}},
          {"name": "Howling Blast", "nameRu": "Воющий ветер", "icon": "/images/wow/forever/abilities/spell_frost_glacier.jpg", "response": {"en": "Heal melee players before the next burst.", "ru": "Подлечите бойцов ближнего боя до следующего взрыва."}}
        ]
      },
      {
        "name": "Bolt",
        "preparation": [{
          "en": "Clear the packs by the double gate behind Venomridge. Spread out before using 15 yellow crystals. Wait by the panel as the boss jumps down from the cliff. Let the tank catch him below so the group stays spread for Chain Lightning.",
          "ru": "Зачистите площадку у двойных ворот за Ядовитым Гребнем. Разойдитесь до активации панели за 15 жёлтых кристаллов. Дождитесь у панели, пока босс спрыгнет со скалы. Танк встречает его внизу, остальные держат дистанцию друг от друга из-за Цепной молнии."
        }],
        "mechanics": [
          {"name": "Chain Lightning", "nameRu": "Цепная молния", "icon": "/images/wow/forever/abilities/spell_nature_chainlightning.jpg", "response": {"en": "Spread out to limit jumps between players.", "ru": "Разойдитесь, чтобы молния не перескакивала между игроками."}},
          {"name": "Thunderclap", "nameRu": "Раскат грома", "icon": "/images/wow/forever/abilities/spell_nature_thunderclap.jpg", "response": {"en": "Dispel the attack speed reduction from melee.", "ru": "Снимайте замедление атак с бойцов ближнего боя."}}
        ]
      },
      {
        "name": "Vitrix",
        "preparation": [{
          "en": "Find the green panel in the cave beneath the large tree to the north. Clear the approach from the west and assign a poison cleanse before using 15 green crystals. The boss runs in from the west. Let the tank intercept her before attacking.",
          "ru": "В пещере под большим деревом на севере найдите зелёную панель. Зачистите западный подход и назначьте игрока для снятия яда. Вставьте 15 зелёных кристаллов. Босс прибежит с запада. Дайте танку перехватить её, затем начинайте бить."
        }],
        "mechanics": [
          {"name": "Poison Shock", "nameRu": "Ядовитый шок", "icon": "/images/wow/forever/abilities/spell_nature_acid_01.jpg", "response": {"en": "Keep tank health near full before the hit.", "ru": "Перед ударом держите здоровье танка близким к максимуму."}},
          {"name": "Leech Poison", "nameRu": "Яд пиявки", "icon": "/images/wow/forever/abilities/spell_nature_nullifypoison.jpg", "response": {"en": "Remove the poison to stop the boss healing.", "ru": "Снимите яд, чтобы босс не восстанавливал здоровье."}}
        ]
      },
      {
        "name": "Nanaya",
        "preparation": [{
          "en": "After the four colored panels, cross the northern causeway to the Pillar of Assimilation. Check the pillar before touching the Titan Panel. In one recorded run Nanaya appeared on her own. Watch the crystal she channels. Blue and then red were seen in that run, but the order may vary.",
          "ru": "После четырёх цветных панелей пройдите по северной дамбе к Столпу ассимиляции. Прежде чем трогать панель титанов, осмотрите столп. В одном из прохождений Наная появилась сама. Следите, от какого кристалла она получает силу. В записи первым был синий, затем красный. Порядок может меняться."
        }],
        "mechanics": [
          {"name": "Powerful Slam", "nameRu": "Сильный удар", "icon": "/images/wow/forever/abilities/spell_frost_stun.jpg", "response": {"en": "As soon as the slam starts, run beyond 15 yards. Regroup after impact to avoid the two-second stun.", "ru": "В начале замаха отойдите дальше чем на 15 метров. Возвращайтесь после удара, иначе получите оглушение на 2 секунды."}, "roles": ["tank", "healer", "dps"]},
          {"name": "Sonic Screech", "nameRu": "Ультразвуковой визг", "icon": "/images/wow/forever/abilities/ability_vehicle_sonicshockwave.jpg", "response": {"en": "Keep Nanaya facing away from the party. Melee stand on her flanks to avoid the frontal wave.", "ru": "Разверните Нанаю спиной к группе. Бойцам ближнего боя встать сбоку, чтобы не попасть под волну."}, "roles": ["tank", "dps"]},
          {"name": "Poison", "nameRu": "Яд", "icon": "/images/wow/forever/abilities/inv_ability_poison_groundstate.jpg", "response": {"en": "Green crystal. Step out of the pool. The tank moves along the edge to keep the middle clear.", "ru": "Зелёный кристалл. Выйдите из лужи. Танку стоит вести босса по краю, оставляя центр свободным."}, "roles": ["tank", "healer", "dps"]},
          {"name": "Blast Wave", "nameRu": "Взрывная волна", "icon": "/images/wow/forever/abilities/spell_holy_excorcism_02.jpg", "response": {"en": "Red crystal. Melee step back from the fire wave. Heal anyone caught near Nanaya.", "ru": "Красный кристалл. Выйдите из ближнего боя перед огненной волной. Подлечите тех, кто остался рядом."}, "roles": ["healer", "dps"]},
          {"name": "Chain Lightning", "nameRu": "Цепная молния", "icon": "/images/wow/forever/abilities/spell_nature_chainlightning.jpg", "response": {"en": "Yellow crystal. Spread before the cast so the lightning cannot jump through the party.", "ru": "Жёлтый кристалл. Разойдитесь до завершения каста, чтобы молния не прошла по всей группе."}, "roles": ["healer", "dps"]},
          {"name": "Blizzard", "nameRu": "Снежная буря", "icon": "/images/wow/forever/abilities/spell_frost_icestorm.jpg", "response": {"en": "Blue crystal. Leave the blizzard to the side. Stay behind Nanaya as you move.", "ru": "Синий кристалл. Выйдите из снежной бури вбок, обходя босса со спины."}, "roles": ["tank", "healer", "dps"]}
        ]
      }
    ],
    "sources": [
      ["Bulwark Guides — archival panels", "https://bulwarkguides.com/wow-forever/dungeons/shapers-terrace-guide/"],
      ["Crystal checklist", "https://www.youtube.com/watch?v=cAn7RA1ir1o"],
      ["ForeverDungeonRoutes", "https://github.com/Checkov23/ForeverDungeonRoutes/blob/17b44ec029295307a1ddbf22bb2df2d0bfa8ab73/ForeverDungeonRoutes/Data/DefaultRoutes.lua"],
      [
        "Blizzard — dungeon overview",
        "https://news.blizzard.com/en-us/article/24301455/explore-the-new-dungeons-of-world-of-warcraft-forever"
      ],
      [
        "Raiddex — bosses",
        "https://raiddex.com/en/wow-forever/dungeons-and-raids/the-shapers-terrace"
      ],
      [
        "Rexas — client maps and spells",
        "https://forever.rexas.tools/news/five-new-dungeons-wow-forever"
      ]
    ]
  }
};
