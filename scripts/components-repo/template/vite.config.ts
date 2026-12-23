import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { dataPlugin } from "./gallery/data.plugin.ts";

const shim = (name: string) => fileURLToPath(new URL(`./gallery/next/${name}.tsx`, import.meta.url));

// The catalogue: `npm run dev`, `npm run build`. The components import next/link, next/image and next/dynamic; outside a Next
// app three small stand-ins take their place.
export default defineConfig(({ isSsrBuild }) => ({
  root: "gallery",
  plugins: [react(), dataPlugin()],
  define: { "process.env.NEXT_PUBLIC_SITE_URL": JSON.stringify("https://components.wowarcana.com") },
  resolve: { alias: { "next/link": shim("link"), "next/image": shim("image"), "next/dynamic": shim("dynamic") } },
  build: isSsrBuild
    ? { outDir: "../node_modules/.cache/gallery-server", emptyOutDir: true, copyPublicDir: false }
    : { outDir: "../gallery-dist", emptyOutDir: true, chunkSizeWarningLimit: 1200 },
}));
