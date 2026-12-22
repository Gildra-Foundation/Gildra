// routes:mirror — app/ru twin is generated from this page (npm run routes:mirror).
import { RecipePage } from "@/components/wow/forever/professions/ProfessionPages";
import { foreverRecordMetadata } from "@/lib/forever/database/metadata";

type Props = { params: Promise<{ slug: string; recipeId: string }> };

/** The recipe inside its profession repeats the library's record of it: the record is the canonical page. */
export async function generateMetadata({ params }: Props) {
  return foreverRecordMetadata("en", Promise.resolve({ type: "recipe", id: (await params).recipeId }));
}

export default async function Page({ params }: Props) { return <RecipePage lang="en" {...await params} />; }
