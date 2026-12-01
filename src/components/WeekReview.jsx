import { useEffect, useState } from 'react';
import { Icon, Sheet } from './ui.jsx';
import { CODES } from '../data/knowledge.js';
import { addDays, parse } from '../lib/plan.js';
import { weekReview } from '../lib/review.js';

const fmtMin = (m) => `${Math.floor(m / 60)}h${String(Math.round(m % 60)).padStart(2, '0')}`;

export default function WeekReview({ state, mon, client, onClose }) {
  const [acts, setActs] = useState([]);
  useEffect(() => { client?.activities(21).then((r) => setActs(r.activities || [])).catch(() => {}); }, [client]);
  const r = weekReview(state, mon, acts);
  const label = `${parse(mon).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} → ${parse(addDays(mon, 6)).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}`;
  return (
    <Sheet open onClose={onClose} title="Bilan de la semaine" full>
      <div className="wr-head">
        <span className="eyebrow">{label}</span>
        {r.score && <div className="stars big">{[1, 2, 3, 4, 5].map((i) => <span key={i} className={i <= r.score ? 'on' : ''}>★</span>)}</div>}
      </div>
      <div className="wr-stats">
        <div><b>{r.done.length}/{r.wk.length}</b><span>séances</span></div>
        <div><b>{fmtMin(r.min)}</b><span>{r.acts ? 'd’activité' : 'prévu fait'}</span></div>
        <div><b>{r.km ? r.km.toFixed(1) : '—'}</b><span>km</span></div>
        <div><b>{r.dplus || '—'}</b><span>m D+</span></div>
      </div>
      <div className="card glass">
        {r.points.map((p) => <p key={p}>✓ {p}</p>)}
        {r.tips.map((p) => <p key={p} className="tip-line">→ {p}</p>)}
      </div>
      <div className="section-title">Détail</div>
      <div className="card glass list">
        {r.wk.map((s) => (
          <div key={s.id} className="row-between wr-row">
            <span><span className="dot" style={{ background: (CODES[s.code] || CODES.E).color }} /> {s.title}</span>
            <span className="muted small">{s.done ? `✅${s.feedback?.re ? ` RE ${s.feedback.re}` : ''}${s.analysis?.note ? ` · ${s.analysis.note}/5` : ''}` : '—'}</span>
          </div>
        ))}
      </div>
      {r.keyNext.length > 0 && <><div className="section-title">Semaine prochaine</div><div className="card glass"><p><Icon name="flag" size={16} /> Séances clés : {r.keyNext.join(' · ')}</p></div></>}
    </Sheet>
  );
}
