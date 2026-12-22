import type { ResolvingMetadata } from "next";
import { LibraryRecordRoute, libraryRecordMetadata, type LibraryRecordParams, type LibraryRecordSearch } from "@/components/library/LibraryRecordRoute";

type Props = { params: LibraryRecordParams; searchParams?: LibraryRecordSearch };

export const generateMetadata = ({ params, searchParams }: Props, parent: ResolvingMetadata) => libraryRecordMetadata("ru", params, searchParams, parent);
export default function Page({ params, searchParams }: Props) {
  return <LibraryRecordRoute lang="ru" params={params} searchParams={searchParams} />;
}
