import type { Localized } from './model';
import effects from './talentEffectsRu.json';

const explanations: Readonly<Record<string, string>> = effects;

// Match the full source text. A future balance change must never reuse an obsolete number.
export function effectText(value: Localized | undefined, lang: keyof Localized) {
  if (!value) return;
  if (lang === 'ru' && value.ru === value.en) {
    const ru = Object.hasOwn(explanations, value.en) ? explanations[value.en] : undefined;
    if (ru) return { text: ru, original: value.en, lang: 'ru' };
    return { text: value.en, lang: 'en' };
  }
  return { text: value[lang], lang };
}
