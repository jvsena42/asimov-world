import { describe, expect, it } from 'vitest';
// @ts-expect-error -- plain JS module without type declarations
import { lint } from './commitlint.mjs';

const ok = (m: string) => expect(lint(m), m).toEqual([]);
const bad = (m: string) => expect(lint(m).length, m).toBeGreaterThan(0);

describe('commitlint', () => {
  it('accepts valid headers', () => {
    ok('feat: add camera presets');
    ok('fix(galaxy): stop core overflowing the color buffer');
    ok('content(worlds): add Kalgan and Siwenna');
    ok('feat(api)!: drop the old data format');
    ok('docs: explain the chronology\n\nLonger body is fine.');
    ok('chore: bump three.js to 0.188');
  });

  it('lets git-generated messages through', () => {
    ok("Merge branch 'main' into feat/x");
    ok('Merge pull request #1 from someone/branch');
    ok('Revert "feat: add x"');
    ok('fixup! feat: add x');
  });

  it('rejects headers that break the format', () => {
    bad('Add design document');
    bad('feature: add x');
    bad('feat add x');
    bad('feat(Scene): add x');
    bad('feat: ');
    bad('feat: add x.');
    bad('feat: Add x');
    bad('feat: added x');
    bad(`feat: ${'x'.repeat(80)}`);
  });

  it('wants a blank line between header and body', () => {
    bad('feat: add x\nbody straight after the header');
    ok('feat: add x\n# a comment line git strips');
  });

  it('allows acronyms at the start of the summary', () => {
    ok('ci: VR smoke test on pull requests');
  });
});
