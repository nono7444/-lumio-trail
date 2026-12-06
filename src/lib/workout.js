// Séance de renfo guidée : échauffement adapté au contenu, puis chaque série avec chrono et repos.
import { EXERCISES } from '../data/exercises.js';
import { mixedCircuit, strengthOf } from './strength.js';

// ——— Échauffements (durées en secondes, animation 3D existante) ———
const W = {
  sautille: { nom: 'Sautillements sur place', anim: 'cordeFake', sec: 60, cue: 'Corde à sauter imaginaire, sur l’avant du pied, souple.' },
  chevilles: { nom: 'Mobilité des chevilles', anim: 'chevilles', sec: 40, cue: 'Face au mur, pousse le genou vers le mur sans décoller le talon. Alterne les jambes.' },
  tibias: { nom: 'Relevés de pointes', anim: 'tibias', sec: 30, cue: 'Dos au mur, relève les pointes de pieds vers les tibias, puis repose-les doucement.' },
  charniere: { nom: 'Charnière de hanche à vide', anim: 'hinge', sec: 40, cue: 'Fesses en arrière, dos plat, remonte en serrant les fessiers.' },
  halo: { nom: 'Halo kettlebell légère', anim: 'halo', sec: 40, cue: 'Tourne la KB autour de la tête, gainage serré. Change de sens à mi-temps.' },
  squatVide: { nom: 'Squats à vide', anim: 'squatAir', sec: 40, cue: 'Descente contrôlée, genoux dans l’axe des pieds, 10-12 répétitions.' },
  fentes: { nom: 'Fentes arrière à vide', anim: 'fenteAir', sec: 40, cue: 'Grand pas en arrière, genou arrière qui frôle le sol, buste droit. Alterne les jambes.' },
  deadbug: { nom: 'Dead bug lent', anim: 'deadbugAir', sec: 40, cue: 'Bas du dos collé au sol, bras et jambe opposés s’allongent.' },
  pont: { nom: 'Pont fessier', anim: 'pontSol', sec: 30, cue: 'Monte le bassin en serrant les fessiers, 2 s en haut.' },
  planche: { nom: 'Planche facile', anim: 'planche', sec: 25, cue: 'Sur les genoux si besoin : on réveille la sangle abdominale.' },
  sautsDoux: { nom: '3 × 3 petits sauts progressifs', anim: 'cmj', sec: 40, cue: 'De plus en plus haut, réception silencieuse. Prépare tendons et genoux.' },
  burpeeStep: { nom: 'Burpees sans saut', anim: 'burpeeStep', sec: 40, cue: 'Pieds en arrière un par un, rythme tranquille : ça monte le cardio.' },
  unipodal: { nom: 'Équilibre sur un pied', anim: 'uniBras', sec: 30, cue: '15 s par jambe, regard fixe.' },
};

export function warmupFor(s, profile) {
  const ids = [...(s.fiches || []), ...(s.force || [])];
  const explosive = ids.some((x) => ['R4', 'R5', 'R6'].includes(x));
  const force = (s.force || []).length > 0;
  const kb = Number(profile?.kb) > 0;
  const gainage = ids.some((x) => ['R2', 'R3'].includes(x));
  const steps = [W.sautille, W.chevilles];
  if (s.adapted) return [W.chevilles, W.tibias, W.pont, W.deadbug].map((x) => ({ ...x, sec: 40 }));
  if (force) steps.push(W.charniere, kb ? W.halo : W.fentes, W.squatVide);
  if (gainage) steps.push(W.deadbug, W.pont);
  else if (!force) steps.push(W.pont, W.planche);
  if (ids.includes('R1')) steps.push(W.unipodal);
  if (explosive) steps.push(W.burpeeStep, W.tibias, W.sautsDoux);
  else steps.push(W.burpeeStep);
  return steps;
}
export const warmupMinutes = (list) => Math.round(list.reduce((n, x) => n + x.sec, 0) / 60);

// ——— Lecture du dosage (« 3 × 40 s par jambe », « 4 × 8 par jambe, KB lourde », « 2 × 4 min ») ———
function secOf(txt) {
  const m = txt.match(/(\d+)\s*min(?:\s*(\d+))?/);
  if (m) return Number(m[1]) * 60 + (Number(m[2]) || 0);
  const s = txt.match(/(\d+)\s*s\b/);
  return s ? Number(s[1]) : null;
}
export function parseDose(dose) {
  const parts = String(dose || '').split(/\s*\+\s*|,\s*(?=[^,]*\d+\s*[×x])/).map((x) => x.trim()).filter(Boolean);
  const blocks = [];
  for (const p of parts) {
    const m = p.match(/^(?:([A-Za-zÀ-ÿ' ]+?)\s+)?(\d+)\s*[×x]\s*(.+)$/);
    const lone = p.match(/^(\d+)\s*min(?:\s*(\d+))?/);
    if (!m && !lone) { if (blocks.length) blocks[blocks.length - 1].note = p; continue; }
    const sets = m ? Number(m[2]) : 1;
    const rest = m ? m[3] : p;
    const label = m?.[1] ? m[1].trim() : null;
    const head = rest.match(/^(\d+)\s*(min(?:\s*\d+)?|s\b|m\b)?/);
    let sec = null, reps = null, dist = null;
    if (head?.[2]?.startsWith('min') || head?.[2] === 's') sec = secOf(rest);
    else if (head?.[2] === 'm') dist = Number(head[1]);
    else if (head) reps = Number(head[1]);
    blocks.push({ label: label ? label.charAt(0).toUpperCase() + label.slice(1) : null, sets: Math.min(8, sets), sec, reps, dist, perSide: /par (jambe|côté|bras)|une jambe/.test(rest) || /^latérale/i.test(label || ''), raw: p, what: rest.replace(/^\d+(\s*min(\s*\d+)?|\s*s\b|\s*m\b)?\s*/, '').trim() });
  }
  return blocks.length ? blocks : [{ sets: 1, sec: null, reps: null, raw: dose }];
}

const REST = { livre: 20, kb: 60, force: 45 };
const EXPLO = ['R4', 'R5', 'R6'];

// Liste des étapes jouées par le lecteur
export function buildWorkout(s, state, trim = 0, opt = {}) {
  const st = strengthOf(state, s);
  const level = st.level;
  const steps = [];
  const warm = warmupFor(s, state.profile).slice(0, opt.warmMax || 99);
  warm.forEach((w, i) => steps.push({ kind: 'warm', nom: w.nom, anim: w.anim, sec: w.sec, cue: w.cue, info: `${i + 1}/${warm.length}` }));
  const circuit = mixedCircuit(s, state.profile, level).slice(0, opt.maxEx || 99);
  circuit.forEach((x, k) => {
    const ex = EXERCISES[x.id];
    if (!ex) return;
    const dose = ex.levels ? ex.levels[level] : ex.dose;
    const rest = EXPLO.includes(x.id) ? 60 : REST[x.src] || 45;
    const blocks = parseDose(dose);
    steps.push({ kind: 'prep', nom: ex.nom, anim: ex.anim, sec: k === 0 ? 15 : 0, dose, info: `Exercice ${k + 1}/${circuit.length}`, cue: ex.consignes?.[0] || ex.but || '' });
    blocks.forEach((b) => {
      const bAnim = (ex.blockAnims || []).find(([re]) => re.test(`${b.label || ''} ${b.raw}`))?.[1] || ex.anim;
      const sides = b.perSide ? [/côté/.test(b.raw) ? 'Côté gauche' : 'Jambe gauche', /côté/.test(b.raw) ? 'Côté droit' : 'Jambe droite'] : [null];
      const sets = Math.min(6, Math.max(Math.min(2, b.sets) - (trim > 3 ? 1 : 0), b.sets - trim) + (opt.extra || 0));
      for (let i = 1; i <= sets; i++) {
        sides.forEach((side, j) => {
          steps.push({
            kind: 'work', exId: x.id, nom: (ex.anims || []).find(([a]) => a === bAnim)?.[1] || ex.nom, anim: bAnim, dose,
            sec: b.sec || null, reps: b.reps, dist: b.dist, what: b.what, block: b.label,
            phases: ex.phases?.[level] && b.sec && ex.phases[level].reduce((n, p) => n + p[0], 0) === b.sec ? ex.phases[level] : null,
            info: `${b.label ? `${b.label} · ` : ''}Série ${i}/${sets}${side ? ` · ${side}` : ''}`,
            cue: ex.consignes?.[(i - 1) % (ex.consignes?.length || 1)] || '',
          });
          if (side && j === 0 && b.sec) steps.push({ kind: 'switch', nom: 'Change de côté', anim: bAnim, sec: 5, info: sides[1] });
        });
        if (i < sets) steps.push({ kind: 'rest', nom: 'Récupération', anim: bAnim, sec: rest, info: `Prochaine série : ${ex.nom}` });
      }
    });
    const next = circuit[k + 1] && EXERCISES[circuit[k + 1].id];
    if (next) steps.push({ kind: 'rest', nom: 'Récupération', anim: next.anim, sec: 40, info: `Ensuite : ${next.nom}`, next: next.nom });
  });
  steps.forEach((x, i) => { x.i = i; });
  if (!opt.fixed && trim < 3 && workoutMinutes(steps) > 48) {
    const short = buildWorkout(s, state, trim + 1);
    short.trimmed = true;
    return short;
  }
  return steps.filter((x) => !(x.kind === 'prep' && !x.sec)).map((x, i) => ({ ...x, i }));
}

export const workoutMinutes = (steps) => Math.round(steps.reduce((n, x) => n + (x.sec || (x.reps ? x.reps * 4 : 40)), 0) / 60);

// Deux formats pour le renfo : 20 min (peu de temps) ou 40 min (le temps de bien faire)
export function buildWorkoutFor(s, state, minutes) {
  if (minutes === 20) {
    const n = mixedCircuit(s, state.profile, strengthOf(state, s).level).length;
    for (let maxEx = n; maxEx >= 2; maxEx--) {
      for (let trim = 0; trim <= 4; trim++) {
        const w = buildWorkout(s, state, trim, { fixed: true, warmMax: 3, maxEx });
        if (workoutMinutes(w) <= 21) return Object.assign(w, { format: 20 });
      }
    }
    return Object.assign(buildWorkout(s, state, 4, { fixed: true, warmMax: 2, maxEx: 2 }), { format: 20 });
  }
  let best = buildWorkout(s, state, 0, { fixed: true });
  for (let extra = 1; extra <= 2 && workoutMinutes(best) < 36; extra++) {
    const w = buildWorkout(s, state, 0, { fixed: true, extra });
    if (workoutMinutes(w) > 44) break;
    best = w;
  }
  for (let trim = 1; trim <= 3 && workoutMinutes(best) > 44; trim++) best = buildWorkout(s, state, trim, { fixed: true });
  return Object.assign(best, { format: 40 });
}
