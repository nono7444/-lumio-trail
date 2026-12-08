// Autres sports récurrents (ex. foot loisir le lundi soir) : ajoutés chaque semaine au planning
// et comptés dans la charge, pour que le plan de course en tienne compte.
import { addDays, daysBetween, dow, monday, today } from './plan.js';

export const SPORT_PRESETS = [
  { name: 'Foot loisir', minutes: 90, re: '7-8', emoji: '⚽' },
  { name: 'Vélo', minutes: 60, re: '4-5', emoji: '🚴' },
  { name: 'Natation', minutes: 45, re: '5-6', emoji: '🏊' },
  { name: 'Basket', minutes: 90, re: '7-8', emoji: '🏀' },
  { name: 'Tennis / padel', minutes: 75, re: '6-7', emoji: '🎾' },
  { name: 'Salle de muscu', minutes: 60, re: '6-7', emoji: '🏋️' },
  { name: 'Yoga / mobilité', minutes: 45, re: '3-4', emoji: '🧘' },
  { name: 'Randonnée', minutes: 150, re: '4-5', emoji: '🥾' },
];
export const INTENSITIES = [
  { value: '3-4', label: 'Léger' },
  { value: '5-6', label: 'Moyen' },
  { value: '7-8', label: 'Intense' },
];

const reMid = (re) => { const [a, b] = String(re || '5').split('-').map(Number); return b ? (a + b) / 2 : a; };
export const isIntenseSport = (sp) => reMid(sp.re) >= 6.5;

// Jours (0 = lundi) occupés par un sport intense : le plan évite d'y mettre une séance dure,
// ni la veille, ni le lendemain.
export const busyDays = (profile) => (profile?.otherSports || []).filter(isIntenseSport).map((x) => Number(x.day));

export function sportSession(sp, date) {
  const preset = SPORT_PRESETS.find((p) => p.name === sp.name);
  return {
    id: `o-${sp.id}-${date}`,
    code: 'O',
    sport: sp.id,
    title: `${preset?.emoji || '🏅'} ${sp.name}`,
    contenu: `${sp.name}${sp.when ? ` (${sp.when})` : ''} — séance récurrente, comptée dans ta charge de la semaine.`,
    detail: null,
    re: sp.re,
    minutes: Number(sp.minutes) || 60,
    date,
    week: null,
    planWeek: null,
    bloc: null,
    done: false,
    fiches: null,
    force: null,
    recurring: true,
  };
}

// Remplace les séances « autre sport » à venir par celles des réglages actuels
export function applyOtherSports(sessions, profile, from = today()) {
  const list = profile?.otherSports || [];
  const keep = (sessions || []).filter((s) => s.code !== 'O' || !s.recurring || s.done || s.date < from);
  const last = keep.reduce((m, s) => (s.date > m ? s.date : m), from);
  const horizon = daysBetween(from, last) < 56 ? addDays(from, 56) : last;
  const out = [...keep];
  const ids = new Set(keep.map((s) => s.id));
  for (const sp of list) {
    let d = addDays(monday(from), Number(sp.day));
    if (d < from) d = addDays(d, 7);
    for (; d <= horizon; d = addDays(d, 7)) {
      const s = sportSession(sp, d);
      if (!ids.has(s.id)) out.push(s);
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

export const dayOf = (date) => dow(date);
