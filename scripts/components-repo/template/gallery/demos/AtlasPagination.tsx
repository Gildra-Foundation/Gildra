import { AtlasPagination } from "../../src";
import { AtlasPageLinks } from "../../src/AtlasPageLinks";

export default function Example() {
  return (
    <div className="stack">
      <AtlasPagination label="Pages" prev={{ href: "#1", label: "Previous" }} next={{ href: "#3", label: "Next" }} status="2 of 9" />
      <AtlasPageLinks page={4} pageCount={9} href={(page) => `#${page}`} label="Page numbers" labels={{ previous: "Previous page", next: "Next page", page: (page) => `Page ${page}` }} />
    </div>
  );
}
