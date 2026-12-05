import { describe, expect, it } from 'vitest';
import { atlas } from '../model/atlas';
import { buildLlmsFull } from './llmsFull';

describe('llms-full.txt', () => {
  const text = buildLlmsFull(atlas, 'https://galacticatlas.space/');

  it('covers every book, world and character', () => {
    for (const b of atlas.books) expect(text, b.id).toContain(`### ${b.title} (`);
    for (const w of atlas.worlds) expect(text, w.id).toContain(`### ${w.name}`);
    for (const c of atlas.characters) expect(text, c.id).toContain(`### ${c.name} (`);
  });

  it('names the part that reveals each fact', () => {
    expect(text).toContain('[Foundation, "The Psychohistorians"');
  });

  it('starts with the title and summary llmstxt.org expects', () => {
    expect(text.split('\n')[0]).toMatch(/^# /);
    expect(text).toMatch(/\n> /);
  });
});
