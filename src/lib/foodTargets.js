// Objectifs nutritionnels du jour : dépense estimée + séances du jour + objectif (maintien, sèche, prise).
// Métabolisme de base : Mifflin-St Jeor. Dépense des séances : MET (Compendium des activités physiques).
// Protéines : 1,6 g/kg (maintien) à 2 g/kg (sèche, pour garder le muscle). Glucides selon la charge
// du jour (recommandations ACSM / ISSN pour les sports d'endurance). Lipides : le reste, au moins 0,8 g/kg.

export const FOOD_GOALS = [
  { value: 'seche', label: 'Sèche', desc: 'Perdre du gras sans perdre de muscle : ~15 % sous ta dépense (500 kcal max), protéines hautes.' },
  { value: 'maintien', label: 'Maintien', desc: 'Garder ton poids et bien récupérer.' },
  { value: 'prise', label: 'Prise de muscle', desc: '~10 % au-dessus de ta dépense, avec le renfo.' },
];
export const ACTIVITIES = [
  { value: 'assis', label: 'Assis', factor: 1.3, desc: 'Travail de bureau' },
  { value: 'debout', label: 'Debout', factor: 1.45, desc: 'Souvent debout, marche' },
  { value: 'physique', label: 'Physique', factor: 1.6, desc: 'Métier physique' },
];
export const MEALS = ['Petit-déjeuner', 'Déjeuner', 'Collation', 'Dîner'];

const reMid = (re) => { const [a, b] = String(re || '5').split('-').map(Number); return b ? (a + b) / 2 : a || 5; };
const MET = { E: 9, I: 10.5, S: 10, C: 11, M: 5, R: 5, X: 6.5 };

export function sessionKcal(s, weight) {
  const met = s.code === 'O' ? (reMid(s.re) >= 6.5 ? 8 : 5) : MET[s.code] || 7;
  return Math.round(((met - 1) * weight * (s.minutes || 0)) / 60);
}

export function dayTargets(profile, sessions, settings = {}) {
  const w = Number(profile?.weight) || 70;
  const h = Number(profile?.height) || 175;
  const age = Number(profile?.age) || 35;
  const bmr = 10 * w + 6.25 * h - 5 * age + (profile?.sex === 'f' ? -161 : 5);
  const act = ACTIVITIES.find((a) => a.value === settings.activity) || ACTIVITIES[0];
  const sport = sessions.reduce((n, s) => n + sessionKcal(s, w), 0);
  const tdee = Math.round(bmr * act.factor + sport);
  const goal = settings.goal || 'maintien';
  const kcal = goal === 'seche' ? tdee - Math.min(500, Math.round(tdee * 0.15)) : goal === 'prise' ? Math.round(tdee * 1.1) : tdee;
  const p = Math.round(w * (goal === 'seche' ? 2 : goal === 'prise' ? 1.8 : 1.6));
  const hard = sessions.some((s) => ['I', 'S', 'C'].includes(s.code) || (s.minutes || 0) >= 75);
  const run = sessions.some((s) => s.code !== 'M');
  const cPerKg = hard ? 6 : run ? 5 : 3.5;
  let c = Math.round(w * cPerKg * (goal === 'seche' ? 0.85 : 1));
  let f = Math.round((kcal - p * 4 - c * 4) / 9);
  const fMin = Math.round(w * 0.8);
  if (f < fMin) { f = fMin; c = Math.max(Math.round(w * 2.5), Math.round((kcal - p * 4 - f * 9) / 4)); }
  return { kcal, p, c, f, tdee, sport, bmr: Math.round(bmr) };
}

export const sumItems = (items) => items.reduce((t, x) => ({ kcal: t.kcal + x.kcal, p: t.p + x.p, c: t.c + x.c, f: t.f + x.f }), { kcal: 0, p: 0, c: 0, f: 0 });

// Conseil simple d'après ce qui est déjà mangé
export function advice(tot, tgt, isToday) {
  const tips = [];
  const left = tgt.kcal - tot.kcal;
  if (tot.p < tgt.p * 0.7 && isToday) tips.push(`Il te manque ${Math.round(tgt.p - tot.p)} g de protéines : skyr, œufs, poulet, thon ou tofu au prochain repas.`);
  if (tot.c < tgt.c * 0.6 && tgt.c > 300 && isToday) tips.push('Grosse journée d’entraînement : ajoute des féculents (riz, pâtes, pain) pour bien recharger.');
  if (left < -150) tips.push(`Tu dépasses ton objectif de ${-left} kcal. Pas grave sur un jour : regarde la moyenne de la semaine.`);
  if (tot.f > tgt.f * 1.3) tips.push('Beaucoup de matières grasses aujourd’hui : vise des cuissons simples et des sauces légères.');
  return tips;
}
