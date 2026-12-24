import { defineConfig } from "vite";

/** The package: one module, `dist/farsight.js`. */
export default defineConfig({
  publicDir: false,
  build: { target: "es2022", minify: false, lib: { entry: "src/index.ts", formats: ["es"], fileName: "farsight" } },
});
