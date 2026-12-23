import { AtlasCountdown } from "../../src";

/** Wednesday, 07:00 UTC. */
function nextReset(now = new Date()) {
  const at = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + ((3 - now.getUTCDay() + 7) % 7), 7);
  return at > now.getTime() ? at : at + 7 * 86_400_000;
}

export default function Example() {
  return <p className="row">Weekly reset in <AtlasCountdown to={nextReset()} done="Open" /></p>;
}
