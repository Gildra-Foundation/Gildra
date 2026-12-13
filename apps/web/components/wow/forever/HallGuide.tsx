import type { Lang } from "@/lib/i18n-paths";
import { ForeverDungeonGuide } from "./ForeverDungeonGuide";

export function HallGuide({ lang }: { lang: Lang }) {
  return <ForeverDungeonGuide slug="hall-of-thanes" lang={lang} />;
}
