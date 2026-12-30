import 'server-only';
import { instanceName } from '@/components/wow/forever/instanceLocalization';
import trainers from '@/data/wow/forever/professions/trainers-ru.json';
import type { Lang } from '@/lib/i18n-paths';
import type { Profession } from './professions';

type Trainer = Profession['trainers'][number];
const names: Readonly<Record<string, string>> = trainers;

/** Tools (named as the items they are) and the places a recipe is made at. */
const gear: Readonly<Record<string, string>> = {
  'Philosopher\'s Stone': 'Философский камень', 'Blacksmith Hammer': 'Кузнечный молот', 'Arclight Spanner': 'Тангенциальный вращатель',
  'Gyromatic Micro-Adjustor': 'Шлицевой гироинструмент', 'Flint and Tinder': 'Кремень и трут',
  'Runed Copper Rod': 'Рунический медный жезл', 'Runed Silver Rod': 'Рунный серебряный жезл', 'Runed Golden Rod': 'Рунический золотой жезл',
  'Runed Truesilver Rod': 'Рунический жезл из истинного серебра', 'Runed Arcanite Rod': 'Рунный арканитовый жезл',
  'Alchemy Lab': 'Алхимическая лаборатория', 'Anarchist\'s Workbench': 'Верстак анархиста', 'Anvil': 'Наковальня', 'Arcane Forge': 'Чародейская кузня',
  'Black Anvil': 'Черная наковальня', 'Black Forge': 'Черная кузня', 'Cooking Fire': 'Очаг', 'Fermenter': 'Бродильный чан', 'Forge': 'Горн',
  'Icebellow Anvil': 'Наковальня Ледяного грохота', 'Iron Oven': 'Железная печь', 'Loom': 'Ткацкий станок', 'Master Forge': 'Кузня мастера',
  'Molten Foundry': 'Литейная', 'Moonwell': 'Лунный колодец', 'Sewing Machine': 'Швейная машинка', 'Spinning Wheel': 'Прялка', 'Tanning Rack': 'Дубильная рама',
};

export const gearName = (name: string, lang: Lang) => lang === 'ru' ? gear[name] ?? name : name;
export function trainerName(trainer: { id?: number; name: string }, lang: Lang) {
  if (lang === 'en') return trainer.name;
  return (trainer.id && names[trainer.id]) || `${trainer.name} (англ.)`;
}
/** The zone of a trainer and the point to walk to. */
export const trainerPlace = (trainer: Trainer, lang: Lang) => trainer.zone ? `${instanceName(trainer.zone, lang)}${trainer.x !== null && trainer.y !== null ? ` · ${trainer.x}, ${trainer.y}` : ''}` : undefined;
