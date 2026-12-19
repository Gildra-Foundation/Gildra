import { articles, role, requireArticles } from "@/lib/articles/access";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
export const dynamic = "force-dynamic";
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  requireArticles();
  const { id } = await params;
  if (!/^[a-f0-9-]{36}\.webp$/.test(id))
    return new Response(null, { status: 404 });
  const db = articles();
  let visible = false;
  try {
    visible = !!db
      .prepare(
        "SELECT 1 FROM posts WHERE live IS NOT NULL AND instr(live,?)>0 LIMIT 1",
      )
      .get("/api/wow/articles/images/" + id);
  } finally {
    db.close();
  }
  if (!visible && !(await role())) return new Response(null, { status: 404 });
  try {
    const bytes = await readFile(join(process.env.ARTICLE_DIR!, "images", id));
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "image/webp",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private,no-store",
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
