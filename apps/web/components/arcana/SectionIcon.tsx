import { BookOpen, CalendarDays, Crown, History, Settings, Shield, Star, Swords, UsersRound } from "lucide-react";

const icons = { overview:Crown, characters:Shield, alts:UsersRound, weekly:CalendarDays,
  history:History, gear:Swords, builds:BookOpen, favorites:Star, settings:Settings };

export function SectionIcon({section}:{section:string}) {
  const Icon = icons[section as keyof typeof icons] ?? Shield;
  return <Icon size={18} strokeWidth={1.7} aria-hidden/>;
}
