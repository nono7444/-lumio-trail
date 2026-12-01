// Niveau de muscu qui évolue tout seul : 3 séances de renfo jugées faciles (RE ≤ 6) → niveau au-dessus ;
// 2 séances très dures (RE ≥ 9) → niveau en dessous.
import { STRENGTH_LEVELS } from '../data/exercises.js';

export function initialStrength(profile) {
  return { level: profile?.level === 'performer' ? 1 : profile?.level === 'expert' ? 1 : 0, streak: 0, history: [] };
}

export function strengthOf(state) {
  return state.strength || initialStrength(state.profile);
}

export function updateStrength(st, re, date) {
  const s = { ...st, history: [...(st.history || []), { date, re, level: st.level }].slice(-30) };
  let msg = null;
  if (re <= 6) s.streak = Math.max(0, s.streak) + 1;
  else if (re >= 9) s.streak = Math.min(0, s.streak) - 1;
  else s.streak = 0;
  if (s.streak >= 3 && s.level < 2) { s.level += 1; s.streak = 0; msg = `Muscu : tu passes au niveau ${STRENGTH_LEVELS[s.level]} 💪`; }
  if (s.streak <= -2 && s.level > 0) { s.level -= 1; s.streak = 0; msg = `Muscu : retour au niveau ${STRENGTH_LEVELS[s.level]} pour bien assimiler`; }
  return { strength: s, msg };
}
