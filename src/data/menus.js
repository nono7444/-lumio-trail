// Menus simples de la semaine, calés sur la charge de chaque jour (repères ACSM / La Clinique du Coureur :
// plus de glucides les jours durs et la veille des sorties longues, des protéines à chaque repas).
// Portions pour la personne qui s'entraîne ; à multiplier pour la famille.

const STARCH = [
  { n: 'pâtes', raw: true },
  { n: 'riz', raw: true },
  { n: 'pommes de terre', raw: false },
  { n: 'semoule', raw: true },
  { n: 'pâtes complètes', raw: true },
  { n: 'riz basmati', raw: true },
  { n: 'patate douce', raw: false },
];
const BY_LEN = [...STARCH].sort((a, b) => b.n.length - a.n.length);
const PROTEIN = ['thon', 'poulet', 'œufs', 'poulet', 'dinde', 'bœuf haché 5 %', 'saumon'];
const VEG = ['courgettes', 'haricots verts', 'brocoli', 'carottes', 'poêlée de légumes', 'épinards', 'ratatouille'];

// Type de journée d'après les séances prévues
export function dayLoad(sessions) {
  if (!sessions.length) return 'repos';
  let lvl = 'leger';
  for (const s of sessions) {
    if (s.code === 'C') return 'course';
    if (s.code === 'L' || s.code === 'I' || s.code === 'S' || (s.minutes || 0) >= 75) lvl = 'gros';
    else if (lvl !== 'gros' && s.code !== 'M') lvl = 'modere';
  }
  return lvl;
}

export const LOAD_LABEL = { repos: 'Repos', leger: 'Léger', modere: 'Entraînement', gros: 'Grosse séance', course: 'Course' };
const CARBS_PER_KG = { repos: 4, leger: 4.5, modere: 5.5, gros: 7, course: 8 };

// Grammes de féculents (cru pour pâtes/riz/semoule, cuit pour pommes de terre) pour un repas
function starchGrams(st, weight, load, share) {
  const carbs = (Number(weight) || 70) * CARBS_PER_KG[load] * share; // glucides apportés par le féculent du repas
  const g = st.raw ? carbs / 0.72 : carbs / 0.18;
  return Math.min(st.raw ? 160 : 500, Math.round(g / 10) * 10);
}

export function weekMenus(days, weight) {
  // days : [{ date, sessions, tomorrowLong }]
  const w = Number(weight) || 70;
  const meat = Math.round((w * 1.8) / 10) * 10; // ~120-140 g de viande / poisson cuit
  return days.map((d, i) => {
    const load = d.tomorrowLong && d.load !== 'course' ? (d.load === 'repos' ? 'modere' : 'gros') : d.load;
    const k = (new Date(`${d.date}T12:00:00`).getDay() + 6) % 7;
    const st1 = STARCH[k], st2 = STARCH[(k + 3) % 7];
    const p1 = PROTEIN[k], p2 = PROTEIN[(k + 4) % 7];
    const v1 = VEG[k], v2 = VEG[(k + 2) % 7];
    const hard = load === 'gros' || load === 'course';
    const meals = [
      { t: 'Petit-déj', items: [`Flocons d'avoine ${hard ? 80 : 50} g + lait ou yaourt`, 'Un fruit', hard ? 'Pain nordique + miel' : 'Pain nordique ou complet'] },
      { t: 'Déjeuner', items: [p1 === 'thon' ? `Salade de ${st1.n} au thon (${starchGrams(st1, w, load, 0.2)} g ${st1.raw ? 'crus' : ''})` : `${cap(st1.n)} ${starchGrams(st1, w, load, 0.2)} g${st1.raw ? ' (cru)' : ''}`, p1 === 'thon' ? 'Tomates, maïs, filet d’huile d’olive' : `${cap(p1)} ${p1 === 'œufs' ? '3 œufs' : `${meat} g`}`, `${cap(v1)} à volonté`] },
      { t: 'Collation', items: hard ? ['Banane + yaourt ou fromage blanc', 'Poignée d’amandes'] : load === 'repos' ? ['Fruit + fromage blanc'] : ['Fruit + poignée d’amandes'] },
      { t: 'Dîner', items: [`${cap(st2.n)} ${starchGrams(st2, w, load, d.tomorrowLong ? 0.25 : 0.18)} g${st2.raw ? ' (cru)' : ''}`, `${cap(p2)} ${p2 === 'œufs' ? '2-3 œufs' : `${meat} g`}`, `${cap(v2)}`] },
    ];
    if (hard && load !== 'course') meals.splice(2, 0, { t: 'Après la séance', items: ['Dans l’heure : lait chocolaté ou yaourt + fruit (glucides + protéines)'] });
    if (load === 'course') meals.splice(0, 1, { t: 'Matin de course (3 h avant)', items: ['Pain blanc + confiture ou riz au lait, banane', 'Pas de nouveauté, peu de fibres'] });
    const note = d.tomorrowLong ? 'Veille de grosse sortie : un peu plus de féculents ce soir, moins de légumes crus.' : load === 'repos' ? 'Jour de repos : assiette moitié légumes, féculents en petite portion.' : null;
    return { date: d.date, load, meals, note, i };
  });
}

// Liste de courses de la semaine (quantités indicatives pour 1 personne)
export function shoppingList(menus) {
  const counts = new Map();
  const add = (k, n = 1) => counts.set(k, (counts.get(k) || 0) + n);
  for (const m of menus) {
    for (const meal of m.meals) for (const it of meal.items) {
      const t = it.toLowerCase();
      const st = BY_LEN.find((x) => t.startsWith(x.n) || t.includes(`de ${x.n} `));
      if (st) add(cap(st.n), Number((t.match(/(\d+) g/) || [])[1]) || 0);
      for (const p of PROTEIN) if (t.startsWith(p.toLowerCase()) || (p === 'thon' && t.includes('au thon'))) add(cap(p), p === 'œufs' ? 3 : 130);
      for (const v of VEG) if (t.startsWith(v)) add(cap(v), 1);
    }
  }
  const out = [];
  for (const [k, n] of counts) {
    if (STARCH.some((s) => cap(s.n) === k)) out.push({ k, q: `${Math.round(n / 50) * 50} g`, cat: 'Féculents' });
    else if (k === 'Œufs') out.push({ k, q: `${n} œufs`, cat: 'Protéines' });
    else if (PROTEIN.some((p) => cap(p) === k)) out.push({ k, q: k === 'Thon' ? `${Math.ceil(n / 130)} boîte(s)` : `${Math.round(n / 50) * 50} g`, cat: 'Protéines' });
    else out.push({ k, q: `${n} repas`, cat: 'Légumes' });
  }
  out.push({ k: 'Flocons d’avoine', q: '500 g', cat: 'Placard' }, { k: 'Pain nordique', q: '1-2 pains', cat: 'Placard' }, { k: 'Fruits (bananes, pommes…)', q: '10-14', cat: 'Frais' }, { k: 'Yaourts / fromage blanc', q: '7-10', cat: 'Frais' }, { k: 'Lait', q: '1-2 L', cat: 'Frais' }, { k: 'Amandes', q: '1 sachet', cat: 'Placard' });
  return out;
}

function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
