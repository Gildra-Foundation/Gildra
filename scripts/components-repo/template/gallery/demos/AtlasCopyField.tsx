import { AtlasCopyField } from "../../src";

export default function Example() {
  return (
    <div className="stack">
      <AtlasCopyField label="Talents" value="CAEAMJbXkQrT7hWq0ZxwYp3mAAAAzMzMbzMzYmZmZmhZGAAAAAAAMzYmBAAwMzMzMDAAAAzMzMzYZmZGzMLzMzMzMAAAAYAAAGzMzMG" />
      <AtlasCopyField label="Macro" lines value={"#showtooltip\n/cast [@focus,harm,nodead][] Counterspell\n/say Kick on focus"} />
    </div>
  );
}
