// Connaissances tirées du livre (reformulées) et des études récentes.

export const FORMATS = {
  court: { label: 'Trail court', range: '< 42 km', weeks: 12 },
  long: { label: 'Trail long', range: '42-80 km', weeks: 27 },
  ultra: { label: 'Ultra', range: '> 80 km', weeks: 27 },
  route10: { label: '10 km route', range: '10 km', weeks: 10 },
  marathon: { label: 'Marathon', range: '42,195 km', weeks: 16 },
};

export const LEVELS = [
  { id: 'initie', label: 'Initié', desc: 'Tu cours 1 h sans t’arrêter, 1 à 2 ans de trail. Objectif : découvrir et finir tes courses.' },
  { id: 'expert', label: 'Expert', desc: '2 à 3 h à bon rythme, 3-4 ans de trail, au moins une course de ~70 km. Objectif : progresser et bien te classer.' },
  { id: 'performer', label: 'Performer', desc: '5 à 10 ans de pratique, tu gères parfaitement tes courses. Objectif : la performance.' },
];

export const BLOCS = {
  B: { label: 'Préparation générale', color: '#6b7280', desc: 'Construire la base avant le plan : footings faciles, renfo, sortie longue.' },
  D: { label: 'Développement', color: '#64748b', desc: 'Améliorer le cardio et l’accélération : fractionnés courts sur plat ou en côte.' },
  S: { label: 'Spécifique', color: '#3b82f6', desc: 'Se rapprocher de la course : montées, enchaînements montée-descente, côtes longues.' },
  A: { label: 'Affûtage', color: '#38bdf8', desc: 'Garder la qualité, baisser le volume pour arriver frais.' },
  R: { label: 'Régénération', color: '#22c55e', desc: 'Récupérer physiquement et mentalement pour assimiler le travail.' },
  CP: { label: 'Course de préparation', color: '#f97316', desc: 'Une course de 20 à 40 km pour se tester.' },
  C: { label: 'Compétition', color: '#ef4444', desc: 'Semaine de la course objectif.' },
  BL: { label: 'Adapté (douleur)', color: '#eab308', desc: 'Semaine adaptée à ta douleur.' },
  L: { label: 'Entraînement libre', color: '#34e2a6', desc: 'Pas d’objectif : on garde la forme sans s’épuiser (le livre : garder au moins 1/3 de la charge), avec une semaine plus légère toutes les 4 semaines.' },
  LR: { label: 'Semaine légère', color: '#22c55e', desc: 'Semaine plus facile pour assimiler.' },
};

export const CODES = {
  I: { label: 'Intensité', color: '#ef4444', intense: true },
  S: { label: 'Soutenu', color: '#f97316', intense: true },
  R: { label: 'Renfo', color: '#3b82f6', intense: false },
  M: { label: 'Renfo', color: '#60a5fa', intense: false },
  E: { label: 'Endurance', color: '#22c55e', intense: false },
  C: { label: 'Course', color: '#dc2626', intense: true },
  X: { label: 'Récup active', color: '#a3a3a3', intense: false },
  O: { label: 'Autre sport', color: '#c084fc', intense: false },
};

export const INJURY_ZONES = [
  { id: 'cheville', label: 'Cheville' },
  { id: 'achille', label: 'Tendon d’Achille' },
  { id: 'mollet', label: 'Mollet' },
  { id: 'tibia', label: 'Tibia (périostite)' },
  { id: 'genou', label: 'Genou' },
  { id: 'ischio', label: 'Ischios / cuisse' },
  { id: 'hanche', label: 'Hanche / fessier' },
  { id: 'dos', label: 'Dos' },
  { id: 'pied', label: 'Pied (voûte, orteils)' },
  { id: 'autre', label: 'Autre' },
];

// Propose un niveau à partir du profil (critères du livre).
export function suggestLevel(p) {
  const years = Number(p.years) || 0;
  const longest = Number(p.longestKm) || 0;
  const hours = Number(p.longestHours) || 0;
  if (years >= 5 && longest >= 70 && p.wantsPerf) return 'performer';
  if (years >= 3 && (longest >= 60 || hours >= 6)) return 'expert';
  return 'initie';
}

export function formatFor(distance) {
  const d = Number(distance) || 0;
  if (d > 80) return 'ultra';
  if (d >= 42) return 'long';
  return 'court';
}

// Vitesse « km-effort » moyenne en course (1 km-effort = 1 km + 100 m D+), pour estimer la durée.
const KME_SPEED = { initie: 5.5, expert: 7, performer: 8.5 };
export function raceHours(goal, level) {
  const kme = (Number(goal.distance) || 0) + (Number(goal.dplus) || 0) / 100;
  let h = kme / (KME_SPEED[level] || 6);
  if (kme > 100) h *= 1.15; // la nuit et la fatigue ralentissent les très longs efforts
  return Math.max(0.5, h);
}

// ——— Nutrition (repères consensus ACSM / revues récentes, à adapter avec un pro) ———
export function dailyCarbs(weight, load) {
  const w = Number(weight) || 70;
  const r = { repos: [3, 5], modere: [5, 7], gros: [6, 10] }[load] || [5, 7];
  return [Math.round(w * r[0]), Math.round(w * r[1])];
}

export function racePlan(goal, level, weight) {
  const h = raceHours(goal, level);
  let carbs;
  if (h < 1) carbs = [0, 30];
  else if (h < 2.5) carbs = [30, 60];
  else if (h < 15) carbs = [60, 90];
  else carbs = [60, 90];
  const water = [400, 800];
  const sodium = [300, 600];
  const mid = (carbs[0] + carbs[1]) / 2;
  return {
    hours: h,
    carbs,
    water,
    sodium,
    totalCarbs: Math.round(mid * h),
    gels: Math.round((mid * h) / 25),
    bottles: Math.round(((water[0] + water[1]) / 2) * h / 500),
    tips: [
      h >= 1 ? 'Commence à manger et boire dès la première heure, toutes les 20 min, sans attendre la faim.' : 'Effort court : pas besoin de manger, bois à ta soif.',
      h >= 2.5 ? 'Au-delà de 60 g/h, mélange glucose et fructose (boisson + gels) pour mieux absorber.' : null,
      h >= 4 ? 'Alterne sucré et salé ; ajoute un peu de protéines et du vrai repas aux ravitos.' : null,
      h >= 15 ? 'Ultra : varie textures et goûts, raisonne en plaisir alimentaire pour continuer à manger la nuit.' : null,
      'Entraîne ton estomac : teste ces quantités pendant tes sorties longues, jamais pour la première fois le jour J.',
      'Par forte chaleur, monte vers 800 ml/h et pense au sodium (pastilles, boisson iso).',
      '48-72 h avant : plus de féculents, moins de fibres et de graisses.',
    ].filter(Boolean),
  };
}

// Zones d'allure à partir de la VMA (tableaux SV1/SV2 du livre)
export function paceZones(vma) {
  const v = Number(vma);
  if (!v) return null;
  const pace = (pct) => {
    const kmh = (v * pct) / 100;
    const sec = 3600 / kmh;
    return `${Math.floor(sec / 60)}'${String(Math.round(sec % 60)).padStart(2, '0')}`;
  };
  return [
    { label: 'Footing (RE 4-6)', pct: '60-70 %', pace: `${pace(70)} – ${pace(60)}/km` },
    { label: 'Seuil 1 (RE 7-8)', pct: '80-85 %', pace: `${pace(85)} – ${pace(80)}/km` },
    { label: 'Seuil 2 (RE 8-9)', pct: '90-95 %', pace: `${pace(95)} – ${pace(90)}/km` },
    { label: 'VMA (RE 9-10)', pct: '100 %', pace: `${pace(100)}/km` },
  ];
}

export const SCIENCE_NOTES = [
  { t: 'Intensités', d: 'Le modèle polarisé (≈ 80 % facile) améliore surtout la VO2max ; il n’est pas supérieur sur les autres critères. Le mélange du livre (polarisé + seuil) est cohérent. (Oliveira et al., Sports Med 2024)' },
  { t: 'Renforcement', d: 'Charges lourdes, pliométrie et leur combinaison améliorent l’économie de course ; le gainage seul ne suffit pas pour ça. D’où les séances force kettlebell ajoutées. (Sports Med 2024, 31 études)' },
  { t: 'Blessures', d: 'Elles viennent surtout d’une charge qui monte trop vite sur 3-4 semaines. Règle de la douleur : ≤ 3/10 pendant l’effort, qui passe en moins d’1 h, pas pire le lendemain.' },
  { t: 'Nutrition', d: '30-60 g de glucides/h au-delà d’1 h, jusqu’à 90 g/h au-delà de 2 h 30 ; 400-800 ml d’eau/h selon la chaleur ; entraîner l’estomac pendant les sorties longues.' },
];
