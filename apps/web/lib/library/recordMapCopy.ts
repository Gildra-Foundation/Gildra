/** Descriptive captions for plans whose painted headings are identical. */
export const recordMapCopy = {
  en: {
    preview: (index: number) => `Map ${index}`,
    plans: { 2669: "Kith’ix’s Prison · Cavern", 2670: "Kith’ix’s Prison · Hall and corridor" } as Record<number, string>,
    numbered: (name: string, index: number) => `${name} · Map ${index}`,
    expand: (name: string) => `Enlarge ${name}`,
    close: "Close map",
  },
  ru: {
    preview: (index: number) => `Схема ${index}`,
    plans: { 2669: "Острог Кит’икса · Пещера", 2670: "Острог Кит’икса · Зал и коридор" } as Record<number, string>,
    numbered: (name: string, index: number) => `${name} · Схема ${index}`,
    expand: (name: string) => `Увеличить схему «${name}»`,
    close: "Закрыть карту",
  },
};
