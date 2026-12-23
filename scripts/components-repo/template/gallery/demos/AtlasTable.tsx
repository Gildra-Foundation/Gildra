import { AtlasMoney, AtlasTable } from "../../src";

export const wide = true;

const goods = [
  { name: "Silver ore", level: 1, sold: 18_240, price: 12_40 },
  { name: "Moon lotus", level: 3, sold: 2_310, price: 890_00 },
  { name: "Warden's flask", level: 2, sold: 940, price: 1_240_35 },
  { name: "Glass eye", level: 3, sold: 12, price: 45_210_75 },
];

export default function Example() {
  return (
    <AtlasTable label="Prices" layout="rows" rows={goods} rowKey={(item) => item.name} columns={[
      { key: "name", header: "Item", rowHeader: true, cell: (item) => <a href="#item">{item.name}</a> },
      { key: "level", header: "Quality", numeric: true, cell: (item) => item.level },
      { key: "sold", header: "Sold", numeric: true, cell: (item) => item.sold.toLocaleString("en") },
      { key: "price", header: "Price", numeric: true, cell: (item) => <AtlasMoney value={item.price} locale="en" /> },
    ]} />
  );
}
