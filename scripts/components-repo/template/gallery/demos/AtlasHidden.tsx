import { Check, Minus } from "lucide-react";
import { AtlasHidden, AtlasTable } from "../../src";

const casts = [{ name: "Shadow bolt", kick: true }, { name: "Falling stone", kick: false }, { name: "Mend", kick: true }];

export default function Example() {
  return (
    <section aria-labelledby="casts">
      <AtlasHidden as="h3" id="casts">Casts of the Warden</AtlasHidden>
      <AtlasTable label="Casts of the Warden" maxWidth="360px" rows={casts} rowKey={(cast) => cast.name} columns={[
        { key: "name", header: "Cast", rowHeader: true, cell: (cast) => cast.name },
        { key: "kick", header: "Interrupt", numeric: true, cell: (cast) => cast.kick ? <><Check size={16} aria-hidden="true" /><AtlasHidden>Yes</AtlasHidden></> : <><Minus size={16} aria-hidden="true" /><AtlasHidden>No</AtlasHidden></> },
      ]} />
    </section>
  );
}
