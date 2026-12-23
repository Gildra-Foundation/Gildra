import { AtlasStars } from "../../src";

export default function Example() {
  return <div className="row"><AtlasStars value={3} label="3 of 3 stars" size={22} /><AtlasStars value={1} label="1 of 3 stars" size={22} /><AtlasStars value={3.5} max={5} label="3.5 of 5" size={22} /></div>;
}
