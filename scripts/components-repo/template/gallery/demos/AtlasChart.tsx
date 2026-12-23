import { AtlasChart } from "../../src";

export default function Example() {
  return <AtlasChart label="Runs by specialization" unit="%" data={[
    { key: "frost", label: "Frost Mage", value: 24, href: "#frost" }, { key: "blood", label: "Blood Death Knight", value: 21, href: "#blood" },
    { key: "bm", label: <span lang="ru">Охотник «Повелитель зверей»</span>, value: 9.5, href: "#beast" }, { key: "sub", label: "Subtlety Rogue", value: 0 },
  ]} />;
}
