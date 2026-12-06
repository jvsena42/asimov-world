import { describe, expect, it } from 'vitest';
import { atlas } from '../model/atlas';
import { makeGate } from '../model/spoilers';
import {
  characterScript,
  chunks,
  milestoneScript,
  spokenDate,
  stopScript,
  worldScript,
} from './narrationScript';

const everything = makeGate(atlas, false, {});
const nothingRead = makeGate(atlas, true, {});
const t = atlas.t({ era: 'GE', year: 12067 });

describe('narration scripts', () => {
  it('reads dates in words', () => {
    expect(spokenDate({ era: 'GE', year: 12067 })).toBe('the year 12,067 of the Galactic Era');
    expect(spokenDate({ era: 'FE', year: 498, approx: true })).toBe(
      'about the year 498 of the Foundation Era',
    );
    expect(spokenDate({ era: 'AD', year: 1998 })).toBe('the year 1998 A.D.');
  });

  it('reads a world: its name, its facts and its sun', () => {
    const aurora = atlas.worldById.get('aurora')!;
    const text = worldScript(atlas, everything, aurora, atlas.t({ era: 'AD', year: 3424 }));
    expect(text.startsWith('Aurora.')).toBe(true);
    expect(text).toContain('It circles Tau Ceti, an orange star.');
  });

  it('never reads past the spoiler horizon', () => {
    const trantor = atlas.worldById.get('trantor')!;
    const open = worldScript(atlas, everything, trantor, t);
    const gated = worldScript(atlas, nothingRead, trantor, t);
    expect(open).toContain('Second Foundation');
    expect(gated).not.toContain('Second Foundation');
  });

  it('reads a person and a tour stop', () => {
    const daneel = atlas.characterById.get('daneel-olivaw')!;
    expect(characterScript(atlas, everything, daneel, t)).toMatch(/^R\. Daneel Olivaw\./);
    expect(stopScript({ at: { era: 'GE', year: 12067 }, caption: 'Seldon is tried.' }, 'Trantor')).toBe(
      'Trantor, the year 12,067 of the Galactic Era. Seldon is tried.',
    );
  });

  it('splits long text at sentence ends', () => {
    const text = 'One. Two two. Three three three.';
    expect(chunks(text, 12)).toEqual(['One.', 'Two two.', 'Three three three.']);
    expect(chunks(text, 200)).toEqual([text]);
    expect(chunks('A day is 22.3 hours. It has no moon.', 25)).toEqual([
      'A day is 22.3 hours.',
      'It has no moon.',
    ]);
    for (const c of chunks('A'.repeat(50) + '. ' + 'B'.repeat(50) + '.', 60))
      expect(c.length).toBeLessThanOrEqual(60);
  });

  it('reads a Seldon milestone: his message, then the crisis', () => {
    const m = atlas.milestones.find((x) => x.id === 'first-crisis');
    if (!m) throw new Error('missing');
    const text = milestoneScript(m, 'Terminus');
    expect(text.startsWith('First Seldon crisis. Terminus, the year 50 of the Foundation Era.')).toBe(true);
    expect(text.indexOf("Seldon's message.")).toBeLessThan(text.indexOf('The crisis.'));
  });
});
