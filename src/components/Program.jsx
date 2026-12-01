import { Sheet } from './ui.jsx';
import { fmtMin } from './SessionCard.jsx';
import { BLOCS, CODES } from '../data/knowledge.js';
import { addDays, monday, parse, today } from '../lib/plan.js';

// Vue d'ensemble de tout le programme jusqu'à l'objectif
export default function Program({ state, onClose, onOpen }) {
  const { sessions, goal } = state;
  const weeks = [];
  for (const s of sessions) {
    const m = monday(s.date);
    let w = weeks.find((x) => x.mon === m);
    if (!w) { w = { mon: m, list: [] }; weeks.push(w); }
    w.list.push(s);
  }
  weeks.sort((a, b) => a.mon.localeCompare(b.mon));
  const cur = monday(today());
  const blocsUsed = [...new Set(weeks.map((w) => w.list[0]?.bloc))].filter((b) => BLOCS[b]);

  return (
    <Sheet open onClose={onClose} title={goal ? `Programme · ${goal.name}` : 'Programme'} full>
      <div className="timeline">
        {weeks.map((w) => <span key={w.mon} style={{ background: BLOCS[w.list[0]?.bloc]?.color, opacity: w.mon < cur ? 0.4 : 1 }} className={w.mon === cur ? 'cur' : ''} />)}
      </div>
      <div className="chips">{blocsUsed.map((b) => <span key={b} className="chip legend"><i style={{ background: BLOCS[b].color }} />{BLOCS[b].label}</span>)}</div>
      {weeks.map((w, i) => {
        const b = BLOCS[w.list[0]?.bloc];
        const total = w.list.reduce((n, s) => n + (s.minutes || 0), 0);
        return (
          <div key={w.mon} className={`card glass week-card ${w.mon === cur ? 'cur' : ''} ${w.mon < cur ? 'past' : ''}`}>
            <div className="row-between">
              <b>Semaine {i + 1} <span className="muted small">· {parse(w.mon).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} - {parse(addDays(w.mon, 6)).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</span></b>
              <span className="tag" style={{ background: `${b?.color}33`, color: b?.color }}>{b?.label}</span>
            </div>
            {w.list.map((s) => (
              <button key={s.id} className="prog-row" onClick={() => onOpen(s)}>
                <i style={{ background: CODES[s.code]?.color }} />
                <span className="muted small">{parse(s.date).toLocaleDateString('fr-FR', { weekday: 'short' })}</span>
                <span className="prog-t">{s.done ? '✓ ' : ''}{s.title}</span>
                <span className="muted small">{s.detail && s.code !== 'E' ? s.detail.replace('(option) ', '').slice(0, 26) : fmtMin(s.minutes)}</span>
              </button>
            ))}
            <span className="muted small">≈ {fmtMin(total)} sur la semaine</span>
          </div>
        );
      })}
    </Sheet>
  );
}
