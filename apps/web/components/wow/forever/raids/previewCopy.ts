export const previewCopy = {
  ru: {
    title: "Подготовка по описаниям способностей",
    warning: "Встреча за закрытой дверью. В клиенте есть описания заклинаний, но их применение в бою, фазы и время пока не подтверждены.",
    warden: "В клиенте эти заклинания относятся к Стражу. Связь с Соней предполагается по данным рейда.",
    short: "Предварительно · по данным клиента",
    list: "Способности из клиента",
    sources: "Источники",
  },
  en: {
    title: "Preparing from spell descriptions",
    warning: "This encounter is behind the sealed door. Spell descriptions are available, but actual casts, phases and timing remain unverified.",
    warden: "The client refers to the Warden. The association with Sonya is tentative.",
    short: "Preview · client data",
    list: "Client spells",
    sources: "Sources",
  },
};

export const rolePreview = {
  "Del’lynar Songwood": {
    tank: {
      ru: "Если сфера идёт к вам, назовите цель и держите направление предсказуемым. При телепортации сначала найдите копии, затем выбирайте путь к боссу.",
      en: "If targeted by the orb, call it and keep your path predictable. Locate the images after a teleport before choosing your return path.",
    },
    healer: {
      ru: "Перед взрывом сферы оцените остаток зарядов и здоровье рейда. Следите за игроками с уязвимостью ещё 30 секунд.",
      en: "Check remaining orb charges and raid health before the burst. Watch vulnerable players for another 30 seconds.",
    },
    dps: {
      ru: "При руне отойдите от союзников дальше чем на 5 ярдов. Не тратьте атаки на невосприимчивые копии.",
      en: "If marked by the rune, stay more than 5 yards from allies. Save your attacks for the boss while images are immune.",
    },
  },
  "Ravus and Darlissa": {
    tank: {
      ru: "Назначьте отдельного наблюдателя на каждого демона. Предупреждайте о приближении к семи последователям. Дистанция между боссами пока неизвестна.",
      en: "Assign a separate caller to each demon. Warn as either approaches seven followers. Required boss spacing is unknown.",
    },
    healer: {
      ru: "При принудительном движении следите, чтобы игрок оставался в радиусе лечения. Возможность снять эффект пока не подтверждена.",
      en: "Keep players under forced movement within healing range. Whether the effect can be dispelled is unknown.",
    },
    dps: {
      ru: "Назовите имя игрока и демона, к которому он идёт. После контакта проверьте счётчик именно этого демона.",
      en: "Call the affected player and the demon they approach. After contact, check that demon’s follower count.",
    },
  },
  "Sonya Darkhallow": {
    tank: {
      ru: "Оставьте свободный путь от луж. После появления Стража рядом с игроком проверьте цель и направление волны.",
      en: "Leave an exit from pools. When the Warden appears beside a player, check her target and the wave direction.",
    },
    healer: {
      ru: "Если появился Веер клинков, после первого удара проверьте повторный урон через 3 секунды. Во тьме следите за здоровьем всей группы.",
      en: "After Fan of Knives, check for follow-up damage at three seconds. Watch the entire group during shadows.",
    },
    dps: {
      ru: "Во время Теневого залпа найдите свободную сторону. При появлении лужи выходите из неё сразу, не пересекая группу.",
      en: "Pick an open side during Shadow Barrage. Leave any new pool immediately without crossing the group.",
    },
  },
};
