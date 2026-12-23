import { AtlasCountdown, AtlasMetaList } from "../../src";

/** Wednesday, 07:00 UTC. */
function nextReset(now = new Date()) {
  const at = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + ((3 - now.getUTCDay() + 7) % 7), 7);
  return at > now.getTime() ? at : at + 7 * 86_400_000;
}

const nextHour = () => Math.ceil(Date.now() / 3_600_000) * 3_600_000;

export default function Example() {
  return <AtlasMetaList columns={3} items={[
    { label: "Weekly reset", value: <AtlasCountdown to={nextReset()} /> },
    { label: "Next hour", value: <AtlasCountdown to={nextHour()} done="Now" /> },
    { label: "North gate", value: <AtlasCountdown to="2026-03-09T07:00:00Z" done="Open" /> },
  ]} />;
}
