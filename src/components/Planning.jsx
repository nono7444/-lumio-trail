import CorosLogo from './CorosLogo.jsx';
import { useEffect, useRef, useState } from 'react';
import SessionCard, { RestCard } from './SessionCard.jsx';
import { Hero } from './Home.jsx';
import { Icon } from './ui.jsx';
import { BLOCS } from '../data/knowledge.js';
import { addDays, daysBetween, monday, parse, today, weekOf } from '../lib/plan.js';

const short = (s) => parse(s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

export default function Planning({ state, onOpen, onMove, onExportWeek, onProgram, corosOn }) {
  const { sessions, goal } = state;
  const t = today();
  const first = monday(sessions[0]?.date || t);
  const lastDate = sessions.reduce((m, x) => (x.date > m ? x.date : m), t);
  const last = monday(goal ? goal.date : lastDate);
  const count = Math.max(1, Math.floor(daysBetween(first, last) / 7) + 1);
  const curIdx = Math.min(count - 1, Math.max(0, Math.floor(daysBetween(first, monday(t)) / 7)));
  const [idx, setIdx] = useState(curIdx);
  const [drag, setDrag] = useState(null);
  const tabs = useRef(null);
  const mon = addDays(first, idx * 7);
  const wk = weekOf(sessions, mon);
  const done = wk.filter((s) => s.done).length;
  const bloc = wk.some((s) => s.adapted) ? BLOCS.BL : BLOCS[wk[0]?.bloc] || null;
  const weeksLeft = Math.max(0, Math.floor(daysBetween(mon, last) / 7));

  useEffect(() => {
    const el = tabs.current?.querySelector('.on');
    el?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, [idx]);

  const days = Array.from({ length: 7 }, (_, d) => addDays(mon, d));

  return (
    <div className="page">
      <Hero title={bloc?.label || 'Planning'} sub={goal ? `${weeksLeft} semaine${weeksLeft > 1 ? 's' : ''} avant ${goal.name}` : 'Entraînement libre'}>
        <div className="hero-actions">
          <button className="pill-btn" onClick={onProgram}><Icon name="list" size={16} /> Programme</button>
          {corosOn && <button className="pill-btn coros" onClick={() => onExportWeek(wk)} aria-label="Envoyer la semaine à COROS"><CorosLogo size={18} /> Semaine</button>}
        </div>
      </Hero>
      <div className="week-tabs" ref={tabs}>
        {Array.from({ length: count }, (_, i) => {
          const m = addDays(first, i * 7);
          const label = i === curIdx ? 'Cette semaine' : `${short(m)} - ${short(addDays(m, 6))}`;
          return <button key={i} className={i === idx ? 'on' : ''} onClick={() => setIdx(i)}>{label}</button>;
        })}
      </div>
      <div className="pad">
        <h2 className="h-count">Séances {done}/{wk.length}</h2>
        <div className="bar"><div style={{ width: `${wk.length ? (done / wk.length) * 100 : 0}%` }} /></div>
        {bloc && <p className="muted small">{wk[0]?.sousTitre || bloc.desc}</p>}
        <p className="muted small">Pour déplacer une séance, attrape la poignée ⋮⋮ à droite et glisse-la sur un autre jour.</p>
      </div>
      {days.map((d) => {
        const list = wk.filter((s) => s.date === d);
        return (
          <div
            key={d}
            className={`day-drop ${drag ? 'dragging' : ''}`}
            data-date={d}
          >
            <div className={`day-label ${d === t ? 'today' : ''}`}>{d === t ? "Aujourd'hui" : parse(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' })}</div>
            {list.map((s) => (
              <DragItem key={s.id} s={s} onOpen={onOpen} active={d === t && !s.done} onStart={() => setDrag(s.id)} onEnd={(date) => { if (date && date !== s.date) onMove(s.id, date); setDrag(null); }} />
            ))}
            {!list.length && (drag ? <div className="drop-hint">Déposer ici</div> : <RestCard />)}
          </div>
        );
      })}
      <div className="row-btns pad">
        <button className="btn ghost" disabled={idx === 0} onClick={() => setIdx(idx - 1)}><Icon name="back" /> Semaine</button>
        <button className="btn ghost" disabled={idx >= count - 1} onClick={() => setIdx(idx + 1)}>Semaine <Icon name="next" /></button>
      </div>
    </div>
  );
}

// Glisser-déposer : on attrape la poignée ⋮⋮ et on glisse la séance sur un autre jour
function DragItem({ s, onOpen, active, onStart, onEnd }) {
  const [dy, setDy] = useState(null);
  const start = useRef(0);
  const over = (y) => {
    let date = null;
    document.querySelectorAll('.day-drop').forEach((el) => {
      const r = el.getBoundingClientRect();
      const hit = y >= r.top && y <= r.bottom;
      el.classList.toggle('over', hit);
      if (hit) date = el.dataset.date;
    });
    return date;
  };
  const handleProps = {
    onPointerDown: (e) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      start.current = e.clientY;
      setDy(0);
      onStart();
      navigator.vibrate?.(12);
    },
    onPointerMove: (e) => {
      if (dy === null) return;
      setDy(e.clientY - start.current);
      over(e.clientY);
      const edge = 90;
      if (e.clientY < edge) window.scrollBy(0, -12);
      else if (e.clientY > window.innerHeight - edge - 90) window.scrollBy(0, 12);
    },
    onPointerUp: (e) => {
      if (dy === null) return;
      const date = over(e.clientY);
      document.querySelectorAll('.day-drop').forEach((el) => el.classList.remove('over'));
      setDy(null);
      onEnd(date);
    },
    onPointerCancel: () => { setDy(null); onEnd(null); },
    style: { touchAction: 'none' },
  };
  return (
    <div className={`drag-item ${dy !== null ? 'lifted' : ''}`} style={dy !== null ? { transform: `translateY(${dy}px)` } : undefined}>
      <SessionCard s={s} onOpen={onOpen} active={active} handleProps={handleProps} />
    </div>
  );
}
