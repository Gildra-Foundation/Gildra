import { notFound } from "next/navigation";

/** An address under /ru that no page owns: the Russian 404 (app/ru/not-found.tsx), in Russian from the first byte. */
export const dynamic = "force-dynamic";

export default function Missing(): never {
  notFound();
}
