import { useEffect, useState } from "react";
import { AtlasActionBar } from "../../src";
import { DamageIcon, DispelIcon, DodgeIcon, HealerIcon, InterruptIcon, TankIcon } from "../../src/icons/game";

const actions = [
  { id: "strike", name: "Strike", hotkey: "1", length: 1.5, icon: <DamageIcon size={24} /> },
  { id: "block", name: "Block", hotkey: "2", length: 8, icon: <TankIcon size={24} /> },
  { id: "kick", name: "Kick", hotkey: "3", length: 15, icon: <InterruptIcon size={24} /> },
  { id: "roll", name: "Roll", hotkey: "Q", length: 6, icon: <DodgeIcon size={24} /> },
  { id: "cleanse", name: "Cleanse", hotkey: "E", length: 10, icon: <DispelIcon size={24} /> },
  { id: "mend", name: "Mend", hotkey: "R", length: 4, icon: <HealerIcon size={24} /> },
];

export default function Example() {
  const [ready, setReady] = useState<Record<string, number>>({});
  const [now, setNow] = useState(0);
  const waiting = Object.values(ready).some((at) => at > now);
  useEffect(() => {
    if (!waiting) return;
    const timer = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(timer);
  }, [waiting]);
  const next = actions.find((action) => (ready[action.id] ?? 0) <= now)?.id;
  return (
    <AtlasActionBar
      label="Abilities" columns={8}
      slots={[...actions.map(({ length, ...action }) => ({ ...action, next: action.id === next, cooldown: { left: Math.max(0, ((ready[action.id] ?? 0) - now) / 1000), of: length } })), null, null]}
      onUse={(id) => { const at = Date.now(); setNow(at); setReady({ ...ready, [id]: at + actions.find((action) => action.id === id)!.length * 1000 }); }}
    />
  );
}
