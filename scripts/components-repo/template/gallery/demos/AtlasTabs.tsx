import { AtlasTabs } from "../../src";

export default function Example() {
  return (
    <div className="stack">
      <AtlasTabs label="Loot by role" tabs={[
        { id: "tank", label: "Tank", count: 14, content: <p>Shields and plate from the first three bosses.</p> },
        { id: "healer", label: "Healer", count: 9, content: <p>Two maces and the bell of the tower.</p> },
        { id: "damage", label: "Damage", count: 31, content: <p>The bow falls only on the hard mode.</p> },
      ]} />
      <AtlasTabs variant="segmented" label="Difficulty" defaultTab="hard" tabs={[
        { id: "normal", label: "Normal", content: <p>Two waves, one interrupt.</p> },
        { id: "hard", label: "Hard", content: <p>Three waves, two interrupts.</p> },
      ]} />
    </div>
  );
}
