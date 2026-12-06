/** Seldon's appearances and the Seldon crises, marked on the chronometer. */
import type { MilestoneInfo } from './atlas';
import type { Gate } from './spoilers';

/** Whether the reader may see what happens at a milestone (its date is never hidden). */
export function milestoneVisible(gate: Gate, m: MilestoneInfo): boolean {
  return m.revealedBy.some(gate);
}

/** What the marker stands for: Seldon speaking, a crisis, or both at once. */
export function milestoneKind(m: MilestoneInfo): 'seldon' | 'crisis' | 'both' {
  if (m.seldon && m.crisis) return 'both';
  return m.seldon ? 'seldon' : 'crisis';
}
