// Export des séances vers intervals.icu, qui les envoie au calendrier COROS (≈ 7 jours à l'avance).
// Clé API : intervals.icu > Settings > Developer Settings. Relier COROS : Settings > Connections.

const toSec = (n, unit) => (unit === '"' ? Number(n) : unit === 'h' ? Number(n) * 3600 : Number(n) * 60);
const fmt = (sec) => (sec % 60 === 0 ? `${sec / 60}m` : `${sec}s`);

function zoneOf(re) {
  const [a, b] = String(re || '5').split('-').map(Number);
  const v = b ? (a + b) / 2 : a;
  if (v <= 4.5) return 'Z1';
  if (v <= 6) return 'Z2';
  if (v <= 7) return 'Z3';
  if (v <= 8.5) return 'Z4';
  return 'Z5';
}

function lowNum(s) { return Number(String(s).split('-')[0]); }

// Essaie de lire le corps de séance du livre (« 8-12×30"/30" », « 5×2', r 2' », « 9 côtes de 40" »)
export function parseMain(detail) {
  const r = parseCore(detail);
  if (!r || r.sets) return r;
  // « 2×(6-7×1'), r 45", 3' entre séries » ou « 2 séries de 5-7×45"/30" »
  const t = String(detail).replace(/\(option\)\s*/g, '');
  const m = t.match(/^\s*(\d+)(?:-\d+)?\s*[×x]\s*\(/) || t.match(/(\d+)(?:-\d+)?\s*séries de/);
  if (!m || Number(m[1]) < 2) return r;
  const sr = t.match(/(\d+)'(\d+)?[^,]*?entre (?:les )?séries/);
  return { ...r, sets: Number(m[1]), setRest: sr ? Number(sr[1]) * 60 + (sr[2] ? Number(sr[2]) : 0) : 180 };
}

function parseCore(detail) {
  if (!detail) return null;
  const t = detail.replace(/\(option\)\s*/g, '');
  // Récup entre les séries (« 3' footing RE5/6 entre séries », « 2' entre séries ») — 3' par défaut
  const sr = t.match(/(\d+)'(\d+)?[^,]*?entre (?:les )?séries/);
  const setRest = sr ? Number(sr[1]) * 60 + (sr[2] ? Number(sr[2]) : 0) : 180;
  // « 2×10' de 30"/30" » : séries de X minutes en 30/30
  let m = t.match(/(\d+(?:-\d+)?)\s*[×x]\s*(\d+)(?:-\d+)?'\s*de\s*(\d+)"\s*\/\s*(\d+)"/);
  if (m) {
    const on = Number(m[3]);
    const off = Number(m[4]);
    const sets = lowNum(m[1]);
    return { sets, setRest, reps: Math.max(1, Math.floor((Number(m[2]) * 60) / (on + off))), on, off };
  }
  // « 2×8 × 30"/30" » : 2 séries de 8 répétitions
  m = t.match(/(\d+)\s*[×x]\s*\(?(\d+)(?:-\d+)?\)?\s*[×x]\s*(\d+)(['"])\s*\/\s*(\d+)(['"])/);
  if (m) return { sets: Number(m[1]), setRest, reps: Number(m[2]), on: toSec(m[3], m[4]), off: toSec(m[5], m[6]) };
  m = t.match(/(\d+(?:-\d+)?)\s*[×x]\s*(\d+)(['"])(\d+)?\s*\/\s*(\d+)(['"])/);
  if (m) {
    const on = toSec(m[2], m[3]) + (m[4] ? Number(m[4]) : 0);
    return { reps: lowNum(m[1]), on, off: toSec(m[5], m[6]) };
  }
  m = t.match(/(\d+(?:-\d+)?)\s*[×x]\s*(\d+)(['"])(\d+)?[^,]*?(?:,\s*)?r\s*(\d+)(['"])(\d+)?/);
  if (m) {
    const on = toSec(m[2], m[3]) + (m[4] ? Number(m[4]) : 0);
    const off = toSec(m[5], m[6]) + (m[7] ? Number(m[7]) : 0);
    return { reps: lowNum(m[1]), on, off };
  }
  m = t.match(/(\d+(?:-\d+)?)\s*côtes?\s*de\s*(\d+)(['"])/);
  if (m) {
    const on = toSec(m[2], m[3]);
    return { reps: lowNum(m[1]), on, off: Math.round(on * 1.5), hill: true };
  }
  m = t.match(/(\d+(?:-\d+)?)\s*[×x]\s*(\d+)(['"])/);
  if (m) {
    const on = toSec(m[2], m[3]);
    return { reps: lowNum(m[1]), on, off: Math.max(60, Math.round(on / 2)) };
  }
  return null;
}

// Gammes (même enchaînement que la séance guidée) : 4 éducatifs de 30 s + retour en marchant, puis 2 accélérations
const GAMMES_TXT = ['Montées de genoux', 'Talons-fesses', 'Griffés', 'Jambes tendues'];
function gammesLines() {
  const out = ['Gammes'];
  for (const g of GAMMES_TXT) out.push(`- 30s ${g}`, '- 15s Z1 HR marche');
  out.push('', '2x', '- 20s Accélération progressive', '- 25s Z1 HR marche', '');
  return out;
}
export const GAMMES_MIN = 5; // durée du bloc, arrondie

export function workoutText(s, { gammes = true } = {}) {
  const warm = Number((s.contenu.match(/(\d+)(?:-\d+)?'\s*(?:de\s*)?footing/) || [])[1]) || 20;
  const withG = gammes && !s.adapted;
  const lines = [];
  if (s.code === 'E' || s.code === 'X') {
    const total = Math.max(20, s.minutes || 45);
    const run = /vélo|natation|bike/i.test(`${s.title} ${s.contenu}`);
    if (withG && !run && total >= 25) {
      lines.push('Échauffement', `- 6m Z2 HR Footing`, '', ...gammesLines());
      lines.push('Corps de séance', `- ${total - 6 - GAMMES_MIN}m ${zoneOf(s.re || '5-6')} HR ${s.title}`);
    } else lines.push(`- ${total}m ${zoneOf(s.re || '5-6')} HR ${s.title}`);
  } else if (s.code === 'R') {
    lines.push(`- ${warm}m Z2 HR Footing`);
    lines.push('', 'Renfo : voir Lumio Trail');
  } else {
    if (withG) {
      lines.push('Échauffement', `- ${Math.min(8, warm)}m Z2 HR Footing`, '', ...gammesLines());
      if (warm - 8 > 2) lines.push('Fin d’échauffement', `- ${warm - 8}m Z2 HR Footing`, '');
    } else lines.push('Échauffement', `- ${warm}m Z2 HR`, '');
    const main = parseMain(s.detail, s.re);
    if (main) {
      const sets = main.sets || 1;
      for (let k = 1; k <= sets; k++) {
        if (sets > 1) lines.push(`Série ${k}/${sets}`);
        lines.push(`${main.reps}x`, `- ${fmt(main.on)} ${zoneOf(s.re || '7-8')} HR${main.hill ? ' côte' : ''}`, `- ${fmt(main.off)} Z1 HR récup`, '');
        if (k < sets) lines.push('Récup entre les séries', `- ${fmt(main.setRest || 180)} Z2 HR footing`, '');
      }
    } else {
      const rest = Math.max(15, (s.minutes || 60) - warm - 10);
      lines.push('Corps de séance', `- ${rest}m ${zoneOf(s.re || '7-8')} HR ${s.detail || ''}`.trim(), '');
    }
    lines.push('Retour au calme', '- 10m Z1 HR');
  }
  return `${s.contenu}\n${s.detail ? `Niveau : ${s.detail}\n` : ''}${withG && s.code !== 'R' ? 'Gammes incluses dans l’échauffement (montées de genoux, talons-fesses, griffés, jambes tendues, 2 accélérations).\n' : ''}\n${lines.join('\n')}`;
}

// Construit les séances pour intervals.icu ; l'envoi passe par le serveur Lumio (la clé y est gardée)
export function toEvents(sessions) {
  return sessions.filter((s) => s.code !== 'C' && s.code !== 'M' && s.code !== 'O').map((s) => ({
    category: 'WORKOUT',
    type: s.code === 'X' && /vélo/i.test(s.title) ? 'Ride' : 'Run',
    name: `${s.title}${s.adapted ? ' (adaptée)' : ''}`,
    description: workoutText(s),
    start_date_local: `${s.date}T00:00:00`,
    moving_time: (s.minutes || 45) * 60,
    external_id: `lumio-trail-${s.id}`,
  }));
}
