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

// Un seul circuit : fiches du livre et force kettlebell mélangées (une fiche, un exercice KB, etc.)
const KB_BY_LEVEL = [['goblet', 'swing'], ['goblet', 'rdl1', 'swing'], ['goblet', 'rdl1', 'fente', 'swing', 'mollets']];
const NO_KB = [['fente', 'mollets'], ['fente', 'stepUpKB', 'mollets'], ['fente', 'stepUpKB', 'mollets']];
export function mixedCircuit(s, profile, level = 0) {
  const book = s.fiches || [];
  if (s.adapted) return book.map((id) => ({ id, src: 'livre' }));
  const hasKb = Number(profile?.kb) > 0;
  // Séance muscu kettlebell : les exercices KB d'abord, le gainage du livre à la fin
  if (s.kbFocus) {
    const list = hasKb ? s.kbFocus.kb : s.kbFocus.noKb;
    return [...list.map((id) => ({ id, src: hasKb ? 'kb' : 'force' })), ...book.map((id) => ({ id, src: 'livre' }))];
  }
  if (!s.force?.length) return book.map((id) => ({ id, src: 'livre' }));
  const kb = (hasKb ? KB_BY_LEVEL : NO_KB)[Math.max(0, Math.min(2, level))];
  const out = [];
  for (let i = 0; i < Math.max(book.length, kb.length); i++) {
    if (book[i]) out.push({ id: book[i], src: 'livre' });
    if (kb[i]) out.push({ id: kb[i], src: hasKb ? 'kb' : 'force' });
  }
  return out;
}
