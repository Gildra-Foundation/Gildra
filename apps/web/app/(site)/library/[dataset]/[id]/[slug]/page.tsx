import type { ResolvingMetadata } from "next";
import { LibraryRecordRoute, libraryRecordMetadata, type LibraryRecordParams, type LibraryRecordSearch } from "@/components/library/LibraryRecordRoute";

type Props = { params: LibraryRecordParams; searchParams?: LibraryRecordSearch };

export const generateMetadata = ({ params, searchParams }: Props, parent: ResolvingMetadata) => libraryRecordMetadata("en", params, searchParams, parent);
export default function Page({ params, searchParams }: Props) {
  return <LibraryRecordRoute lang="en" params={params} searchParams={searchParams} />;
}
