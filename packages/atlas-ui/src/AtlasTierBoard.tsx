"use client";

import clsx from "clsx";
import { TierList, type TierListLabels, type TierListProps } from "./valyro-ui/gaming/TierList";
import styles from "./AtlasTierBoard.module.css";

const ru: Partial<TierListLabels> = {
  title: "Тир-лист",
  mode: "Режим",
  view: "Просмотр",
  edit: "Свой порядок",
  roleFilter: "Роль",
  allRoles: "Все",
  pool: "Без тира",
  emptyTier: "Перетащите сюда",
  emptyView: "Пусто",
  hint: "Перетаскивайте мышью, долгим нажатием или пробелом и стрелками",
  instructions: "Стрелки переходят между элементами. Пробел поднимает элемент, стрелки двигают его, пробел ставит на место, Escape отменяет.",
  position: (tier, position, total) => `${tier}, ${position} из ${total}`,
  pickedUp: (item, position) => `${item} поднят. ${position}.`,
  dropped: (item, position) => `${item} поставлен. ${position}.`,
  cancelled: (item, position) => `Перемещение отменено. ${item} снова в ${position}.`,
  copyText: "Скопировать текстом",
  copied: "Скопировано",
  copyFailed: "Не удалось скопировать",
  download: "Скачать JSON",
  count: (count) => `${count} шт.`,
};

const en: Partial<TierListLabels> = { edit: "Your order" };

/** A tier list with roles, a mode of reading and one of sorting, and an export of the order. Without those `AtlasTierList` is enough. */
export function AtlasTierBoard({ locale, className, labels, ...props }: TierListProps & { locale: "en" | "ru" }) {
  return <TierList {...props} labels={{ ...(locale === "ru" ? ru : en), ...labels }} className={clsx(styles.board, className)} />;
}
