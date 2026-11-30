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
function parseMain(detail, re) {
  if (!detail) return null;
  const t = detail.replace(/\(option\)\s*/g, '');
  let m = t.match(/(\d+(?:-\d+)?)\s*[×x]\s*(\d+)(['"])(\d+)?\s*\/\s*(\d+)(['"])/);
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

export function workoutText(s) {
  const warm = Number((s.contenu.match(/(\d+)(?:-\d+)?'\s*(?:de\s*)?footing/) || [])[1]) || 20;
  const lines = [];
  if (s.code === 'E' || s.code === 'X') {
    lines.push(`- ${Math.max(20, s.minutes || 45)}m ${zoneOf(s.re || '5-6')} HR ${s.title}`);
  } else if (s.code === 'R') {
    lines.push(`- ${warm}m Z2 HR Footing`);
    lines.push('', 'Renfo : voir Lumio Trail');
  } else {
    lines.push('Échauffement', `- ${warm}m Z2 HR`, '');
    const main = parseMain(s.detail, s.re);
    if (main) {
      lines.push(`${main.reps}x`, `- ${fmt(main.on)} ${zoneOf(s.re || '7-8')} HR${main.hill ? ' côte' : ''}`, `- ${fmt(main.off)} Z1 HR récup`, '');
    } else {
      const rest = Math.max(15, (s.minutes || 60) - warm - 10);
      lines.push('Corps de séance', `- ${rest}m ${zoneOf(s.re || '7-8')} HR ${s.detail || ''}`.trim(), '');
    }
    lines.push('Retour au calme', '- 10m Z1 HR');
  }
  return `${s.contenu}\n${s.detail ? `Niveau : ${s.detail}\n` : ''}\n${lines.join('\n')}`;
}

export async function exportToIntervals(conf, sessions) {
  const key = String(conf?.intervalsKey || '').trim();
  if (!key) throw new Error('Ajoute ta clé API intervals.icu dans Profil > Connexions');
  const athlete = String(conf.intervalsAthlete || '0').trim() || '0';
  const events = sessions.filter((s) => s.code !== 'C').map((s) => ({
    category: 'WORKOUT',
    type: s.code === 'X' && /vélo/i.test(s.title) ? 'Ride' : 'Run',
    name: `${s.title}${s.adapted ? ' (adaptée)' : ''}`,
    description: workoutText(s),
    start_date_local: `${s.date}T00:00:00`,
    moving_time: (s.minutes || 45) * 60,
    external_id: `lumio-trail-${s.id}`,
  }));
  if (!events.length) return 0;
  const r = await fetch(`https://intervals.icu/api/v1/athlete/${encodeURIComponent(athlete)}/events/bulk?upsert=true`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Basic ${btoa(`API_KEY:${key}`)}` },
    body: JSON.stringify(events),
  });
  if (!r.ok) throw new Error(r.status === 401 || r.status === 403 ? 'Clé API ou identifiant d’athlète refusé par intervals.icu' : `intervals.icu a répondu ${r.status}`);
  return events.length;
}
