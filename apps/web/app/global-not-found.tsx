import { NotFoundPage, notFoundMetadata } from "@/components/layout/NotFoundPage";
import { RootDocument, rootMetadata } from "./root-document";

export const metadata = { ...rootMetadata, ...notFoundMetadata("en") };

/** 404 of URLs that match no route, prerendered once. The site has two root layouts, so this page
 *  brings its own document; addresses under /ru end in app/ru/[...missing]. */
export default function GlobalNotFound() {
  return <RootDocument lang="en"><NotFoundPage locale="en" /></RootDocument>;
}
