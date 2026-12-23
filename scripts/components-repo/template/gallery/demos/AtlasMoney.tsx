import { AtlasMoney, AtlasTable } from "../../src";

const prices = [["Auction", 1_240_350], ["Average of the week", 12_403.5], ["Vendor", 48], ["Last month", null]] as const;

export default function Example() {
  return <AtlasTable label="Prices" maxWidth="420px" rows={prices} rowKey={([name]) => name} columns={[
    { key: "name", header: "Where", rowHeader: true, cell: ([name]) => name },
    { key: "price", header: "Price", numeric: true, cell: ([, price]) => <AtlasMoney value={price} locale="en" /> },
  ]} />;
}
