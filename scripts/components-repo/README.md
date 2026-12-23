# The public components repository

`github.com/Gildra-Foundation/components` is generated from `packages/atlas-ui`. Nobody edits it by hand.

| Command | What it does |
| --- | --- |
| `npm run components:export -- --out <dir>` | Writes the standalone package: sources, icons, `src/tokens.css`, README, the site, CI |
| `scripts/components-repo/sync.sh --dry-run` | Shows what the next sync would change |
| `scripts/components-repo/sync.sh` | Export, typecheck, build of the site, commit `Sync from Gildra <sha>`, push. Run at the end of a release; does nothing without changes |
| `node scripts/components-repo/refresh-valyro-licences.mjs` | After `valyro:add` / `valyro:update`: renews the list of files that may be published |

**What stays out.** Every ValyroUI Pro file and every component that needs one. `valyro-free-files.json` is an allow list taken
from the public registry; a vendored file that is not on it cannot get into the export. Also game art, site-only tokens,
internal addresses and personal data. The guard at the end of `export.mjs` checks the result and fails the run.

**What changes on the way.** `AtlasMoney` uses our own coin drawings, the breadcrumb JSON-LD takes its address from
`NEXT_PUBLIC_SITE_URL`, the package name becomes `@gildra/components`. The README comes from the part of
`packages/atlas-ui/README.md` between the `export` marks.

**A new component** needs a row in the kit's README and an example `template/gallery/demos/<Name>.tsx`, where `<Name>` is the first
name of the row (`--strict`, which the sync uses, fails without it). `export const wide = true` gives the example a whole line.

**The site** [components.wowarcana.com](https://components.wowarcana.com) is `template/gallery`: a ready HTML page for every
row of the README, the props read from the types, the artwork and its measures from `Gildra-Foundation/asset`. A push to `main`
builds it and publishes it with GitHub Pages; the address is a CNAME to `gildra-foundation.github.io`.
`scripts/assets-repo/sync.sh` starts the same build after new artwork.

**Dependencies of the site** live in `template/package.json`. After a change: export, `npm install` in the export, copy its
`package-lock.json` back to `template/`.
