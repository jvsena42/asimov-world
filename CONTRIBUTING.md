# Contributing to Asimov World

These rules apply to every change, whether a person or an AI agent wrote it.
The design lives in [docs/DESIGN.md](docs/DESIGN.md); read the relevant section before changing a feature.

## Quick start

```bash
npm ci          # install exactly what the lockfile says
npm run dev     # local dev server
npm run check   # everything CI runs: lint (Prettier + ESLint), typecheck, tests, build
npm run lint:fix  # auto-fix formatting and lint problems
```

`npm install` / `npm ci` also enables a `commit-msg` git hook (`.githooks/`) that rejects commit
messages that don't follow [Conventional Commits](#commits).

Node 22 or newer.

## Definition of done

A change is ready to merge when:

1. `npm run check` passes locally and in CI.
2. New logic has unit tests (see [Testing](#testing)).
3. Visual changes have been looked at in a browser, at desktop **and** mobile widths, and a screenshot is in the pull request.
4. `docs/DESIGN.md` is updated if the change alters a design decision.
5. The pull request description says what changed and why.

---

## Git

### Branches

- `main` is always deployable: every push to it is published to GitHub Pages.
  **Never push directly to `main`**; changes reach it only through pull requests.
- Work on a short-lived branch named by type and topic:
  `feat/chronometer`, `fix/label-overlap`, `docs/chronology-notes`, `chore/deps`.
  Branches created by Claude sessions use `claude/<topic>`.
- One topic per branch. If you find an unrelated problem, note it in an issue or a separate branch.
- Delete the branch after it is merged.

### Commits

We use [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<optional scope>): <summary in the imperative, ≤ 72 chars>

<optional body: why the change was made, not a line-by-line of what>
```

| Type       | Use for                                      |
| ---------- | -------------------------------------------- |
| `feat`     | a user-visible feature                       |
| `fix`      | a bug fix                                    |
| `docs`     | documentation only                           |
| `content`  | books, worlds, characters, encyclopedia text |
| `style`    | visual/theme changes with no behavior change |
| `refactor` | code change with no behavior change          |
| `test`     | adding or fixing tests                       |
| `perf`     | performance                                  |
| `chore`    | tooling, dependencies, config                |
| `ci`       | GitHub Actions workflows                     |

Examples: `feat(scene): add camera presets`, `content(worlds): add Kalgan and Siwenna`,
`fix(galaxy): stop core overflowing the color buffer`.

Rules:

- **Small, focused commits.** Each commit builds and passes tests on its own.
- Write the subject in the imperative ("add", not "added"), no trailing period.
- Never commit build output (`dist/`), `node_modules/`, secrets, `.env` files, or editor settings.
- Always commit `package-lock.json` together with `package.json` changes.
- **No force-pushes** to `main` or to a branch someone else is working on. On your own branch,
  `git push --force-with-lease` is fine before review starts.
- Don't rewrite history that has been reviewed; add follow-up commits instead.

### Pull requests

- Open a PR into `main`. Keep it reviewable: aim for under ~400 changed lines excluding data files.
- The **PR title must be a Conventional Commit** (`feat(scene): add camera presets`): it becomes the
  squash-commit message on `main`. CI checks the title and every commit in the PR.
- Turn on **auto-merge (squash)** when you open the PR; it merges by itself once every required check passes.
- **Squash-merge** only, so `main` reads as one entry per change. The branch is deleted after merging.
- Visual changes include before/after screenshots.

### Releases

Each milestone from the design doc (M1, M2, …) is tagged when it lands on `main`: `v0.1.0` for M1,
`v0.2.0` for M2, and so on. Patch versions for fixes in between.

---

## Code

### General

- **TypeScript strict mode.** No `any`; use `unknown` and narrow it. No non-null assertions (`!`)
  unless a comment explains why the value can't be null.
- Prefer pure functions. Put logic in plain `.ts` modules and keep components thin.
- Name things for what they mean in the domain (`revealedBy`, `positionConfidence`), not how they're stored.
- Comments explain **why**, not what. Every module starts with a short doc comment if its purpose isn't obvious.
- No dead code or commented-out blocks; git remembers.
- No new dependency without a reason in the PR description. Prefer what is already installed.

### Project layout

| Folder       | Holds                                                        |
| ------------ | ------------------------------------------------------------ |
| `src/scene/` | 3D: React Three Fiber components and the pure math they use  |
| `src/ui/`    | DOM panels and controls                                      |
| `src/state/` | Zustand store and hooks; the single source of app state      |
| `src/model/` | Domain logic: schemas, chronology, spoiler rules (from M2)   |
| `src/agent/` | WebMCP tools that let AI agents in the browser use the atlas |
| `src/theme/` | Design tokens (`tokens.ts`) and global CSS                   |
| `data/`      | Content as JSON, validated by schemas (from M2)              |
| `docs/`      | Design and research notes                                    |

### React and three.js

- Components read state through Zustand selectors (`useAtlas((s) => s.x)`), never the whole store.
- **Nothing allocates inside `useFrame`.** Reuse vectors and colors; mutate refs, not state.
- Build geometry once (`useMemo`) and keep generators deterministic (seeded) so tests and screenshots are stable.
- Anything shown in the 3D scene is drawn **in the scene** (e.g. drei `Text`), not as DOM overlays,
  so it works in VR (version 2).
- No network requests to third parties at runtime: fonts and assets are bundled locally.

### Styling

- Colors, fonts, spacing and radii come from `src/theme/tokens.ts` (as CSS variables in CSS).
  **TypeScript never hard-codes a color**; use `palette`.
- In CSS, the only literal colors allowed are shading stops for bevels, glass and glows that are
  darker or lighter shades of a token color. Never introduce a new hue outside `tokens.ts`.
- BEM-style class names: `block__element`, `is-state`.
- Effects (glow, grain, scanlines, animation) must respect the "Glow & grain" switch and
  `prefers-reduced-motion`.

### Accessibility

- Every control is reachable and usable with the keyboard, with a visible focus ring.
- Use real elements (`button`, `label`, `input`) and ARIA only where HTML can't express it.
- Text contrast meets WCAG AA. Never carry meaning by color alone.

### Content

- **All text is original.** Never paste text from the books, book covers, or other sites.
  Very short quotations only where commentary needs them, attributed.
- Canon is Asimov's own books (see `docs/DESIGN.md` §2). Mark anything inferred or speculative as such.
- Every content item carries a `revealedBy` reference to the book part that reveals it (from M4),
  even though the spoiler horizon is off by default.
- Dates are stored in the source's own system (AD / G.E. / F.E.) with a note when disputed.

### Testing

- Unit tests (Vitest) sit next to the code: `thing.ts` → `thing.test.ts`.
- Required for: domain logic, generators, chronology conversion, spoiler rules, data integrity.
- Test behavior, not implementation details. A bug fix comes with a test that would have caught it.

## CI/CD

Every pull request runs these checks. All are **required** by branch protection on `main`:

| Check                  | Workflow                                     | What it does                                |
| ---------------------- | -------------------------------------------- | ------------------------------------------- |
| `Lint`                 | `.github/workflows/ci.yml`                   | Prettier formatting + ESLint, zero warnings |
| `Typecheck`            | `.github/workflows/ci.yml`                   | `tsc` in strict mode                        |
| `Test`                 | `.github/workflows/ci.yml`                   | Vitest unit tests                           |
| `Build`                | `.github/workflows/ci.yml`                   | production build                            |
| `Conventional commits` | `.github/workflows/conventional-commits.yml` | PR title and every commit follow the format |

`main` is protected: changes arrive only through pull requests with all checks green; no force-pushes
or deletion.

- **Deploy** (`.github/workflows/deploy.yml`) runs the same checks on every push to `main` and, if they
  pass, publishes `dist/` to GitHub Pages. It can also be run by hand from the Actions tab.
