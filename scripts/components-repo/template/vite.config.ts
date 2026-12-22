import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const shim = (name: string) => fileURLToPath(new URL(`./gallery/next/${name}.tsx`, import.meta.url));

// The gallery: `npm run dev`, `npm run build`. The components import next/link, next/image and next/dynamic; outside a Next
// app three small stand-ins take their place.
export default defineConfig({
  root: "gallery",
  base: "./",
  plugins: [react()],
  define: { "process.env.NEXT_PUBLIC_SITE_URL": JSON.stringify("https://example.com") },
  resolve: { alias: { "next/link": shim("link"), "next/image": shim("image"), "next/dynamic": shim("dynamic") } },
  build: { outDir: "../gallery-dist", emptyOutDir: true },
});
