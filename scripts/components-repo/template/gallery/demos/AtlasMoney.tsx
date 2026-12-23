import { AtlasMoney } from "../../src";

export default function Example() {
  return <div className="row"><AtlasMoney value={12_403_50} locale="en" /><AtlasMoney value={7_20} locale="en" /><AtlasMoney value={48} locale="en" /></div>;
}
