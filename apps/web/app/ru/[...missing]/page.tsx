import { notFound } from "next/navigation";

/** An address under /ru that no page owns: the Russian 404 (app/ru/not-found.tsx). Status, <title> and robots come from the
 *  server; Next draws the body of a thrown notFound() in the browser. */
export const dynamic = "force-dynamic";

export default function Missing(): never {
  notFound();
}
