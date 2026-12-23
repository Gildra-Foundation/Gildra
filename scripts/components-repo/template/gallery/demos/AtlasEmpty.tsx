import { AtlasButton, AtlasEmpty, AtlasError, AtlasFillGrid, AtlasSkeleton } from "../../src";

export const wide = true;

export default function Example() {
  return (
    <div className="stack">
      <AtlasFillGrid min={300}>
        <AtlasEmpty title="No runs this week" action={<AtlasButton size="sm">Last week</AtlasButton>}>The new season starts on Wednesday.</AtlasEmpty>
        <AtlasError title="The list did not load" actions={<AtlasButton size="sm">Try again</AtlasButton>}>Check the connection.</AtlasError>
      </AtlasFillGrid>
      <AtlasFillGrid min={240}>
        <AtlasSkeleton variant="lines" count={4} label="Loading the text" />
        <AtlasSkeleton variant="rows" count={3} label="Loading the list" />
        <AtlasSkeleton variant="cards" count={1} label="Loading the cards" />
      </AtlasFillGrid>
    </div>
  );
}
