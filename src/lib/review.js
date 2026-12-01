// Bilan de fin de semaine : séances faites, volume réel (montre), ressenti, débriefs, et ce qui arrive la semaine suivante.
import { addDays, loadOf, monday, weekOf } from './plan.js';

const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);

export function weekReview(state, mon, activities = []) {
  const sessions = state.sessions || [];
  const wk = weekOf(sessions, mon).filter((s) => s.code !== 'C' || s.done);
  const done = wk.filter((s) => s.done);
  const missed = wk.filter((s) => !s.done);
  const end = addDays(mon, 6);
  const acts = activities.filter((a) => a.date >= mon && a.date <= end);
  const run = acts.filter((a) => /run|trail|hike|walk/i.test(a.type || ''));
  const km = run.reduce((n, a) => n + (a.distanceKm || 0), 0);
  const dplus = run.reduce((n, a) => n + (a.dplus || 0), 0);
  const min = acts.reduce((n, a) => n + (a.movingMin || 0), 0) || done.reduce((n, s) => n + (s.minutes || 0), 0);
  const plannedMin = wk.reduce((n, s) => n + (s.minutes || 0), 0);
  const re = avg(done.map((s) => s.feedback?.re).filter(Boolean));
  const pains = done.map((s) => s.feedback?.pain || 0).filter((p) => p > 3);
  const grades = done.map((s) => s.analysis?.note).filter(Boolean);
  const keyMissed = missed.filter((s) => ['I', 'S', 'L'].includes(s.code));
  const next = weekOf(sessions, addDays(mon, 7));
  const loadNow = done.reduce((n, s) => n + loadOf(s), 0);
  const loadNext = next.reduce((n, s) => n + loadOf(s), 0);
  const rate = wk.length ? done.length / wk.length : 0;

  const points = [];
  const tips = [];
  if (!wk.length) points.push('Pas de séance prévue cette semaine.');
  else if (rate >= 0.99) points.push(`Semaine complète : ${done.length}/${wk.length} séances 💪`);
  else if (rate >= 0.6) points.push(`${done.length}/${wk.length} séances faites, c’est solide.`);
  else points.push(`${done.length}/${wk.length} séances faites : semaine compliquée.`);
  if (keyMissed.length) tips.push(`Séance clé manquée (${keyMissed.map((s) => s.title).join(', ')}) : ne la rattrape pas en la collant à la suivante, reprends simplement le plan.`);
  if (re != null) {
    if (re >= 8) { points.push(`Ressenti moyen élevé (RE ${re.toFixed(1)}).`); tips.push('Fatigue qui monte : soigne le sommeil, garde les footings vraiment faciles.'); }
    else points.push(`Ressenti moyen RE ${re.toFixed(1)} : bonne maîtrise.`);
  }
  if (pains.length) tips.push(`Douleur signalée (${Math.max(...pains)}/10) : déclare-la dans « J’ai mal » pour adapter les prochains jours.`);
  if (grades.length) points.push(`Débriefs : ${avg(grades).toFixed(1)}/5 de moyenne sur ${grades.length} séance${grades.length > 1 ? 's' : ''}.`);
  if (loadNow && loadNext) {
    const r = loadNext / loadNow;
    if (r > 1.25) tips.push('La semaine prochaine est plus chargée : arrive reposé, pas d’extra.');
    else if (r < 0.8) tips.push('Semaine prochaine plus légère : c’est là que tu assimiles, ne rajoute rien.');
  }
  const keyNext = next.filter((s) => ['I', 'S', 'L', 'C'].includes(s.code)).map((s) => s.title);
  if (!tips.length) tips.push('Continue comme ça : régularité avant intensité.');
  const score = !wk.length ? null : Math.max(1, Math.min(5, Math.round(rate * 4 + (re && re <= 7 ? 1 : 0) - (pains.length ? 1 : 0))));
  return { mon, wk, done, missed, km, dplus, min, plannedMin, re, score, points, tips, keyNext, acts: acts.length };
}

// Le bilan s'affiche le dimanche (semaine en cours) et du lundi au mercredi (semaine passée)
export function reviewWeek(t) {
  const d = (new Date(`${t}T12:00:00`).getDay() + 6) % 7;
  if (d === 6) return monday(t);
  if (d <= 2) return addDays(monday(t), -7);
  return null;
}
