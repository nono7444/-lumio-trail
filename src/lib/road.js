// Plans route personnalisés : 10 km et marathon, calés sur un temps visé.
//
// Ce qui guide le plan (études) :
// • Allures : méthode VDOT de Daniels — la « capacité » qui correspond à ton temps visé donne les
//   allures facile (E), marathon (M), seuil (T), VMA (I).
// • Répartition polarisée ~80/20 : environ 80 % du temps en facile, 2 séances dures par semaine
//   au maximum (Seiler ; Stöggl & Sperlich 2014-2015).
// • Le volume hebdomadaire et la sortie longue sont les meilleurs prédicteurs du temps au marathon
//   (méta-analyse Doherty et al. 2020 ; Fokkema et al. 2020) : on les monte progressivement,
//   avec une semaine allégée toutes les 4 semaines.
// • Affûtage : 2 semaines (10 km : ~10 jours), volume réduit de 40-60 % en gardant l'intensité et
//   la fréquence (méta-analyse Bosquet et al. 2007).
// • Renfo : force lourde + pliométrie améliorent l'économie de course (Llanos-Lagos et al. 2024).
import { CODES } from '../data/knowledge.js';
import { FORCE_SESSION } from '../data/exercises.js';
import { addDays, daysBetween, monday, placeWeek, today } from './plan.js';
import { busyDays } from './otherSports.js';

export const ROAD = {
  route10: { label: '10 km route', km: 10, weeks: 10, longCap: [75, 90, 100], longStart: [50, 60, 70] },
  marathon: { label: 'Marathon', km: 42.195, weeks: 16, longCap: [150, 165, 180], longStart: [70, 85, 95] },
};

// ——— Daniels / VDOT ———
const vo2 = (v) => -4.6 + 0.182258 * v + 0.000104 * v * v; // v en m/min
const pct = (t) => 0.8 + 0.1894393 * Math.exp(-0.012778 * t) + 0.2989558 * Math.exp(-0.1932605 * t); // t en min
export const vdotOf = (km, sec) => { const t = sec / 60; return vo2((km * 1000) / t) / pct(t); };
const speedFor = (o2) => (-0.182258 + Math.sqrt(0.182258 ** 2 + 4 * 0.000104 * (4.6 + o2))) / (2 * 0.000104); // m/min
export function predictSeconds(vdot, km) {
  let lo = 60;
  let hi = 60 * 600;
  for (let k = 0; k < 60; k++) {
    const mid = (lo + hi) / 2;
    if (vdotOf(km, mid) > vdot) lo = mid; else hi = mid;
  }
  return Math.round((lo + hi) / 2);
}
// VMA (km/h) → VDOT approché (la VMA correspond à ~100 % de VO2max)
export const vdotFromVma = (vma) => (vma ? vo2((vma * 1000) / 60) : null);

export const fmtPace = (secPerKm) => { const s = Math.round(secPerKm); return `${Math.floor(s / 60)}'${String(s % 60).padStart(2, '0')}`; };
const paceAt = (vdot, frac) => 60000 / speedFor(vdot * frac); // s/km
export const fmtTime = (sec) => { const h = Math.floor(sec / 3600); const m = Math.floor((sec % 3600) / 60); const s = Math.round(sec % 60); return h ? `${h}h${String(m).padStart(2, '0')}` : `${m}'${String(s).padStart(2, '0')}`; };
export const parseTime = (txt) => {
  const p = String(txt || '').trim().split(/[:h'’"\s]+/).filter(Boolean).map(Number);
  if (!p.length || p.some(Number.isNaN)) return null;
  if (p.length === 3) return p[0] * 3600 + p[1] * 60 + p[2];
  if (p.length === 2) return p[0] >= 10 || String(txt).includes('h') ? p[0] * 3600 + p[1] * 60 : p[0] * 60 + p[1];
  return p[0] * 60;
};

// Allures d'entraînement pour un objectif
export function roadPaces(kind, targetSec) {
  const km = ROAD[kind].km;
  const vdot = vdotOf(km, targetSec);
  const race = targetSec / km;
  return {
    vdot,
    race: fmtPace(race),
    easy: `${fmtPace(paceAt(vdot, 0.7))} à ${fmtPace(paceAt(vdot, 0.62))}`,
    marathon: fmtPace(kind === 'marathon' ? race : predictSeconds(vdot, 42.195) / 42.195),
    threshold: fmtPace(paceAt(vdot, 0.88)),
    interval: fmtPace(paceAt(vdot, 0.975)),
    recovery: fmtPace(paceAt(vdot, 0.6)),
  };
}

// Faisabilité du temps visé d'après ta VMA (test 6 min)
export function feasibility(kind, targetSec, vma) {
  if (!vma || !targetSec) return null;
  const cur = vdotFromVma(vma) * 0.95; // la VMA surestime un peu la performance sur la distance
  const pred = predictSeconds(cur, ROAD[kind].km);
  const gap = (pred - targetSec) / pred;
  return {
    pred,
    level: gap <= 0.01 ? 'ok' : gap <= 0.06 ? 'ambitieux' : 'trop',
    text: gap <= 0.01
      ? `Avec ta VMA (${vma.toFixed(1)} km/h), tu vaux environ ${fmtTime(pred)} : objectif réaliste.`
      : gap <= 0.06
        ? `Avec ta VMA (${vma.toFixed(1)} km/h), tu vaux environ ${fmtTime(pred)} aujourd'hui : objectif ambitieux mais atteignable avec le plan.`
        : `Avec ta VMA (${vma.toFixed(1)} km/h), tu vaux environ ${fmtTime(pred)} aujourd'hui : ${fmtTime(targetSec)} semble trop rapide pour ce cycle. Vise plutôt ${fmtTime(Math.round(pred * 0.96))}.`,
  };
}

// ——— Contenu des séances ———
const LVL = { initie: 0, expert: 1, performer: 2 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r5 = (m) => Math.round(m / 5) * 5;

// Séances de qualité par phase. k = progression 0..1 dans la phase, lv = niveau 0..2
function vo2Session(k, lv, P) {
  const opts = [[5, 3, 2], [6, 3, 2], [5, 4, 2.5], [6, 4, 2.5], [5, 5, 3]];
  const [reps, on, off] = opts[clamp(Math.round(k * (opts.length - 1)) + (lv === 2 ? 1 : 0) - (lv === 0 ? 1 : 0), 0, opts.length - 1)];
  return { title: 'Fractionné VMA', code: 'I', reps, on: on * 60, off: off * 60, pace: P.interval, re: '8-9',
    detail: `${reps} × ${on}' r ${off === 2.5 ? "2'30" : `${off}'`}`, what: `allure VMA (${P.interval}/km)` };
}
function shortSession(k, lv, P) {
  const reps = [8, 10, 12][lv] + Math.round(k * 4);
  return { title: 'Fractionné court 30/30', code: 'I', reps, on: 30, off: 30, pace: P.interval, re: '8-9',
    detail: `${reps} × 30"/30"`, what: `30 s vite (${P.interval}/km) / 30 s trot` };
}
function tempoSession(k, lv, P) {
  const opts = [[2, 8, 2], [3, 8, 2], [2, 12, 3], [3, 10, 2], [2, 15, 3], [1, 25, 0]];
  const [reps, on, off] = opts[clamp(Math.round(k * (opts.length - 1)) + (lv === 2 ? 1 : 0), 0, opts.length - 1)];
  return { title: 'Seuil (tempo)', code: 'S', reps, on: on * 60, off: off * 60, pace: P.threshold, re: '7-8',
    detail: reps > 1 ? `${reps} × ${on}' r ${off}'` : `1 × ${on}'`, what: `allure seuil (${P.threshold}/km)` };
}
function racePaceSession(kind, k, lv, P) {
  if (kind === 'marathon') {
    const on = r5(clamp(30 + k * 50 + lv * 10, 30, 90));
    return { title: 'Allure marathon', code: 'S', reps: 1, on: on * 60, off: 0, pace: P.marathon, re: '6-7',
      detail: `1 × ${on}'`, what: `allure marathon (${P.marathon}/km)`, longWarm: 25 };
  }
  const opts = [[5, 4, 1.5], [4, 6, 2], [3, 8, 2], [2, 12, 3]];
  const [reps, on, off] = opts[clamp(Math.round(k * (opts.length - 1)), 0, opts.length - 1)];
  return { title: 'Allure 10 km', code: 'S', reps, on: on * 60, off: off * 60, pace: P.race, re: '8',
    detail: `${reps} × ${on}' r ${off === 1.5 ? "1'30" : `${off}'`}`, what: `allure 10 km (${P.race}/km)` };
}
function hillsSession(k, lv) {
  const reps = [6, 8, 10][lv] + Math.round(k * 2);
  return { title: 'Côtes courtes', code: 'I', reps, on: 30, off: 45, pace: null, re: '8-9', hill: true,
    detail: `${reps} côtes de 30"`, what: 'côtes de 30 s, récup en redescendant' };
}

// Phases du plan
function phases(kind, n) {
  const taper = kind === 'marathon' ? 2 : Math.min(2, Math.max(1, Math.round(n / 6)));
  const rest = n - taper;
  const base = Math.max(1, Math.round(rest * (kind === 'marathon' ? 0.25 : 0.2)));
  const spec = Math.max(1, Math.round(rest * (kind === 'marathon' ? 0.35 : 0.3)));
  const build = Math.max(1, rest - base - spec);
  return [...Array(base).fill('B'), ...Array(build).fill('D'), ...Array(spec).fill('S'), ...Array(taper).fill('A')];
}

export function buildRoadPlan(profile, goal, startFrom = today()) {
  const kind = goal.kind;
  const cfg = ROAD[kind];
  const lv = LVL[profile.level] ?? 0;
  const targetSec = Number(goal.targetSec) || predictSeconds(40, cfg.km);
  const P = roadPaces(kind, targetSec);
  const days = profile.days?.length ? profile.days : [1, 3, 5, 6];
  const longDay = profile.longDay ?? 6;
  const busy = busyDays(profile);
  const raceMon = monday(goal.date);
  const firstMon = monday(startFrom);
  const weeksTotal = Math.floor(daysBetween(firstMon, raceMon) / 7) + 1;
  // Course proche : plan raccourci (on garde au moins l'affûtage) ; lointaine : semaines de base en plus
  const n = clamp(weeksTotal, 4, cfg.weeks + 8);
  const ph = phases(kind, Math.min(n, cfg.weeks + 8));
  const startMon = addDays(raceMon, -7 * (ph.length - 1));
  const nDays = days.length;
  const sessions = [];
  const longStart = cfg.longStart[lv];
  const longPeak = cfg.longCap[lv];
  const peakIdx = ph.lastIndexOf('S');

  ph.forEach((bloc, wi) => {
    const mon = addDays(startMon, wi * 7);
    const inPhase = ph.slice(0, wi + 1).filter((x) => x === bloc).length - 1;
    const phaseLen = ph.filter((x) => x === bloc).length;
    const k = phaseLen > 1 ? inPhase / (phaseLen - 1) : 1;
    const lastWeek = wi === ph.length - 1;
    const light = bloc !== 'A' && wi > 0 && (wi + 1) % 4 === 0; // semaine allégée toutes les 4
    const taperIdx = bloc === 'A' ? ph.slice(0, wi + 1).filter((x) => x === 'A').length : 0;
    const vol = bloc === 'A' ? (taperIdx === 1 ? 0.6 : 0.45) : light ? 0.75 : 1;
    // Sortie longue : montée linéaire jusqu'au pic (fin du spécifique)
    const prog = peakIdx > 0 ? clamp(wi / peakIdx, 0, 1) : 1;
    const longMin = r5((longStart + (longPeak - longStart) * prog) * vol);
    const easyMin = r5(clamp((kind === 'marathon' ? 40 : 35) + prog * 15 + lv * 5, 30, 65) * (bloc === 'A' ? 0.7 : light ? 0.85 : 1));

    // Choix des séances de qualité
    let q1 = null;
    let q2 = null;
    if (bloc === 'B') { q1 = wi % 2 ? hillsSession(k, lv) : shortSession(k * 0.5, lv, P); }
    if (bloc === 'D') { q1 = vo2Session(k, lv, P); q2 = tempoSession(k * 0.7, lv, P); }
    // Marathon : l'allure marathon se travaille DANS la sortie longue (pas la veille), une seule séance dure en plus
    if (bloc === 'S') { q1 = kind === 'marathon' ? tempoSession(0.6 + k * 0.4, lv, P) : vo2Session(0.5 + k * 0.5, lv, P); q2 = kind === 'marathon' ? null : racePaceSession(kind, k, lv, P); }
    if (bloc === 'A') {
      q1 = taperIdx === 1 ? (kind === 'marathon' ? tempoSession(0.2, lv, P) : vo2Session(0.2, lv, P)) : { ...shortSession(0, 0, P), reps: 6, detail: '6 × 30"/30"', title: 'Rappel de vitesse' };
      q2 = !lastWeek && kind !== 'marathon' ? racePaceSession(kind, 0.1, 0, P) : null;
    }
    if (light && q2) q2 = null;
    if (nDays < 4) q2 = bloc === 'S' && q2 ? q2 : null;

    // Semaine type (codes compatibles avec le placement du livre)
    const jours = [];
    if (q1) jours.push({ c: q1.code, q: q1 });
    jours.push({ c: 'R', easy: true });
    if (q2) jours.push({ c: q2.code, q: q2 });
    for (let e = jours.length + 1; e < nDays; e++) jours.push({ c: 'E', easy: true, extra: true });
    if (!lastWeek) jours.push({ c: 'E', niv: true, long: true });
    if (lastWeek) jours.push({ c: 'C' });

    const dates = placeWeek(jours.map((j) => ({ ...j, contenu: '', niv: j.long ? [1] : null })), mon, days, longDay, busy);
    jours.forEach((j, ji) => {
      let date = dates[ji];
      if (j.c === 'C') date = goal.date;
      if (!date || date < startFrom) return;
      if (lastWeek && date > goal.date) return;
      const id = `rd${wi + 1}-${ji}`;
      const common = { week: wi + 1, planWeek: null, bloc, sousTitre: light ? 'Semaine allégée' : null, date, done: false, option: false, recup: null, recupSerie: null, fiches: null, force: null, ficheLiee: null, testLie: null, mountainTip: null };
      if (j.c === 'C') {
        sessions.push({ ...common, id, code: 'C', title: 'Course objectif', contenu: `${cfg.label} — objectif ${fmtTime(targetSec)}, soit ${P.race}/km. Pars à l'allure prévue, pas plus vite les 2 premiers km.`, detail: null, re: '9', minutes: Math.round(targetSec / 60), paces: { label: `${P.race}/km` } });
        return;
      }
      if (j.q) {
        const q = j.q;
        const warm = q.longWarm || (bloc === 'A' ? 15 : 20);
        const main = q.reps * q.on + (q.reps - 1) * q.off;
        const minutes = Math.round(warm + main / 60 + 10);
        sessions.push({
          ...common, id, code: q.code, title: q.title,
          contenu: `${warm}' footing RE5/6 + ${q.detail} ${q.what} + 10' RTC`,
          detail: q.detail, re: q.re, minutes,
          recup: q.code === 'I' ? '2 j' : '1-2 j',
          main: { reps: q.reps, on: q.on, off: q.off, hill: !!q.hill },
          paces: { easy: P.easy, on: q.pace, off: P.recovery, label: q.pace ? `${q.pace}/km` : null },
        });
        return;
      }
      if (j.long) {
        const mp = kind === 'marathon' && ((bloc === 'S' && !light) || (bloc === 'A' && taperIdx === 1)) ? r5(clamp(bloc === 'A' ? 20 : 20 + k * 40 + lv * 5, 20, 60)) : 0;
        if (mp) {
          const warm = Math.max(30, longMin - mp - 10);
          sessions.push({
            ...common, id, code: 'S', title: 'Sortie longue + allure marathon',
            contenu: `${warm}' footing RE5/6 (${P.easy}/km) + 1 × ${mp}' à allure marathon (${P.marathon}/km) + 10' RTC. Bois et mange comme le jour J.`,
            detail: `1 × ${mp}'`, re: '6-7', minutes: warm + mp + 10, recup: '2 j',
            main: { reps: 1, on: mp * 60, off: 0 },
            paces: { easy: P.easy, on: P.marathon, off: P.recovery, label: `${P.marathon}/km` },
          });
          return;
        }
        sessions.push({
          ...common, id, code: 'E', title: 'Sortie longue',
          contenu: `Sortie longue en endurance facile (${P.easy}/km). Bois et mange comme le jour J.`,
          detail: `${longMin >= 60 ? `${Math.floor(longMin / 60)}h${String(longMin % 60).padStart(2, '0')}` : `${longMin}'`} RE5/6`, re: '5-6', minutes: longMin,
          paces: { easy: P.easy, label: `${P.easy.replace(' à ', '-')}/km` },
        });
        return;
      }
      // Footing facile (+ renfo une fois par semaine)
      sessions.push({
        ...common, id, code: 'E', title: j.extra ? 'Footing de récupération' : 'Footing facile',
        contenu: `Footing en endurance facile (${P.easy}/km)${bloc !== 'A' ? ' + 4 lignes droites de 20 s en fin de footing' : ''}.`,
        detail: `${j.extra ? Math.max(30, easyMin - 10) : easyMin}' RE4/5`, re: '4-5', minutes: j.extra ? Math.max(30, easyMin - 10) : easyMin,
        paces: { easy: P.easy, label: `${P.easy.replace(' à ', '-')}/km` },
      });
      if (j.c === 'R' && !(bloc === 'A' && lastWeek)) {
        sessions.push({
          ...common, id: `${id}-m`, code: 'M', title: bloc === 'A' ? 'Renfo léger' : 'Renfo coureur',
          contenu: 'Renfo coureur : gainage, équilibre, pliométrie douce + force kettlebell (améliore l’économie de course). Après le footing ou à un autre moment.',
          detail: null, re: null, minutes: 30,
          fiches: bloc === 'A' ? ['R1', 'R2'] : lv ? ['R1', 'R2', 'R3', 'R4'] : ['R1', 'R2', 'R3'],
          force: bloc === 'A' ? null : FORCE_SESSION,
        });
      }
    });
  });
  void CODES;
  return { format: kind, weeks: ph.length, skipped: Math.max(0, cfg.weeks - ph.length), base: Math.max(0, ph.length - cfg.weeks), startMon, paces: P, sessions: sessions.sort((a, b) => a.date.localeCompare(b.date)) };
}
