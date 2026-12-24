// `node --test` for the sources as they are: extensionless relative imports (./file → ./file.ts).
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, next) {
    return next(/^\.\.?\//.test(specifier) && !/\.[a-z]+$/.test(specifier) ? `${specifier}.ts` : specifier, context);
  },
});
