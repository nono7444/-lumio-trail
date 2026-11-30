// Vérifie que le moteur génère un plan cohérent pour chaque format et niveau.
import { buildPlan, applyInjury, checkMove, addDays, today } from '../src/lib/plan.js';
const cases = [
  ['court', 30, 1500, 100], ['long', 80, 5000, 200], ['ultra', 120, 6000, 220], ['long', 60, 3000, 70],
];
for (const level of ['initie', 'expert', 'performer']) {
  for (const [f, dist, dplus, days] of cases) {
    const goal = { name: 'Test', date: addDays(today(), days), distance: dist, dplus, format: f };
    const p = buildPlan({ level, days: [1, 3, 5, 6], longDay: 5 }, goal);
    const bad = p.sessions.filter((s) => !s.date || (s.code !== 'C' && !s.minutes));
    const race = p.sessions.find((s) => s.code === 'C' && s.date === goal.date);
    console.log(`${level.padEnd(9)} ${f.padEnd(5)} J-${days}: ${p.weeks} sem (base ${p.base}, sautées ${p.skipped}), ${p.sessions.length} séances, course ${race ? 'OK' : 'MANQUANTE'}${bad.length ? `, ${bad.length} sans durée` : ''}`);
    if (!race) process.exitCode = 1;
  }
}
const g = { name: 'T', date: addDays(today(), 200), distance: 80, dplus: 5000, format: 'long' };
const p = buildPlan({ level: 'expert', days: [1, 3, 5, 6], longDay: 5 }, g);
const inj = applyInjury(p.sessions, { zone: 'genou', pain: 5 });
console.log('Blessure 5/10 :', inj.filter((s) => s.adapted).length, 'séances adaptées');
const s = p.sessions.find((x) => x.code === 'I');
console.log('Déplacement test :', checkMove(p.sessions, s.id, addDays(s.date, 1)));
