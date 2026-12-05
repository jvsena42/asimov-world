/**
 * Conversion between the three dating systems and the single internal time axis `t`
 * (docs/DESIGN.md §4). `t` is a best-fit, AD-equivalent year: it only exists so that
 * every date can sit on one slider. Displayed dates always use the era they belong to.
 */
import type { Chronology, DateRef, Era } from './schemas';

export interface Epochs {
  geEpochAd: number;
  feEpochGe: number;
}

/** AD-equivalent year (`t`) of a date. */
export function toT(date: Pick<DateRef, 'era' | 'year'>, e: Epochs): number {
  switch (date.era) {
    case 'AD':
      return date.year;
    case 'GE':
      return e.geEpochAd + (date.year - 1);
    case 'FE':
      return e.geEpochAd + (e.feEpochGe - 1) + (date.year - 1);
  }
}

/** Which dating system a reader of that time would use. */
export function eraAt(t: number, e: Epochs): Era {
  if (t < e.geEpochAd) return 'AD';
  if (t < toT({ era: 'FE', year: 1 }, e)) return 'GE';
  return 'FE';
}

/** The year number of `t` in a given era. */
export function yearIn(t: number, era: Era, e: Epochs): number {
  switch (era) {
    case 'AD':
      return Math.round(t);
    case 'GE':
      return Math.round(t - e.geEpochAd + 1);
    case 'FE':
      return Math.round(t - toT({ era: 'FE', year: 1 }, e) + 1);
  }
}

export function fromT(t: number, e: Epochs): { era: Era; year: number } {
  const era = eraAt(t, e);
  return { era, year: yearIn(t, era, e) };
}

const ERA_LABEL: Record<Era, string> = { AD: 'A.D.', GE: 'G.E.', FE: 'F.E.' };

export function eraLabel(era: Era): string {
  return ERA_LABEL[era];
}

/** "12,067 G.E.", "c. 498 F.E.", "A.D. 1998" */
export function formatDate(date: Pick<DateRef, 'era' | 'year' | 'approx'>): string {
  const c = date.approx ? 'c. ' : '';
  if (date.era === 'AD') return `${c}${ERA_LABEL.AD} ${date.year}`;
  return `${c}${date.year.toLocaleString('en-US')} ${ERA_LABEL[date.era]}`;
}

export function epochsOf(c: Chronology): Epochs {
  return { geEpochAd: c.geEpochAd, feEpochGe: c.feEpochGe };
}
