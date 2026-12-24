import { defineConfig } from "vite";

/** The demo: `npm run dev`. */
export default defineConfig({ root: "demo", base: "./", build: { outDir: "../demo-dist", emptyOutDir: true } });
