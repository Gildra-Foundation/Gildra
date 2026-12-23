import { useState } from "react";
import { AtlasMoney, AtlasPanel, AtlasTable } from "../../src";

export const wide = true;

const goods = [
  { name: "Silver ore", level: 1, sold: 18_240, price: 12_40 },
  { name: "Moon lotus", level: 3, sold: 2_310, price: 890_00 },
  { name: "Настой стража северных ворот", lang: "ru", level: 2, sold: 940, price: 1_240_35 },
  { name: "Glass eye", level: 3, sold: 0, price: null },
];
type Key = "level" | "sold" | "price";

export default function Example() {
  const [sorted, setSorted] = useState<{ key: Key; down: boolean }>({ key: "sold", down: true });
  const [chosen, setChosen] = useState("Moon lotus");
  const rows = [...goods].sort((a, b) => ((a[sorted.key] ?? 0) - (b[sorted.key] ?? 0)) * (sorted.down ? -1 : 1));
  const sort = (key: Key) => ({
    direction: sorted.key !== key ? "none" as const : sorted.down ? "descending" as const : "ascending" as const,
    onSort: () => setSorted({ key, down: sorted.key === key ? !sorted.down : true }),
  });
  return (
    <div className="stack">
      <AtlasTable label="Prices" layout="rows" rows={rows} rowKey={(item) => item.name} rowProps={(item) => ({ className: item.name === chosen ? "chosen" : undefined, onClick: () => setChosen(item.name) })} columns={[
        { key: "name", header: "Item", rowHeader: true, cell: (item) => <a href="#item" lang={item.lang}>{item.name}</a> },
        { key: "level", header: "Quality", numeric: true, sort: sort("level"), cell: (item) => item.level },
        { key: "sold", header: "Sold", numeric: true, sort: sort("sold"), cell: (item) => item.sold ? item.sold.toLocaleString("en") : "—" },
        { key: "price", header: "Price", numeric: true, sort: sort("price"), cell: (item) => <AtlasMoney value={item.price} locale="en" /> },
      ]} />
      <AtlasPanel tone="raised" padding="sm">
        <AtlasTable bare label="Keys and rewards" rows={[[10, 266], [12, 269], [15, 272]]} rowKey={([key]) => String(key)} columns={[
          { key: "key", header: "Key", rowHeader: true, cell: ([key]) => `+${key}` },
          { key: "level", header: "Item level", numeric: true, cell: ([, level]) => level },
        ]} />
      </AtlasPanel>
    </div>
  );
}
