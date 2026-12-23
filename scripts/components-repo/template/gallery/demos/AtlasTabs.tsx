import { AtlasTabs } from "../../src";

export default function Example() {
  return <AtlasTabs label="Difficulty" tabs={[
    { id: "normal", label: "Normal", content: <p>Two waves, one interrupt.</p> },
    { id: "hard", label: "Hard", content: <p>Three waves, two interrupts.</p> },
    { id: "mythic", label: "Mythic", content: <p>Four waves, and the floor falls after the third.</p> },
  ]} />;
}
