// Séance de course guidée à la voix : footing, gammes, fractionné, retour au calme.
import { isHilly } from './paceContext.js';
import { explain, fcMaxOf, target, vmaOf } from './explain.js';
import { parseMain } from './intervals.js';
import { spokenDur, spokenPace } from './voice.js';

// Gammes simples (≤ 5 min) — faites après quelques minutes de footing pour être chaud
export const GAMMES = [
  { id: 'genoux', nom: 'Montées de genoux', anim: 'genoux', sec: 30, cue: 'Genoux à hauteur de hanches, appuis brefs sur l’avant du pied, bras actifs. Avance doucement.' },
  { id: 'talons', nom: 'Talons-fesses', anim: 'talonsFesses', sec: 30, cue: 'Talons vers les fesses, genoux vers le sol, petite foulée rapide.' },
  { id: 'griffes', nom: 'Griffés', anim: 'griffes', sec: 30, cue: 'Jambe presque tendue, le pied « griffe » le sol sous toi et le tire vers l’arrière.' },
  { id: 'tendues', nom: 'Jambes tendues', anim: 'jambesTendues', sec: 30, cue: 'Jambes tendues, pointes relevées, petits rebonds rapides. Gainé.' },
];
const ACCEL = { nom: 'Accélération progressive', anim: 'course', sec: 20, cue: 'Pars en footing et accélère jusqu’à ~90 % sur la fin, foulée relâchée.' };
const WALK = 15; // récup en marchant entre deux gammes

const footPace = (re, vma) => target(re, vma)?.pace?.replace(' /km', '') || null;
// « 5'50 à 6'20 » → texte oral
const sayRange = (p) => (p ? p.split(' à ').map(spokenPace).join(' à ') : '');

function gammesSteps() {
  const out = [];
  GAMMES.forEach((g, k) => {
    out.push({ kind: 'drill', nom: g.nom, anim: g.anim, sec: g.sec, cue: g.cue, info: `Gammes ${k + 1}/${GAMMES.length + 1}`, say: `${g.nom}, ${spokenDur(g.sec)}.` });
    out.push({ kind: 'rest', nom: 'Retour en marchant', anim: 'course', sec: WALK, cue: 'Reviens en marchant, respire.', info: 'Gammes', say: 'Retour en marchant.' });
  });
  for (let r = 1; r <= 2; r++) {
    out.push({ kind: 'drill', ...ACCEL, info: `Gammes 5/5 · ${r}/2`, say: `Accélération progressive, ${spokenDur(ACCEL.sec)}.` });
    out.push({ kind: 'rest', nom: 'Retour en marchant', anim: 'course', sec: 25, cue: 'Récupère bien avant la suite.', info: 'Gammes', say: 'Récupère en marchant.' });
  }
  return out;
}

const warmMinutes = (s) => Number((String(s.contenu).match(/(\d+)(?:-\d+)?'\s*(?:de\s*)?footing/) || [])[1]) || 20;

// Liste des étapes de la séance
export function buildRun(s, state, { gammes = true } = {}) {
  const vma = vmaOf(state);
  const ex = explain(s, state);
  const steps = [];
  const hilly = isHilly(s);
  const fcMax = fcMaxOf(state.profile);
  const hr = target(s.re || '5-6', vma, fcMax)?.hr;
  const easyPace = hilly ? null : s.paces?.easy || footPace(s.code === 'E' ? s.re || '5-6' : '5-6', vma);
  const foot = (nom, min, info, pace = easyPace) => steps.push({
    kind: 'run', nom, anim: 'course', sec: Math.round(min * 60), pace, info,
    cue: pace ? `Allure ${pace} /km, en aisance respiratoire.` : hilly ? `En nature : ${hr ? `FC ${hr}, ` : ''}tu dois pouvoir parler. Marche dans les montées raides, relâche en descente.` : 'Allure facile : tu peux parler.',
    say: `${nom}, ${spokenDur(min * 60)}${pace ? `, allure ${sayRange(pace)}` : hilly ? `, au ressenti${hr ? `, fréquence cardiaque ${hr.replace('-', ' à ').replace('bpm', '')}` : ''}. Marche dans les montées raides` : ', allure facile'}.`,
  });
  const withGammes = gammes && !s.adapted;

  if (s.code === 'E' || s.code === 'X') {
    const total = Math.max(15, s.minutes || 40);
    if (withGammes && total >= 25) {
      foot('Footing d’échauffement', 6, 'Avant les gammes');
      steps.push(...gammesSteps());
      foot(s.title, total - 6 - 5, 'Corps de séance');
    } else foot(s.title, total, 'Corps de séance');
    return finish(steps);
  }

  // Fractionné / seuil
  const warm = warmMinutes(s);
  if (withGammes) {
    foot('Footing d’échauffement', Math.min(8, warm), 'Échauffement');
    steps.push(...gammesSteps());
    if (warm - 8 > 2) foot('Footing d’échauffement (suite)', warm - 8, 'Échauffement');
  } else foot('Footing d’échauffement', warm, 'Échauffement');

  const main = s.main || parseMain(s.detail);
  const onPace = s.paces?.on || ex?.effort?.pace?.replace(' /km', '') || null;
  const offPace = s.paces?.off || ex?.recovery?.pace?.replace(' /km', '') || null;
  if (main) {
    const sets = main.sets || 1;
    for (let set = 1; set <= sets; set++) {
      for (let r = 1; r <= main.reps; r++) {
        const what = main.hill ? 'Côte' : 'Vite';
        steps.push({
          kind: 'work', nom: main.hill ? `Montée ${r}/${main.reps}` : `Répétition ${r}/${main.reps}`, anim: 'course', sec: main.on,
          pace: main.hill ? null : onPace, info: `${sets > 1 ? `Série ${set}/${sets} · ` : ''}${spokenDur(main.on)}`,
          cue: main.hill ? 'Monte vite et relâché, bras actifs, appuis courts.' : `Tiens ${onPace ? `${onPace} /km` : 'l’allure cible'}, foulée relâchée.`,
          say: `${what} ! ${spokenDur(main.on)}${!main.hill && onPace ? `, allure ${sayRange(onPace)}` : ''}.`,
          short: `${spokenDur(main.on)}${!main.hill && onPace ? ` à ${sayRange(onPace).split(' à ')[0]}` : ''}`,
        });
        const last = r === main.reps;
        const off = last && set < sets ? main.setRest || 180 : main.off;
        if (!(last && set === sets)) {
          steps.push({
            kind: 'rest', nom: main.hill ? 'Redescente en trottinant' : 'Récupération', anim: 'course', sec: off,
            pace: main.hill ? null : offPace, info: last ? 'Récup entre les séries' : `Récup ${r}/${main.reps}`,
            cue: main.hill ? 'Redescends en footing tranquille.' : 'Trottine, ne t’arrête pas.',
            say: `Récupération, ${spokenDur(off)}${main.offWalk ? ' en marchant' : ', en trottinant'}.`,
            short: `${spokenDur(off)} de récupération`,
          });
        }
      }
    }
  } else {
    const rest = Math.max(10, (s.minutes || 60) - warm - 10);
    steps.push({ kind: 'work', nom: s.title, anim: 'course', sec: rest * 60, pace: onPace, info: 'Corps de séance', cue: s.detail || s.contenu, say: `Corps de séance, ${spokenDur(rest * 60)}${onPace ? `, allure ${sayRange(onPace)}` : ''}. ${s.detail || ''}` });
  }
  foot('Retour au calme', 10, 'Fin de séance');
  return finish(steps);
}

function finish(steps) {
  return steps.map((x, i) => ({ ...x, i }));
}

// Ce que la voix annonce 30 s avant un changement d'étape
export function preview(next, after) {
  if (!next) return 'Dans 30 secondes, fin de la séance.';
  if (next.kind === 'work' && next.short) {
    return `Dans 30 secondes : ${next.short}${after?.kind === 'rest' && after.short ? `, puis ${after.short}` : ''}.`;
  }
  if (next.kind === 'drill') return `Dans 30 secondes : ${next.nom.toLowerCase()}.`;
  if (next.kind === 'run') return `Dans 30 secondes : ${next.nom.toLowerCase()}.`;
  return null;
}

export const runMinutes = (steps) => Math.round(steps.reduce((n, x) => n + (x.sec || 0), 0) / 60);

// Résumé lisible de la séance (pour l'écran de départ)
export function summary(steps) {
  const out = [];
  let k = 0;
  while (k < steps.length) {
    const x = steps[k];
    if (x.kind === 'drill' || (x.kind === 'rest' && x.info === 'Gammes')) {
      let sec = 0;
      while (k < steps.length && (steps[k].kind === 'drill' || (steps[k].kind === 'rest' && steps[k].info === 'Gammes'))) { sec += steps[k].sec; k++; }
      out.push({ label: 'Gammes', text: `${Math.round(sec / 60)} min (genoux, talons-fesses, griffés, jambes tendues, 2 accélérations)` });
      continue;
    }
    if (x.kind === 'work') {
      const reps = [];
      while (k < steps.length && (steps[k].kind === 'work' || (steps[k].kind === 'rest' && steps[k].info !== 'Gammes'))) { if (steps[k].kind === 'work') reps.push(steps[k]); k++; }
      const rest = steps.find((y) => y.kind === 'rest' && y.i > reps[0].i && y.info !== 'Gammes');
      const dur = (sec) => (sec >= 60 ? `${Math.round(sec / 60)}'` : `${sec}"`);
      out.push({ label: 'Corps de séance', text: `${reps.length} × ${dur(reps[0].sec)}${reps[0].pace ? ` à ${reps[0].pace.split(' à ')[0]}/km` : ''}${rest && reps.length > 1 ? `, récup ${dur(rest.sec)}` : ''}` });
      continue;
    }
    out.push({ label: x.nom, text: `${Math.round(x.sec / 60)} min${x.pace ? ` · ${x.pace}/km` : ''}` });
    k++;
  }
  return out;
}
