"use client";
import { ForeverError } from "@/components/wow/forever/shared/ForeverError";

export default function ErrorBoundary({ reset }: { reset: () => void }) {
  return <ForeverError lang="en" page="dungeons" title="Dungeons" reset={reset} />;
}
