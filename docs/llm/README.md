# Reading map — which document for which task

`CLAUDE.md` and `AGENTS.md` are already in context. Read nothing else "to get oriented": find the
file with `grep -rn` / `Grep`, then read ranges (`grep -n '^#' FILE`, then `sed -n 'A,Bp' FILE`).

| Task type | Read (only the relevant sections) | Skip |
| --- | --- | --- |
| UI / visual / CSS | `docs/design/reference/README.md` (rules and numbers, first), `packages/atlas-ui/README.md` (components, page example), `design.md`, `docs/llm/atlas-theme.md` (recipes), `apps/web/components/blocks/README.md`; navigation: `docs/llm/navigation-redesign.md`; theme/transitions: `docs/llm/site-theme.md` (it is a 20 KB log — headings first) | `docs/archive/**` (the painted atlas is retired) |
| Any frontend code | `docs/llm/frontend.md` (map of the site, one way for each job, `npm run verify`) | — |
| New block / page / game | `apps/web/components/blocks/README.md` | design docs unless visual |
| Valyro components | `docs/llm/valyro-cli.md` | — |
| Backend / API / DB | `docs/architecture.md`, `docs/backend-domains.md`, `docs/catalog-*.md` for the touched domain | all design docs |
| Deploy / release | `docs/deploy-ovh.md`, `docs/pre-release-checklist.md`, latest section of `HANDOFF.md`, tail of `docs/releases.md` (`sed -n '1,60p'`) | everything else |
| Auction / gear / talents | the matching `docs/auction-*.md` / `docs/gear-farm-planner.md` plan + its `docs/reports/*` | other plans |

`HANDOFF.md` holds only the latest verified release; older sections are archived in `docs/reports/`.
`docs/archive/` is history — never a source of current rules.
