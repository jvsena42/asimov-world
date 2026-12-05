import { describe, expect, it } from 'vitest';
import { eraAt, formatDate, fromT, toT, yearIn, type Epochs } from './chronology';

const e: Epochs = { geEpochAd: 10000, feEpochGe: 12068 };

describe('chronology', () => {
  it('converts AD directly', () => {
    expect(toT({ era: 'AD', year: 2015 }, e)).toBe(2015);
  });

  it('places 1 G.E. at the epoch', () => {
    expect(toT({ era: 'GE', year: 1 }, e)).toBe(10000);
    expect(toT({ era: 'GE', year: 12068 }, e)).toBe(10000 + 12067);
  });

  it('places 1 F.E. at its G.E. year', () => {
    expect(toT({ era: 'FE', year: 1 }, e)).toBe(toT({ era: 'GE', year: 12068 }, e));
    expect(toT({ era: 'FE', year: 50 }, e) - toT({ era: 'FE', year: 1 }, e)).toBe(49);
  });

  it('round-trips every era', () => {
    for (const d of [
      { era: 'AD', year: 2052 },
      { era: 'GE', year: 827 },
      { era: 'GE', year: 12020 },
      { era: 'FE', year: 498 },
    ] as const) {
      expect(fromT(toT(d, e), e)).toEqual(d);
    }
  });

  it('chooses the era a contemporary would use', () => {
    expect(eraAt(5000, e)).toBe('AD');
    expect(eraAt(toT({ era: 'GE', year: 12067 }, e), e)).toBe('GE');
    expect(eraAt(toT({ era: 'FE', year: 1 }, e), e)).toBe('FE');
    expect(yearIn(toT({ era: 'FE', year: 310 }, e), 'FE', e)).toBe(310);
  });

  it('formats dates', () => {
    expect(formatDate({ era: 'GE', year: 12067 })).toBe('12,067 G.E.');
    expect(formatDate({ era: 'FE', year: 498, approx: true })).toBe('c. 498 F.E.');
    expect(formatDate({ era: 'AD', year: 11129 })).toBe('A.D. 11129');
  });
});
