// Decides which place is on screen and when the player may act. Pure state
// machine, so transitions can be tested without a renderer.
import type { PlaceId } from './places';

export interface Stage {
  place: PlaceId;
  /** Where the player came from, which picks the arrival point. */
  from: PlaceId | null;
  /**
   * loading: covered, waiting for the place's model. intro: opening shot, can be
   * skipped. exploring: the player is in control. leaving: the cover is closing.
   */
  phase: 'loading' | 'intro' | 'exploring' | 'leaving';
  to: PlaceId | null;
  /** The opening shot plays once per visit. */
  introPending: boolean;
}

export type StageEvent = { type: 'travel'; to: PlaceId } | { type: 'covered' } | { type: 'ready' } | { type: 'introDone' };

export const openingStage = (place: PlaceId, intro: boolean): Stage => ({ place, from: null, phase: 'loading', to: null, introPending: intro });

export function direct(s: Stage, e: StageEvent): Stage {
  switch (e.type) {
    case 'travel':
      // Ignored while a transition is running, so a double tap cannot skip a place.
      return (s.phase === 'exploring' || s.phase === 'intro') && e.to !== s.place ? { ...s, phase: 'leaving', to: e.to, introPending: false } : s;
    case 'covered':
      return s.phase === 'leaving' && s.to ? { ...s, place: s.to, from: s.place, to: null, phase: 'loading' } : s;
    case 'ready':
      return s.phase === 'loading' ? { ...s, phase: s.introPending ? 'intro' : 'exploring', introPending: false } : s;
    case 'introDone':
      return s.phase === 'intro' ? { ...s, phase: 'exploring' } : s;
  }
}
