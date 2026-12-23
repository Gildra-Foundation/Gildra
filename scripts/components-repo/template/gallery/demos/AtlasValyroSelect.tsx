import { useState } from "react";
import { AtlasField } from "../../src";
import { AtlasValyroSelect } from "../../src/AtlasValyroSelect";

const weapons = [{ value: "shield", label: "Sword and shield" }, { value: "bow", label: "Bow" }, { value: "staff", label: "Staff" }];

export default function Example() {
  const [weapon, setWeapon] = useState("shield");
  return <AtlasField label="Weapon" htmlFor="weapon"><AtlasValyroSelect id="weapon" aria-label="Weapon" value={weapon} onValueChange={(value: string) => setWeapon(value)} options={weapons} /></AtlasField>;
}
