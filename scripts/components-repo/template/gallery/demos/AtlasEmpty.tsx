import { AtlasButton, AtlasEmpty, AtlasError, AtlasFillGrid, AtlasSkeleton } from "../../src";

export const wide = true;

export default function Example() {
  return (
    <AtlasFillGrid min={280}>
      <AtlasEmpty title="No runs this week" />
      <AtlasError title="The list did not load" actions={<AtlasButton>Try again</AtlasButton>} />
      <AtlasSkeleton variant="rows" count={2} label="Loading" />
    </AtlasFillGrid>
  );
}
