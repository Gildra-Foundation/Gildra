import { AtlasBreadcrumbs } from "../../src";

export default function Example() {
  return <AtlasBreadcrumbs label="Where you are" structuredData={false} items={[{ label: "Raids", href: "#raids" }, { label: "Red tower", href: "#tower" }, { label: "Warden" }]} />;
}
