// Generated from app/(site)/wow/forever/professions/[slug]/[recipeId]/page.tsx by npm run routes:mirror — edit the English page.
import { RecipePage } from "@/components/wow/forever/professions/ProfessionPages";
import { foreverRecordMetadata } from "@/lib/forever/database/metadata";

type Props = { params: Promise<{ slug: string; recipeId: string }> };

/** The recipe inside its profession repeats the library's record of it: the record is the canonical page. */
export async function generateMetadata({ params }: Props) {
  return foreverRecordMetadata("ru", Promise.resolve({ type: "recipe", id: (await params).recipeId }));
}

export default async function Page({ params }: Props) { return <RecipePage lang="ru" {...await params} />; }
