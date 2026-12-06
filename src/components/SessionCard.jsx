import { Icon } from './ui.jsx';
import WorkoutChart from './WorkoutChart.jsx';
import { CODES } from '../data/knowledge.js';
import { paceLabel } from '../lib/paceContext.js';

const ICON = { I: 'bolt', S: 'mountain', R: 'dumbbell', M: 'dumbbell', E: 'run', C: 'flag', X: 'bike', O: 'sparkle' };

export const fmtMin = (m) => {
  if (!m) return '';
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return h ? `${h}h${mm ? String(mm).padStart(2, '0') : ''}` : `${mm} min`;
};

// handleProps : poignée de glisser-déposer (planning)
export default function SessionCard({ s, onOpen, active, handleProps }) {
  const c = CODES[s.code] || CODES.E;
  const icon = s.code === 'E' && /vélo/i.test(s.title) ? 'bike' : ICON[s.code];
  return (
    <div className={`session ${active ? 'active' : ''} ${s.done ? 'done' : ''}`}>
      <button className="s-main" onClick={() => onOpen(s)}>
        <span className="s-ico" style={{ '--c': c.color }}><Icon name={s.done ? 'check' : icon} size={26} /></span>
        <span className="s-bar" style={{ '--c': c.color }} />
        <span className="s-txt">
          <span className="s-title">{s.title}{s.option && <span className="tag soft">option</span>}{s.adapted && <span className="tag warn">adaptée</span>}{s.analysis && <span className={`tag ${s.analysis.score === 'ok' ? '' : 'warn'}`}>{s.analysis.score === 'ok' ? '✓ analysée' : 'à revoir'}</span>}</span>
          <span className="s-sub">{[fmtMin(s.minutes), s.re && `RE ${s.re}`].filter(Boolean).join(' · ') || c.label}{paceLabel(s) && <span className="s-pace"> · {paceLabel(s)}</span>}</span>
          {(s.code === 'I' || s.code === 'S') && <WorkoutChart s={s} color={c.color} height={22} className="mini" />}
        </span>
      </button>
      {handleProps && !s.done && <span className="s-grip" aria-label="Déplacer"><Icon name="grip" size={22} /></span>}
    </div>
  );
}

export function RestCard() {
  return (
    <div className="session rest">
      <span className="s-main">
        <span className="s-ico"><Icon name="moon" size={24} /></span>
        <span className="s-txt"><span className="s-title">Repos</span><span className="s-sub">Le repos fait partie de l’entraînement</span></span>
      </span>
    </div>
  );
}
