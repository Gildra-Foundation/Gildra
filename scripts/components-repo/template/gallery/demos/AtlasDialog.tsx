import { useState } from "react";
import { AtlasButton, AtlasDialog, AtlasField, AtlasInput } from "../../src";

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <AtlasButton onClick={() => setOpen(true)}>Rename the build</AtlasButton>
      <AtlasDialog open={open} onClose={() => setOpen(false)} label="Rename the build">
        <div className="sheet">
          <AtlasField label="Name" htmlFor="build"><AtlasInput id="build" defaultValue="North hall" /></AtlasField>
          <div className="row"><AtlasButton variant="primary" onClick={() => setOpen(false)}>Rename</AtlasButton><AtlasButton variant="ghost" onClick={() => setOpen(false)}>Cancel</AtlasButton></div>
        </div>
      </AtlasDialog>
    </>
  );
}
