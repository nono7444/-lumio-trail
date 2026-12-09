// Moteur de plan : transforme le plan du livre (format + niveau) en calendrier daté et personnalisé.
import court from '../data/plans-court.json' with { type: 'json' };
import long from '../data/plans-long.json' with { type: 'json' };
import ultra from '../data/plans-ultra.json' with { type: 'json' };
import { CODES, formatFor } from '../data/knowledge.js';
import { FORCE_SESSION, MOBILITE_SESSION, INJURY_EXERCISES } from '../data/exercises.js';
import { busyDays } from './otherSports.js';
import { ROAD, buildRoadPlan } from './road.js';

export const PLANS = { court, long, ultra };
export const LEVEL_INDEX = { initie: 0, expert: 1, performer: 2 };
export const DAY_NAMES = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

// ——— Dates (chaînes AAAA-MM-JJ, en heure locale) ———
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const today = () => iso(new Date());
export const dow = (s) => (parse(s).getDay() + 6) % 7; // 0 = lundi
export const monday = (s) => addDays(s, -dow(s));
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);

// ——— Durées ———
function toMin(str) {
  const m = String(str).match(/(\d+)\s*h\s*(\d+)?|(\d+)\s*'/);
  if (!m) return null;
  if (m[1]) return Number(m[1]) * 60 + Number(m[2] || 0);
  return Number(m[3]);
}
function rangeMin(text) {
  const parts = String(text).match(/(\d+\s*h\s*\d*|\d+\s*')(?:\s*[-à]\s*(\d+\s*h\s*\d*|\d+\s*'))?/);
  if (!parts) return null;
  const a = toMin(parts[1]);
  const b = parts[2] ? toMin(parts[2]) : a;
  return a && b ? Math.round((a + b) / 2) : a;
}
export function estimateMinutes(j, detail) {
  if (j.c === 'C') return null;
  if (j.c === 'E') {
    const t = rangeMin(detail || j.tous || '');
    if (t) return t;
  }
  const warm = rangeMin(j.contenu) || 30;
  if (j.c === 'R') return warm + 25;
  return warm + 25 + 10;
}

function titleOf(j) {
  const t = j.contenu.toLowerCase();
  if (j.c === 'C') return j.contenu.startsWith('Compétition trail') ? 'Course de préparation' : 'Course objectif';
  if (j.c === 'R') return 'Footing + renfo';
  if (j.c === 'E') {
    if (t.includes('vélo')) return 'Vélo ou footing souple';
    if (!j.niv && t.startsWith('footing')) return 'Footing facile';
    if (t.includes('montagne') || t.includes('sentiers')) return 'Sortie longue trail';
    return 'Sortie longue';
  }
  if (t.includes('myo cross')) return 'Myo Cross Max';
  if (t.includes('jerk')) return 'Jerk';
  if (t.includes('côte longue') || t.includes('up and down')) return j.c === 'S' ? 'Côtes longues au seuil' : 'Côtes longues';
  if (t.includes('côte')) return 'Côtes courtes';
  if (t.includes('pyramide')) return j.c === 'S' ? 'Pyramide au seuil' : 'Pyramide';
  if (t.includes('vallonné')) return 'Fractionné vallonné';
  if (j.c === 'S') return 'Fractionné au seuil';
  return 'Fractionné court';
}

// Le jour de sortie longue reçoit la dernière séance E de la semaine ; les autres
// séances prennent les jours dispo dans l'ordre du livre, en évitant 2 séances intenses d'affilée.
export function placeWeek(jours, mon, days, longDay, busy = []) {
  let avail = [...new Set(days)].sort((a, b) => a - b);
  // Sport intense ce jour-là (ex. foot) : on évite d'y caser une séance si on a assez d'autres jours
  if (busy.length && avail.filter((d) => !busy.includes(d)).length >= Math.min(3, jours.filter((j) => j.c !== 'C').length)) avail = avail.filter((d) => !busy.includes(d) || d === longDay);
  const placed = new Array(jours.length).fill(null);
  const used = new Set();
  const lastE = jours.map((j) => j.c).lastIndexOf('E');
  if (lastE >= 0 && jours[lastE].niv && avail.includes(longDay)) { placed[lastE] = longDay; used.add(longDay); }
  const intenseAt = (d) => busy.includes(d) || placed.some((p, i) => p === d && CODES[jours[i].c]?.intense);
  // Avec un sport intense dans la semaine, on place d'abord les séances dures (loin de ce sport)
  if (busy.length) {
    jours.forEach((j, i) => {
      if (placed[i] !== null || j.c === 'C' || !CODES[j.c]?.intense) return;
      const pool = avail.filter((d) => !used.has(d));
      const pick = pool.find((d) => !(intenseAt(d - 1) || intenseAt(d + 1) || intenseAt(d)));
      if (pick !== undefined) { placed[i] = pick; used.add(pick); }
    });
  }
  let cursor = 0;
  jours.forEach((j, i) => {
    if (placed[i] !== null) return;
    if (j.c === 'C') return; // placée à part
    const free = avail.filter((d) => !used.has(d));
    const pool = free.length ? free : [0, 1, 2, 3, 4, 5, 6].filter((d) => !used.has(d));
    let pick = pool.find((d) => d >= cursor && !(CODES[j.c]?.intense && (intenseAt(d - 1) || intenseAt(d + 1))));
    if (pick === undefined && CODES[j.c]?.intense) pick = pool.find((d) => !(intenseAt(d - 1) || intenseAt(d + 1) || intenseAt(d)));
    if (pick === undefined) pick = pool.find((d) => d >= cursor) ?? pool[0] ?? 6;
    placed[i] = pick;
    used.add(pick);
    cursor = pick + 1;
  });
  return placed.map((d) => (d === null ? null : addDays(mon, d)));
}

function baseWeek(n, mon, days, longDay) {
  const jours = [
    { c: 'E', contenu: 'Footing facile en nature RE4/6', tous: '40-50\'', re: '4-6' },
    { c: 'R', contenu: '30\' footing RE5/6 + renfo', fiches: [['R1', 'R2', 'R3'], ['R1', 'R2', 'R3'], ['R1', 'R2', 'R3']] },
    { c: 'E', contenu: 'Sortie longue tranquille, sentiers RE5/6', niv: ['1h-1h15', '1h15-1h30', '1h30-1h45'], re: '5-6' },
  ];
  return { n, bloc: 'B', jours };
}

export function buildPlan(profile, goal, startFrom = today()) {
  if (ROAD[goal.kind]) return buildRoadPlan(profile, goal, startFrom);
  const format = goal.format || formatFor(goal.distance);
  const plan = PLANS[format];
  const lvl = LEVEL_INDEX[profile.level] ?? 0;
  const days = profile.days?.length ? profile.days : [1, 3, 5, 6];
  const longDay = profile.longDay ?? 5;
  const raceMon = monday(goal.date);
  const firstMon = monday(startFrom);
  const weeksTotal = Math.floor(daysBetween(firstMon, raceMon) / 7) + 1;
  let weeks = plan.semaines;
  let skipped = 0;
  let base = 0;
  if (weeksTotal < weeks.length) {
    skipped = weeks.length - weeksTotal;
    weeks = weeks.slice(skipped);
  } else {
    base = Math.min(weeksTotal - weeks.length, 12);
  }
  const all = [];
  const startMon = addDays(raceMon, -7 * (weeks.length + base - 1));
  const list = [...Array.from({ length: base }, (_, i) => baseWeek(i + 1, null, days, longDay)), ...weeks];
  const mountain = (Number(goal.dplus) || 0) / Math.max(1, Number(goal.distance) || 1) >= 40;
  list.forEach((w, wi) => {
    const mon = addDays(startMon, wi * 7);
    const dates = placeWeek(w.jours, mon, days, longDay, busyDays(profile));
    w.jours.forEach((j, ji) => {
      const detail = j.niv ? j.niv[lvl] : j.tous || null;
      let date = dates[ji];
      if (j.c === 'C') date = wi === list.length - 1 ? goal.date : addDays(mon, longDay);
      if (!date || date < startFrom) return;
      const fiches = j.fiches ? j.fiches[lvl] : null;
      const id = `${w.bloc === 'B' ? 'b' : 'w'}${w.n}-${ji}`;
      const common = { week: wi + 1, planWeek: w.bloc === 'B' ? null : w.n, bloc: w.bloc, sousTitre: w.sousTitre || null, date, done: false };
      if (j.c === 'R') {
        // Le livre met « footing + renfo » le même jour : deux séances séparées
        const foot = rangeMin(j.contenu) || 35;
        all.push({ ...common, id, code: 'E', title: 'Footing facile', contenu: `${j.contenu.split('+')[0].trim()} en endurance facile`, detail: `${foot}' RE5/6`, re: '5-6', minutes: foot, fiches: null, force: null });
        all.push({ ...common, id: `${id}-m`, code: 'M', title: 'Renfo', contenu: 'Renforcement musculaire (fiches du livre) + force kettlebell. Après le footing ou à un autre moment de la journée.', detail: null, re: null, minutes: 30, fiches, force: FORCE_SESSION });
        return;
      }
      all.push({
        ...common,
        id,
        code: j.c,
        title: titleOf(j),
        contenu: j.contenu,
        detail,
        option: detail ? detail.startsWith('(option)') : false,
        re: j.re || null,
        recup: j.recup || null,
        recupSerie: j.recupSerie || null,
        fiches,
        force: null,
        ficheLiee: j.ficheLiee || null,
        testLie: j.testLie || null,
        mountainTip: mountain && j.c === 'E' && !j.contenu.toLowerCase().includes('vélo') ? 'Ta course a beaucoup de D+ : fais cette sortie sur sentiers avec du dénivelé.' : null,
        minutes: estimateMinutes(j, detail),
      });
    });
  });
  return { format, weeks: list.length, skipped, base, startMon, sessions: all.sort((a, b) => a.date.localeCompare(b.date)) };
}

// ——— Entraînement libre (pas d'objectif) ———
// Principes du livre : garder au moins 1/3 de la charge pour ne pas perdre ses acquis, polariser
// (beaucoup de facile, 1 séance intense), 3 semaines + 1 légère. On fait tourner les séances types du livre.
const FREE_INTENSE = [
  { title: 'Fractionné court 30/30', contenu: '20-25\' footing RE5/6 + IT 30" RE8/9 / 30" RE4/5 + 10\' RTC', niv: ['2×6 × 30"/30", 3\' footing entre séries', '2×8 × 30"/30", 3\' footing entre séries', '2×10 × 30"/30", 2\' footing entre séries'], re: '7-8', ficheLiee: null },
  { title: 'Côtes courtes', contenu: '25\' footing RE4/5 + côtes de 30" à 5-10 % RE8/9, récup descente + 10\' RTC', niv: ['6-8 côtes', '8-10 côtes', '10-12 côtes'], re: '7-9', ficheLiee: 'I3' },
  { title: 'Fartlek nature', contenu: '20\' footing RE5/6 + fartlek 1\' vite / 1\' souple sur sol souple + 10\' RTC', niv: ['8 × 1\'/1\'', '10 × 1\'/1\'', '12 × 1\'/1\''], re: '7-8', ficheLiee: null },
  { title: 'Côtes longues au seuil', contenu: '25\' footing RE4/5 + montées de 4-6\' RE7/8, récup descente + 10\' RTC', niv: ['2-3 montées', '3-4 montées', '4-5 montées'], re: '7-8', ficheLiee: 'I7' },
];
const FREE_LONG = [['1h-1h15', '1h15-1h30', '1h30-1h45'], ['45\'-1h', '1h-1h15', '1h15-1h30']];

export function buildFree(profile, from = today(), weeks = 6) {
  const lvl = LEVEL_INDEX[profile.level] ?? 0;
  const days = profile.days?.length ? [...profile.days].sort((a, b) => a - b) : [1, 3, 5, 6];
  const longDay = days.includes(profile.longDay) ? profile.longDay : days[days.length - 1];
  const busy = busyDays(profile);
  let others = days.filter((d) => d !== longDay);
  const free = others.filter((d) => !busy.includes(d));
  if (free.length >= 2) others = free;
  // La séance intense va sur le jour le plus éloigné d'un sport intense
  const far = (d) => (busy.length ? Math.min(...busy.map((b) => Math.min(Math.abs(b - d), 7 - Math.abs(b - d)))) : 9);
  others = [...others].sort((a, b) => (far(b) >= 2) - (far(a) >= 2) || a - b);
  const start = monday(from);
  const out = [];
  for (let w = 0; w < weeks; w++) {
    const mon = addDays(start, w * 7);
    const idx = Math.floor(daysBetween('2026-01-05', mon) / 7);
    const light = idx % 4 === 3;
    const bloc = light ? 'LR' : 'L';
    const it = FREE_INTENSE[idx % FREE_INTENSE.length];
    const id = `L${mon}`;
    const push = (d, s) => { const date = addDays(mon, d); if (date >= from) out.push({ week: w + 1, planWeek: null, bloc, sousTitre: null, date, done: false, option: false, recup: null, recupSerie: null, testLie: null, mountainTip: null, fiches: null, force: null, ficheLiee: null, ...s }); };
    const [d1, d2, d3] = [others[0], others[1], others[2]];
    if (d1 !== undefined) push(d1, light
      ? { id: `${id}-1`, code: 'E', title: 'Footing facile', contenu: 'Footing facile en nature', detail: '35-40\' RE4/5', re: '4-5', minutes: 38 }
      : { id: `${id}-1`, code: 'I', title: it.title, contenu: it.contenu, detail: it.niv[lvl], re: it.re, ficheLiee: it.ficheLiee, minutes: 50, recup: '2-3 j' });
    if (d2 !== undefined) {
      push(d2, { id: `${id}-2`, code: 'E', title: 'Footing facile', contenu: 'Footing facile, route ou sentier', detail: `${light ? 30 : 40}' RE5/6`, re: '5-6', minutes: light ? 30 : 40 });
      push(d2, { id: `${id}-2m`, code: 'M', title: 'Renfo', contenu: 'Renforcement musculaire (fiches du livre) + force kettlebell.', detail: null, re: null, minutes: 30, fiches: lvl ? ['R1', 'R2', 'R3', 'R4'] : ['R1', 'R2', 'R3'], force: FORCE_SESSION });
    }
    if (d3 !== undefined) push(d3, { id: `${id}-3`, code: 'X', title: 'Vélo ou footing souple', contenu: 'Endurance facile, idéalement sans impact (vélo, natation, rando).', detail: '45\'-1h RE4/5', re: '4-5', minutes: 50 });
    push(longDay, { id: `${id}-4`, code: 'E', title: 'Sortie longue nature', contenu: 'Sortie longue en nature, allure footing, avec du dénivelé si possible', detail: FREE_LONG[light ? 1 : 0][lvl], re: '5-6', minutes: rangeMin(FREE_LONG[light ? 1 : 0][lvl]) });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

// Prolonge l'entraînement libre pour avoir toujours au moins 3 semaines devant soi
export function extendFree(sessions, profile) {
  const last = sessions.reduce((m, s) => (s.date > m ? s.date : m), '');
  if (last && daysBetween(today(), last) >= 21) return null;
  const from = last ? addDays(monday(last), 7) : today();
  const fresh = buildFree(profile, from < today() ? today() : from, 4).filter((s) => !sessions.some((x) => x.id === s.id));
  return fresh.length ? [...sessions, ...fresh].sort((a, b) => a.date.localeCompare(b.date)) : null;
}

// ——— Charge et règles ———
const reMid = (re) => { if (!re) return 5; const [a, b] = String(re).split('-').map(Number); return b ? (a + b) / 2 : a; };
export const loadOf = (s) => (s.minutes || 0) * reMid(s.feedback?.re ?? s.re);

export function weekOf(sessions, mon) {
  const end = addDays(mon, 6);
  return sessions.filter((s) => s.date >= mon && s.date <= end).sort((a, b) => a.date.localeCompare(b.date));
}

// Vérifie un déplacement : renvoie la liste des alertes (le déplacement reste possible).
export function checkMove(sessions, id, newDate) {
  const s = sessions.find((x) => x.id === id);
  const others = sessions.filter((x) => x.id !== id);
  const warn = [];
  const intense = CODES[s.code]?.intense;
  if (intense) {
    const near = others.filter((x) => (CODES[x.code]?.intense || (x.code === 'O' && reMid(x.re) >= 6.5)) && Math.abs(daysBetween(x.date, newDate)) <= 1 && x.code !== 'C');
    if (near.length) warn.push('Deux séances intenses d’affilée : le livre conseille au moins un jour facile entre les deux.');
  }
  if (others.some((x) => x.date === newDate)) warn.push('Il y a déjà une séance ce jour-là.');
  const mon = monday(newDate);
  const wk = weekOf(others, mon).concat({ ...s, date: newDate });
  const prev = [1, 2, 3, 4].map((k) => weekOf(others, addDays(mon, -7 * k)).reduce((n, x) => n + loadOf(x), 0)).filter(Boolean);
  const avg = prev.length ? prev.reduce((a, b) => a + b, 0) / prev.length : 0;
  const cur = wk.reduce((n, x) => n + loadOf(x), 0);
  if (mon !== monday(s.date) && avg && cur > avg * 1.3) warn.push('Cette semaine devient nettement plus chargée que les précédentes (risque de blessure).');
  return warn;
}

// ——— Blessure : adapte les séances à venir ———
// douleur ≤ 3/10 : on garde la course mais facile et plus courte ; > 3/10 : pas de course, vélo/natation + renfo doux.
export function applyInjury(sessions, injury, from = today()) {
  const horizon = addDays(from, 13);
  const pain = Number(injury.pain) || 0;
  const zoneEx = INJURY_EXERCISES[injury.zone] || INJURY_EXERCISES.autre;
  return sessions.map((s) => {
    const base = s.orig || s;
    if (s.done || s.date < from || s.date > horizon || base.code === 'C') return s;
    const orig = { ...base, orig: undefined };
    if (pain > 3) {
      if (base.code === 'R' || base.code === 'M') {
        return { ...orig, orig, adapted: 'stop', title: 'Renfo doux + mobilité', contenu: 'Pas de course. Renfo et mobilité sans douleur, adaptés à ta zone.', detail: null, fiches: zoneEx, force: null, minutes: 30, re: '3-5' };
      }
      return { ...orig, orig, adapted: 'stop', code: 'X', title: 'Vélo ou natation facile', contenu: 'Pas de course tant que la douleur dépasse 3/10. Vélo, natation ou marche, sans douleur.', detail: `${Math.max(30, Math.round((base.minutes || 45) * 0.8))}' en endurance facile RE4/5`, re: '4-5', fiches: null, force: null, minutes: Math.max(30, Math.round((base.minutes || 45) * 0.8)) };
    }
    if (base.code === 'I' || base.code === 'S') {
      return { ...orig, orig, adapted: 'easy', code: 'E', title: 'Footing facile (douleur)', contenu: 'Footing facile sur terrain plat et souple. Arrête si la douleur dépasse 3/10.', detail: `${Math.round(Math.min(45, (base.minutes || 50) * 0.6))}' RE4/5`, re: '4-5', minutes: Math.round(Math.min(45, (base.minutes || 50) * 0.6)) };
    }
    if (base.code === 'E') {
      const m = Math.round((base.minutes || 60) * 0.7);
      return { ...orig, orig, adapted: 'easy', title: `${base.title} (réduite)`, detail: `${m}' sur terrain plat, sans descente technique`, minutes: m, re: '4-5' };
    }
    if (base.code === 'R' || base.code === 'M') return { ...orig, orig, adapted: 'easy', title: 'Renfo adapté', fiches: zoneEx, force: null };
    return s;
  });
}

// Retire les adaptations (douleur terminée) en gardant ce qui a été fait.
export function clearInjury(sessions) {
  return sessions.map((s) => (s.orig && !s.done ? { ...s.orig, date: s.date } : s));
}

// Reprise après arrêt : semaine marche-course avant de revenir au plan.
export function returnToRun(sessions, from = today()) {
  const steps = ['Marche 1\' / course 1\' × 10', 'Marche 1\' / course 2\' × 8', 'Marche 1\' / course 3\' × 6', 'Course continue 20-25\' très facile'];
  let k = 0;
  return sessions.map((s) => {
    if (s.done || s.date < from || s.date > addDays(from, 9) || s.code === 'C' || k >= steps.length) return s;
    if (s.code === 'R' || s.code === 'M') return s;
    const orig = s.orig || { ...s };
    const r = { ...s, orig, adapted: 'reprise', code: 'E', title: 'Reprise marche-course', contenu: 'Plat et souple. Douleur ≤ 3/10 pendant, qui passe en moins d’1 h et pas pire le lendemain → étape suivante.', detail: steps[k], re: '4-5', minutes: 25, fiches: null, force: null };
    k++;
    return r;
  });
}

// Fusionne un nouveau plan avec l'historique (séances faites conservées)
export function mergeHistory(oldSessions, plan) {
  const done = (oldSessions || []).filter((s) => s.done || s.manual);
  const doneIds = new Set(done.map((s) => s.id));
  return [...done, ...plan.sessions.filter((s) => !doneIds.has(s.id))].sort((a, b) => a.date.localeCompare(b.date));
}

export { MOBILITE_SESSION };
