import { Icon } from './ui.jsx';
import { CODES } from '../data/knowledge.js';

const ICON = { I: 'bolt', S: 'mountain', R: 'dumbbell', M: 'dumbbell', E: 'run', C: 'flag', X: 'bike' };

export const fmtMin = (m) => {
  if (!m) return '';
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return h ? `${h}h${mm ? String(mm).padStart(2, '0') : ''}` : `${mm} min`;
};

export default function SessionCard({ s, onOpen, active }) {
  const c = CODES[s.code] || CODES.E;
  const icon = s.code === 'E' && /vélo/i.test(s.title) ? 'bike' : ICON[s.code];
  return (
    <button className={`session ${active ? 'active' : ''} ${s.done ? 'done' : ''}`} onClick={() => onOpen(s)}>
      <span className="s-ico" style={{ '--c': c.color }}><Icon name={s.done ? 'check' : icon} size={26} /></span>
      <span className="s-bar" style={{ '--c': c.color }} />
      <span className="s-txt">
        <span className="s-title">{s.title}{s.option && <span className="tag soft">option</span>}{s.adapted && <span className="tag warn">adaptée</span>}{s.analysis && <span className={`tag ${s.analysis.score === 'ok' ? '' : 'warn'}`}>{s.analysis.score === 'ok' ? '✓ analysée' : 'à revoir'}</span>}</span>
        <span className="s-sub">{[fmtMin(s.minutes), s.re && `RE ${s.re}`].filter(Boolean).join(' · ') || c.label}</span>
      </span>
      <Icon name="more" className="s-more" />
    </button>
  );
}

export function RestCard() {
  return (
    <div className="session rest">
      <span className="s-ico"><Icon name="moon" size={24} /></span>
      <span className="s-txt"><span className="s-title">Repos</span><span className="s-sub">Le repos fait partie de l’entraînement</span></span>
    </div>
  );
}
