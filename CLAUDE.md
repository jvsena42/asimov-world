# Notes for Claude

Follow [CONTRIBUTING.md](CONTRIBUTING.md); it is the source of truth for code and git rules.
The design is in [docs/DESIGN.md](docs/DESIGN.md).

Essentials:

- Run `npm run check` before every commit. Don't commit if it fails.
- Conventional Commit messages (`feat(scene): …`, `content(worlds): …`). Small, focused commits.
- Work on a `claude/<topic>` branch. Never push to `main`; never force-push a shared branch.
- Look at visual changes in a real browser (desktop and mobile width) before calling them done.
- All book-related text must be original: never reproduce Asimov's text or covers.
- When a decision changes, update `docs/DESIGN.md` in the same change.
- Pull requests: when work on a branch is ready, open a PR into `main` and **squash-merge it as soon as
  CI is green** (standing instruction from the repo owner). Never merge with failing or pending checks;
  fix failures first.
