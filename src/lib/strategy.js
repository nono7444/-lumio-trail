// Stratégie de course : temps visé → allure tous les 100 m selon la pente, la fatigue et les ravitos.
//
// Coût de la pente :
//  - en montée, coût énergétique de la course en pente (Minetti et al., J Appl Physiol 2002), rapporté au plat ;
//  - en descente, courbe empirique trail : un peu plus vite que le plat jusqu'à -10 %,
//    puis de plus en plus lent quand ça devient raide et technique (freinage, appuis) ;
//  - un réglage « descendeur » ajuste la descente (à l'aise / moyen / prudent).
// Fatigue : l'allure se dégrade avec le temps de course, d'autant plus que l'effort est long.
// Arrêts : temps passé aux ravitos, retiré du temps de mouvement.
import { climbOf } from './gpx.js';

const minetti = (g) => 155.4 * g ** 5 - 30.4 * g ** 4 - 43.3 * g ** 3 + 46.3 * g ** 2 + 19.5 * g + 3.6;
const DESC = { alaise: 0.9, moyen: 1, prudent: 1.15 };

export function gradeCost(g, descent = 'moyen') {
  const x = Math.max(-0.45, Math.min(0.45, g));
  if (x >= 0) return minetti(x) / 3.6;
  const a = -x;
  const base = a <= 0.1 ? 1 - 1.5 * a : 0.85 + 2 * (a - 0.1);
  return base * (DESC[descent] || 1);
}

export const fadeFor = (hours) => 0.02 * Math.max(0.5, hours) ** 0.6; // +4 % à 3 h, +11 % à 17 h, +15 % à 30 h

// Estimation réaliste à partir de la VMA (km-effort = km + D+/100)
const LEVEL_K = { initie: -0.05, expert: 0, performer: 0.04 };
export function predictHours({ km, dplus, vma, level, fallback }) {
  const kme = (Number(km) || 0) + (Number(dplus) || 0) / 100;
  if (!vma) return fallback || kme / 6;
  let t = kme / (vma * 0.6);
  for (let i = 0; i < 30; i++) {
    const k = Math.max(0.35, 0.72 - 0.06 * Math.log(Math.max(0.5, t)) + (LEVEL_K[level] || 0));
    t = kme / (vma * k);
  }
  return t;
}

export function defaultStopMin(hours, nCheckpoints) {
  const per = hours < 4 ? 0.5 : hours < 10 ? 3 : hours < 20 ? 6 : 10;
  return Math.round(per * nCheckpoints);
}

// Besoins par heure selon la durée, le niveau, la température et le poids
export function needsPerHour({ hours, level, temp = 15, weight = 70 }) {
  let carbs = hours < 1 ? 0 : hours < 2.5 ? 45 : { initie: 60, expert: 70, performer: 80 }[level] || 65;
  if (hours > 20) carbs = Math.min(carbs, 70); // sur les très longs efforts, l'estomac tient mieux un peu moins
  const t = Number(temp);
  let water = t < 10 ? 400 : t < 18 ? 500 : t < 24 ? 650 : t < 30 ? 800 : 900;
  water = Math.round((water * Math.sqrt((Number(weight) || 70) / 70)) / 50) * 50;
  const sodium = t < 18 ? 400 : t < 26 ? 600 : 800;
  return { carbs, water, sodium };
}

export function buildStrategy({ prof, targetMin, start = '07:00', checkpoints = [], stopMin = 0, descent = 'moyen', level, temp, weight }) {
  const { ele, step } = prof;
  const n = ele.length - 1;
  const totalMin = Math.max(10, Number(targetMin) || 60);
  const moving = Math.max(5, totalMin - stopMin) * 60;
  const hours = totalMin / 60;
  const fade = fadeFor(hours);
  const cost = [];
  for (let i = 0; i < n; i++) cost.push(gradeCost((ele[i + 1] - ele[i]) / step, descent));
  // Répartition du temps (3 passes : la fatigue dépend de l'endroit où l'on se trouve dans le temps)
  let tFrac = cost.map((_, i) => i / n);
  let sec = [];
  for (let pass = 0; pass < 3; pass++) {
    const w = cost.map((c, i) => c * (1 + fade * tFrac[i]));
    const k = moving / w.reduce((a, b) => a + b, 0);
    sec = w.map((x) => x * k);
    let acc = 0;
    tFrac = sec.map((s) => { const f = (acc + s / 2) / moving; acc += s; return f; });
  }
  const kFlat = moving / cost.reduce((a, c, i) => a + c * (1 + fade * tFrac[i]), 0); // s / 100 m sur le plat, sans fatigue

  // Points de passage (départ et arrivée compris) et temps d'arrêt réparti sur les ravitos
  const totalKm = (n * step) / 1000;
  const cps = [{ km: 0, name: 'Départ' }, ...checkpoints.filter((c) => c.km > 0.2 && c.km < totalKm - 0.2).sort((a, b) => a.km - b.km), { km: Math.round(totalKm * 10) / 10, name: 'Arrivée' }];
  const stopEach = cps.length > 2 ? (stopMin * 60) / (cps.length - 2) : 0;
  const [h0, m0] = String(start).split(':').map(Number);
  const startSec = ((h0 || 0) * 60 + (m0 || 0)) * 60;
  const idxOf = (km) => Math.min(n, Math.round((km * 1000) / step));
  const cum = [0];
  for (let i = 0; i < n; i++) cum.push(cum[i] + sec[i]);
  const cpIdx = cps.map((c) => idxOf(c.km));
  // Temps total au point i (arrêts des ravitos déjà passés inclus)
  const at = (i) => cum[i] + stopEach * cpIdx.slice(1, -1).filter((x) => x < i).length;

  // Lignes km par km
  const kmRows = [];
  const per = Math.round(1000 / step);
  for (let a = 0; a < n; a += per) {
    const b = Math.min(n, a + per);
    const dist = ((b - a) * step) / 1000;
    const t = cum[b] - cum[a];
    const c = climbOf(ele, a, b);
    const g = (ele[b] - ele[a]) / ((b - a) * step);
    kmRows.push({ km: Math.round((b * step) / 100) / 10, dist, sec: t, pace: t / dist, up: c.up, down: c.down, grade: g, ele: ele[b], cum: at(b) });
  }

  // Segments entre points de passage, avec nutrition
  const needs = needsPerHour({ hours, level, temp, weight });
  const segs = cps.map((cp, i) => {
    const idx = cpIdx[i];
    const arrive = i === 0 ? 0 : cum[idx] + stopEach * (i - 1);
    const row = { ...cp, idx, arrive, clock: startSec + arrive, ele: ele[idx] };
    if (i > 0) {
      const a = cpIdx[i - 1];
      const dur = cum[idx] - cum[a];
      const c = climbOf(ele, a, idx);
      const h = dur / 3600;
      row.leg = {
        km: Math.round((cp.km - cps[i - 1].km) * 10) / 10, sec: dur, up: c.up, down: c.down,
        carbs: Math.round(needs.carbs * h), water: Math.round((needs.water * h) / 50) * 50, sodium: Math.round(needs.sodium * h),
      };
      row.leg.flasks = Math.max(1, Math.ceil(row.leg.water / 500));
      row.leg.gels = Math.round(row.leg.carbs / 25);
    }
    return row;
  });

  // Allures types par pente, au milieu de la course
  const mid = 1 + fade * 0.5;
  const bands = [
    { label: 'Plat', g: 0 }, { label: 'Montée 5 %', g: 0.05 }, { label: 'Montée 10 %', g: 0.1 }, { label: 'Montée 20 %', g: 0.2 }, { label: 'Montée 30 %', g: 0.3 },
    { label: 'Descente 5 %', g: -0.05 }, { label: 'Descente 15 %', g: -0.15 }, { label: 'Descente 25 %', g: -0.25 },
  ].map((x) => {
    const pace = kFlat * 10 * gradeCost(x.g, descent) * mid;
    return { ...x, pace, vert: x.g > 0.08 ? Math.round((x.g * 1000 * 3600) / pace) : null };
  });

  const climb = climbOf(ele);
  return {
    totalMin, moving: moving / 60, stopMin, hours, fade, km: totalKm, up: climb.up, down: climb.down,
    flatPace: kFlat * 10, avgPace: (moving / totalKm), kmRows, segs, bands, needs,
    totals: { carbs: Math.round(needs.carbs * hours), water: Math.round(needs.water * hours / 100) / 10, sodium: Math.round(needs.sodium * hours) },
  };
}

export const fmtPace = (s) => (Number.isFinite(s) && s > 0 ? `${Math.floor(s / 60)}'${String(Math.round(s % 60)).padStart(2, '0')}` : '—');
export const fmtDur = (s, sec = false) => {
  const t = Math.max(0, Math.round(s));
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), x = t % 60;
  return sec ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${h}h${String(m).padStart(2, '0')}`;
};
export const fmtClock = (s) => { const t = ((Math.round(s / 60) % 1440) + 1440) % 1440; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
