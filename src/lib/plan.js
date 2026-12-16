// Moteur de plan : transforme le plan du livre (format + niveau) en calendrier daté et personnalisé.
import court from '../data/plans-court.json' with { type: 'json' };
import long from '../data/plans-long.json' with { type: 'json' };
import ultra from '../data/plans-ultra.json' with { type: 'json' };
import { CODES, formatFor } from '../data/knowledge.js';
import { FORCE_SESSION, KB_FOCUS, MOBILITE_SESSION, INJURY_EXERCISES } from '../data/exercises.js';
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
  // Semaines avant le début du plan : entretien de la condition de base (cycle Développement / Régénération du livre)
  const cyc = maintenanceCycle(freeFormatOf(profile));
  const list = [...Array.from({ length: base }, (_, i) => ({ ...cyc[(cyc.length - (base % cyc.length) + i) % cyc.length], baseN: i + 1, sousTitre: 'Entretien de la condition de base (semaines du livre) avant le début du plan' })), ...weeks];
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
      const id = w.baseN ? `b${w.baseN}-${ji}` : `w${w.n}-${ji}`;
      const common = { week: wi + 1, planWeek: w.baseN ? null : w.n, bloc: w.bloc, sousTitre: w.sousTitre || null, date, done: false };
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
// Le livre : en dehors de la préparation d'une course, on entretient la condition de base
// (phase de développement) en gardant au moins 1/3 de la charge, par cycles de 3 semaines + 1 de régénération.
// On reprend donc tel quel les semaines « Développement » et « Régénération » des plans du livre,
// au niveau du coureur, en boucle. Rien n'est inventé : séances, récups et renfo sont ceux du livre.
export const FREE_FORMATS = { court: 'Trail court', long: 'Trail long' };
export const freeFormatOf = (profile) => profile?.freeFormat || ((LEVEL_INDEX[profile?.level] ?? 0) > 0 ? 'long' : 'court');
export function maintenanceCycle(format) {
  const plan = PLANS[format] || PLANS.court;
  const firstS = plan.semaines.findIndex((w) => !['D', 'R'].includes(w.bloc));
  return plan.semaines.slice(0, firstS < 0 ? undefined : firstS);
}

function bookWeekSessions(w, mon, wi, profile, from, idBase, extra = {}) {
  const lvl = LEVEL_INDEX[profile.level] ?? 0;
  const days = profile.days?.length ? profile.days : [1, 3, 5, 6];
  const longDay = profile.longDay ?? 5;
  const dates = placeWeek(w.jours, mon, days, longDay, busyDays(profile));
  const out = [];
  w.jours.forEach((j, ji) => {
    if (j.c === 'C') return;
    const date = dates[ji];
    if (!date || date < from) return;
    const detail = j.niv ? j.niv[lvl] : j.tous || null;
    const fiches = j.fiches ? j.fiches[lvl] : null;
    const id = `${idBase}-${ji}`;
    const common = { week: wi + 1, planWeek: null, bloc: w.bloc, sousTitre: null, date, done: false, ...extra };
    if (j.c === 'R') {
      const foot = rangeMin(j.contenu) || 35;
      out.push({ ...common, id, code: 'E', title: 'Footing facile', contenu: `${j.contenu.split('+')[0].trim()} en endurance facile`, detail: `${foot}' RE5/6`, re: '5-6', minutes: foot, fiches: null, force: null });
      out.push({ ...common, id: `${id}-m`, code: 'M', title: 'Renfo', contenu: 'Renforcement musculaire (fiches du livre) + force kettlebell. Après le footing ou à un autre moment de la journée.', detail: null, re: null, minutes: 30, fiches, force: FORCE_SESSION });
      return;
    }
    out.push({
      ...common, id, code: j.c, title: titleOf(j), contenu: j.contenu, detail,
      option: detail ? detail.startsWith('(option)') : false,
      re: j.re || null, recup: j.recup || null, recupSerie: j.recupSerie || null,
      fiches, force: null, ficheLiee: j.ficheLiee || null, testLie: j.testLie || null, mountainTip: null,
      minutes: estimateMinutes(j, detail),
    });
  });
  return out;
}

// Priorité « muscu kettlebell » (jusqu'à une date) : la course suit toujours la semaine du livre,
// mais une seule séance intense est gardée (les autres deviennent des footings faciles),
// et 3 séances de muscu kettlebell (A / B en alternance) sont placées loin des jours durs.
export const muscuActive = (profile, mon) => profile?.freeFocus === 'muscu' && (!profile.freeUntil || mon < profile.freeUntil);

function muscuWeek(list, mon, profile, wi, regen = false) {
  const days = profile.days?.length ? profile.days : [1, 3, 5, 6];
  let kept = false;
  const runs = list.filter((s) => s.code !== 'M').map((s) => {
    if (!['I', 'S'].includes(s.code)) return s;
    if (!kept && s.code === 'I') { kept = true; return s; }
    const minutes = Math.min(50, Math.max(35, s.minutes || 40));
    return { ...s, code: 'E', title: 'Footing facile', contenu: 'Footing en endurance facile (bloc muscu : une seule séance intense par semaine)', detail: `${minutes}' RE5/6`, re: '5-6', minutes, recup: null, option: false, fiches: null };
  });
  // Pas de muscu le jour d'une séance intense, d'une sortie longue ou d'un sport intense (ex. foot),
  // ni la veille d'une séance intense (pour l'aborder frais).
  const quality = runs.filter((s) => s.code === 'I' || s.code === 'S').map((s) => s.date);
  const noDay = [...quality, ...runs.filter((s) => s.code === 'E' && (s.minutes || 0) >= 70).map((s) => s.date), ...busyDays(profile).map((d) => addDays(mon, d))];
  const cand = days.map((d) => addDays(mon, d)).sort();
  const ok = (d) => !noDay.includes(d) && !quality.includes(addDays(d, 1));
  const picked = [];
  // 3 séances par semaine (2 en semaine de régénération) : d'abord espacées, sinon A et B à la suite mais jamais 3 jours de suite
  const max = regen ? 2 : 3;
  for (const d of cand) if (ok(d) && picked.length < max && !picked.some((p) => Math.abs(daysBetween(p, d)) < 2)) picked.push(d);
  const triple = (d) => { const all = [...picked, d]; return all.some((p) => all.includes(addDays(p, 1)) && all.includes(addDays(p, 2))); };
  for (const d of cand) if (ok(d) && picked.length < max && !picked.includes(d) && !triple(d)) picked.push(d);
  const n0 = Math.floor(daysBetween('2026-01-05', mon) / 7) * 3;
  const kb = picked.sort().map((date, j) => {
    const f = KB_FOCUS[(n0 + j) % 2 ? 'B' : 'A'];
    return { id: `K${date}`, code: 'M', title: f.title, contenu: 'Bloc remise en muscle : kettlebell complet (jambes, dos, épaules) + gainage du livre. Charge qui rend les 2 dernières répétitions difficiles, sans perdre la technique.', detail: null, re: '7-8', minutes: 40, fiches: f.fiches, force: f.kb, kbFocus: f, date, week: wi + 1, planWeek: null, bloc: 'D', sousTitre: null, done: false, free: true };
  });
  return [...runs, ...kb];
}

export function buildFree(profile, from = today(), weeks = 6) {
  const format = freeFormatOf(profile);
  const cycle = maintenanceCycle(format);
  const start = monday(from);
  const out = [];
  for (let w = 0; w < weeks; w++) {
    const mon = addDays(start, w * 7);
    const k = ((Math.floor(daysBetween('2026-01-05', mon) / 7) % cycle.length) + cycle.length) % cycle.length;
    const bw = cycle[k];
    const muscu = muscuActive(profile, mon);
    const sousTitre = muscu
      ? `Bloc muscu kettlebell${profile.freeUntil ? ` jusqu'au ${parse(profile.freeUntil).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}` : ''} · course : semaine ${bw.n} du livre`
      : `Entretien · semaine ${bw.n} du plan ${FREE_FORMATS[format].toLowerCase()} du livre`;
    let wk = bookWeekSessions(bw, mon, w, profile, from, `F${mon}`, { sousTitre, free: true });
    if (muscu) wk = muscuWeek(wk, mon, profile, w, bw.bloc === 'R').filter((s) => s.date >= from).map((s) => ({ ...s, sousTitre }));
    out.push(...wk);
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

// Ancien mode libre (séances types non issues du livre) → on remplace les semaines à venir
export function migrateFree(sessions, profile) {
  // Les séances d'aujourd'hui (et passées) sont gardées pour ne pas changer la séance du jour
  const from = addDays(today(), 1);
  if (!(sessions || []).some((s) => /^L\d{4}-/.test(s.id) && !s.done && s.date >= from)) return null;
  const keep = sessions.filter((s) => !/^L\d{4}-/.test(s.id) || s.done || s.date < from);
  // Jamais 2 jours durs d'affilée (règle du livre) à la jonction avec la séance du jour
  const hard = keep.filter((s) => ['I', 'S'].includes(s.code) && s.date >= today()).map((s) => s.date);
  const fresh = buildFree(profile, from).filter((s) => !(['I', 'S'].includes(s.code) && hard.some((d) => Math.abs(daysBetween(d, s.date)) <= 1)));
  return [...keep, ...fresh].sort((a, b) => a.date.localeCompare(b.date));
}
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
