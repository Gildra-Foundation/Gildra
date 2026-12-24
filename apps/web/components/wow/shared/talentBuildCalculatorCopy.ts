/** Words of the talent calculator that are not in the shared talent locale. */
export const talentBuildCalculatorCopy = {
  ru: { copy: "Скопировать билд", copied: "Скопировано", rank: "Ранг", or: "Вариант:", linkedAbove: "Сначала выберите связанный талант выше", spendMore: (points: number) => `Нужно потратить ещё ${points} очк. в этом дереве` },
  en: { copy: "Copy build", copied: "Copied", rank: "Rank", or: "Alternative:", linkedAbove: "Select a linked talent above first", spendMore: (points: number) => `Spend ${points} more points in this tree` },
} as const;
