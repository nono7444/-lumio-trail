// Explication d'une séance : comment la faire, à quelle allure, sur quel terrain.
import { parseMain } from './intervals.js';

// RE (ressenti 1-10) → % de VMA et % de FC max (tableaux du livre : zones et seuils)
const RE_TABLE = [
  { re: 4, vma: [60, 65], fc: [60, 70], label: 'très facile, tu peux parler sans souci' },
  { re: 5, vma: [65, 70], fc: [65, 75], label: 'facile, conversation possible' },
  { re: 6, vma: [70, 78], fc: [75, 82], label: 'confortable, phrases courtes' },
  { re: 7, vma: [80, 85], fc: [85, 88], label: 'soutenu (seuil 1), quelques mots' },
  { re: 8, vma: [88, 92], fc: [88, 92], label: 'dur (seuil 2), respiration forte' },
  { re: 9, vma: [93, 97], fc: [92, 96], label: 'très dur, proche du max' },
  { re: 10, vma: [98, 105], fc: [96, 100], label: 'maximal' },
];

const reRange = (re) => { const [a, b] = String(re || '').split('-').map(Number); return a ? [a, b || a] : null; };
const rowFor = (n) => RE_TABLE.find((r) => r.re === Math.max(4, Math.min(10, Math.round(n))));

export function vmaOf(state) {
  const t = [...(state.tests || [])].reverse().find((x) => x.type === 'vma6');
  return t ? Number(t.value) / 100 : Number(state.profile?.vma) || null;
}
export function fcMaxOf(profile) {
  return Number(profile?.hrMax) || (profile?.age ? Math.round(208 - 0.7 * Number(profile.age)) : null);
}

const pace = (kmh) => { const sec = 3600 / kmh; return `${Math.floor(sec / 60)}'${String(Math.round(sec % 60)).padStart(2, '0')}`; };

// Cible d'effort pour un ressenti donné
export function target(re, vma, fcMax) {
  const r = reRange(re);
  if (!r) return null;
  const lo = rowFor(r[0]);
  const hi = rowFor(r[1]);
  return {
    re: r[0] === r[1] ? `${r[0]}` : `${r[0]}-${r[1]}`,
    feel: hi.label,
    vma: `${lo.vma[0]}-${hi.vma[1]} % VMA`,
    pace: vma ? `${pace((vma * hi.vma[1]) / 100)} à ${pace((vma * lo.vma[0]) / 100)} /km` : null,
    hr: fcMax ? `${Math.round((fcMax * lo.fc[0]) / 100)}-${Math.round((fcMax * hi.fc[1]) / 100)} bpm` : null,
  };
}

export function explain(s, state) {
  if (!['I', 'S'].includes(s.code)) return null;
  const t = `${s.contenu} ${s.detail || ''}`.toLowerCase();
  const vma = vmaOf(state);
  const fcMax = fcMaxOf(state.profile);
  const slope = (s.contenu.match(/(\d+\s*-\s*\d+)\s*%/) || [])[1];
  const how = [];
  let kind = 'Fractionné';
  let terrain = 'Plat, piste ou sentier roulant';

  if (t.includes('myo cross')) {
    kind = 'Myo Cross Max';
    terrain = `Côte raide ou escaliers ${slope ? `(${slope.replace(/\s/g, '')} %)` : '(15-30 %)'}, un mur ou un arbre en bas`;
    how.push('Monte le plus vite possible sur la durée indiquée.', 'Redescends en trottinant.', 'En bas : position de la chaise dos au mur, aussi longtemps que la montée.', 'Enchaîne sans pause supplémentaire.');
  } else if (t.includes('jerk en côte') || (t.includes('jerk') && t.includes('côtes'))) {
    kind = 'Jerk en côte';
    terrain = 'Côte d’environ 150 m (≈ 40 s de montée), pente 5-10 %';
    how.push('Monte à ~95 % en restant lucide, redescends aussitôt.', 'Les récups raccourcissent au fil des blocs : c’est voulu.', 'Note ton chrono de montée pour suivre tes progrès.');
  } else if (t.includes('côte longue') || t.includes('up and down')) {
    kind = 'Côtes longues';
    terrain = `Côte de 1 à 3 km, ${slope ? `${slope.replace(/\s/g, '')} %` : '10-15 %'} de moyenne, pas trop technique`;
    how.push('Monte souplement, sans à-coups, à petits pas quand ça grimpe.', 'Fais la 2e moitié de la montée un peu plus vite que la 1re.', 'Pas « à bloc » : tu dois pouvoir courir tout du long.', 'Redescends facilement en respirant bien : c’est ta récup.');
  } else if (t.includes('côte')) {
    kind = 'Côtes courtes';
    terrain = `Côte régulière ${slope ? `de ${slope.replace(/\s/g, '')} %` : 'de 5-10 %'}, assez longue pour la durée d’effort`;
    how.push('Monte vite et relâché : buste droit, bras actifs, appuis courts.', 'Redescends en footing tranquille : la descente est la récup.');
  } else if (t.includes('jerk')) {
    kind = 'Jerk';
    terrain = 'Plat, gazon ou sentier';
    how.push('Efforts courts à 90-95 %, récup active rapide de même durée.', 'Bien doser dès le début : la récup « pincée » rend les dernières répétitions dures.');
  } else if (t.includes('pyramide')) {
    kind = 'Pyramide';
    how.push('Les durées montent puis redescendent : garde de la marge sur les plus longues.', 'Plus vite sur les durées courtes, plus contrôlé sur les longues.');
  } else if (t.includes('vallonné')) {
    kind = 'Fractionné vallonné';
    terrain = 'Parcours vallonné : petites côtes et descentes enchaînées';
    how.push('Garde le même effort (RE) en montée et sur le plat : l’allure baisse en côte, c’est normal.', 'Profite des descentes pour relancer sans freiner.');
  } else if (s.code === 'S') {
    kind = 'Seuil';
    how.push('Effort soutenu mais régulier : tu dois pouvoir tenir toute la répétition à la même allure.', 'Récup active (footing), sans t’arrêter.');
  } else {
    kind = 'Fractionné court';
    how.push('Pars progressivement sur la 1re répétition, puis tiens la même allure jusqu’à la dernière.', 'Récup en trottinant, sans t’arrêter.');
  }
  if (s.option) how.push('« Option » : si tu es fatigué, remplace le corps de séance par un footing facile.');

  const main = parseMain(s.detail || '');
  const effortRe = s.re || '7-8';
  const recRe = (s.contenu.match(/récup[^+]*?RE\s?(\d\/\d)/i) || s.contenu.match(/\/\s*\d+["']\s*RE\s?(\d\/\d)/) || [])[1]?.replace('/', '-') || '4-5';
  return {
    kind,
    terrain,
    how,
    main,
    effort: target(effortRe, vma, fcMax),
    recovery: target(recRe, vma, fcMax),
    warm: target('5-6', vma, fcMax),
    missing: !vma ? 'Fais le test de 6 min (Profil > Tests) pour voir tes allures en min/km.' : null,
  };
}

// Profil de la séance (barres) : échauffement, répétitions, retour au calme
export function workoutBars(s) {
  const warm = Number((s.contenu.match(/(\d+)(?:-\d+)?'\s*(?:de\s*)?footing/) || [])[1]) || (s.code === 'E' ? 0 : 20);
  if (!['I', 'S'].includes(s.code)) return [{ min: s.minutes || 45, h: s.code === 'X' ? 0.3 : 0.4 }];
  const m = parseMain(s.detail || '');
  const bars = [{ min: warm, h: 0.35 }];
  if (m) {
    const sets = m.sets || 1;
    const reps = Math.min(m.reps, Math.floor(24 / sets) || 1);
    for (let k = 0; k < sets; k++) {
      for (let i = 0; i < reps; i++) { bars.push({ min: m.on / 60, h: s.code === 'S' ? 0.75 : 0.95, hill: m.hill }); if (i < reps - 1) bars.push({ min: m.off / 60, h: 0.25 }); }
      if (k < sets - 1) bars.push({ min: (m.setRest || 180) / 60, h: 0.35 });
    }
  } else {
    bars.push({ min: Math.max(15, (s.minutes || 60) - warm - 10), h: s.code === 'S' ? 0.72 : 0.85 });
  }
  bars.push({ min: 10, h: 0.25 });
  return bars;
}

// Cibles chiffrées envoyées au serveur pour le débrief (allures en s/km, FC en bpm)
function numTarget(re, vma, fcMax) {
  const r = reRange(re);
  if (!r) return null;
  const lo = rowFor(r[0]);
  const hi = rowFor(r[1]);
  const out = { re: `${r[0]}-${r[1]}` };
  if (vma) { out.paceMin = Math.round(3600 / ((vma * hi.vma[1]) / 100)); out.paceMax = Math.round(3600 / ((vma * lo.vma[0]) / 100)); }
  if (fcMax) { out.hrMin = Math.round((fcMax * lo.fc[0]) / 100); out.hrMax = Math.round((fcMax * hi.fc[1]) / 100); }
  return out;
}
export function analysisTargets(s, state) {
  const vma = vmaOf(state);
  const fcMax = fcMaxOf(state.profile);
  const ex = explain(s, state);
  const main = ex?.main || null;
  return {
    reps: main ? main.reps * (main.sets || 1) : null,
    repSec: main?.on || null,
    work: ex ? numTarget(s.re || '7-8', vma, fcMax) : null,
    easy: numTarget(['E', 'X', 'L'].includes(s.code) ? (s.re || '5-6') : '5-6', vma, fcMax),
    vma, fcMax,
  };
}
