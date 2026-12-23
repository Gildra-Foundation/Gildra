# @gildra/components

React components for game tools and guides: dense, flat, readable, without empty space. The kit behind
[wowarcana.com](https://wowarcana.com), as source TypeScript and CSS modules on design tokens.

This repository is generated from the Gildra monorepo. Changes made here are overwritten by the next sync: open an issue, or a
pull request that we carry over.

## Look at it

**[components.wowarcana.com](https://components.wowarcana.com)**: every component at work with its code and props, the icons, the
colours and all painted frames.

```bash
npm install
npm run dev        # the same site on your machine; brings the artwork from Gildra-Foundation/asset
npm run typecheck && npm run build
```

## Use it

The package ships source, so the app compiles it. In Next.js:

```bash
npm install github:Gildra-Foundation/components clsx lucide-react
```

```ts
// next.config.ts
export default { transpilePackages: ["@gildra/components"] };
```

```tsx
// app/layout.tsx
import "@gildra/components/tokens.css";
import { AtlasValyroScope } from "@gildra/components/AtlasValyroScope";
import { atlasBridgeClassName, atlasRootAttributes } from "@gildra/components/atlasRoot";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={atlasBridgeClassName} {...atlasRootAttributes}>
      <body><AtlasValyroScope root className="gildra-atlas">{children}</AtlasValyroScope></body>
    </html>
  );
}
```

- **Colours and sizes:** override a token on `:root`, for example `--atlas-accent`.
- **Fonts:** define `--font-atlas-display` (headings) and `--font-ui` (text).
- **Breadcrumb JSON-LD:** set `NEXT_PUBLIC_SITE_URL` to your address.
- **Coins of `AtlasMoney`:** copy `gallery/public/coins` into your `public/coins`, or pass your own folder as `coins`.
- **Other bundlers:** alias `next/link`, `next/image` and `next/dynamic`, as `vite.config.ts` does for the site.

<!-- guide -->

## Licence

[MIT](LICENSE). Third-party parts: [THIRD_PARTY.md](THIRD_PARTY.md).
