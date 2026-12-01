// Courses connues (valeurs indicatives : distance et D+ changent selon les éditions, vérifie sur le site officiel).
export const RACES = [
  { name: 'UTMB', place: 'Chamonix', month: 8, km: 174, dplus: 10000 },
  { name: 'CCC (UTMB)', place: 'Courmayeur → Chamonix', month: 8, km: 100, dplus: 6100 },
  { name: 'OCC (UTMB)', place: 'Orsières → Chamonix', month: 8, km: 57, dplus: 3500 },
  { name: 'TDS (UTMB)', place: 'Courmayeur → Chamonix', month: 8, km: 148, dplus: 9100 },
  { name: 'MaXi-Race', place: 'Annecy', month: 5, km: 85, dplus: 5300 },
  { name: 'Marathon Race (MaXi-Race)', place: 'Annecy', month: 5, km: 42, dplus: 2600 },
  { name: 'La 6000D', place: 'La Plagne', month: 7, km: 65, dplus: 3600 },
  { name: 'Marathon du Mont-Blanc', place: 'Chamonix', month: 6, km: 42, dplus: 2700 },
  { name: '90 km du Mont-Blanc', place: 'Chamonix', month: 6, km: 90, dplus: 6000 },
  { name: 'Grand Trail des Templiers', place: 'Millau', month: 10, km: 80, dplus: 3500 },
  { name: 'Diagonale des Fous', place: 'La Réunion', month: 10, km: 165, dplus: 10000 },
  { name: 'Trail de Bourbon', place: 'La Réunion', month: 10, km: 110, dplus: 6400 },
  { name: 'Mascareignes', place: 'La Réunion', month: 10, km: 70, dplus: 3500 },
  { name: 'SaintéLyon', place: 'Saint-Étienne → Lyon', month: 12, km: 78, dplus: 2000 },
  { name: 'EcoTrail Paris 80 km', place: 'Paris', month: 3, km: 80, dplus: 1500 },
  { name: 'Échappée Belle', place: 'Belledonne', month: 8, km: 149, dplus: 11000 },
  { name: 'Grand Raid des Pyrénées', place: 'Vielle-Aure', month: 8, km: 160, dplus: 10000 },
  { name: 'Lavaredo Ultra Trail', place: 'Cortina (Italie)', month: 6, km: 120, dplus: 5800 },
  { name: 'Madeira Island Ultra Trail', place: 'Madère', month: 4, km: 115, dplus: 7000 },
  { name: 'Transgrancanaria', place: 'Grande Canarie', month: 2, km: 128, dplus: 7000 },
  { name: 'Zegama-Aizkorri', place: 'Pays basque espagnol', month: 5, km: 42, dplus: 2700 },
  { name: 'Sierre-Zinal', place: 'Valais (Suisse)', month: 8, km: 31, dplus: 2200 },
  { name: 'Eiger Ultra Trail E101', place: 'Grindelwald (Suisse)', month: 7, km: 101, dplus: 6700 },
  { name: 'Trail Verbier St-Bernard X-Alpine', place: 'Verbier (Suisse)', month: 7, km: 140, dplus: 9000 },
  { name: 'Ultra-Trail Côte d’Azur Mercantour', place: 'Alpes-Maritimes', month: 9, km: 140, dplus: 9300 },
  { name: 'Restonica Trail', place: 'Corte (Corse)', month: 7, km: 110, dplus: 7000 },
  { name: 'Trail du Ventoux', place: 'Bédoin', month: 4, km: 46, dplus: 2600 },
  { name: 'Festa Trail Pic Saint-Loup', place: 'Hérault', month: 4, km: 57, dplus: 2500 },
  { name: 'Trail des Glaciers de la Vanoise', place: 'Pralognan', month: 7, km: 65, dplus: 4200 },
  { name: 'Ultra Trail du Vercors', place: 'Vercors', month: 9, km: 85, dplus: 4000 },
  { name: 'Trail Blanc des Écrins', place: 'Hautes-Alpes', month: 1, km: 25, dplus: 1000 },
  { name: 'Kilomètre Vertical de Fully', place: 'Valais (Suisse)', month: 10, km: 2, dplus: 1000 },
];

const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function searchRaces(q, fmt) {
  const n = norm(q || '');
  return RACES.filter((r) => (!n || norm(`${r.name} ${r.place}`).includes(n)) && (!fmt || (fmt === 'court' ? r.km < 42 : fmt === 'long' ? r.km >= 42 && r.km <= 80 : r.km > 80)));
}

// Prochaine édition probable : même mois, l'année suivante si le mois est passé
export function nextDate(month) {
  const now = new Date();
  const y = month - 1 < now.getMonth() || (month - 1 === now.getMonth() && now.getDate() > 20) ? now.getFullYear() + 1 : now.getFullYear();
  return `${y}-${String(month).padStart(2, '0')}-15`;
}
