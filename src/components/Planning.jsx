import { useEffect, useRef, useState } from 'react';
import SessionCard, { RestCard } from './SessionCard.jsx';
import { Hero } from './Home.jsx';
import { Icon } from './ui.jsx';
import { BLOCS } from '../data/knowledge.js';
import { addDays, daysBetween, monday, parse, today, weekOf } from '../lib/plan.js';

const short = (s) => parse(s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

export default function Planning({ state, onOpen, onMove, onExportWeek }) {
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
        <button className="hero-action" onClick={() => onExportWeek(wk)} aria-label="Envoyer à COROS"><Icon name="watch" /></button>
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
        <p className="muted small">Pour déplacer une séance : maintiens-la puis glisse-la sur un autre jour, ou ouvre-la et touche « Déplacer ».</p>
      </div>
      {days.map((d) => {
        const list = wk.filter((s) => s.date === d);
        return (
          <div
            key={d}
            className={`day-drop ${drag ? 'dragging' : ''}`}
            data-date={d}
            onDragOver={(e) => drag && e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); if (drag) onMove(drag, d); setDrag(null); }}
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

// Glisser-déposer tactile : appui long puis glisser vers un autre jour
function DragItem({ s, onOpen, active, onStart, onEnd }) {
  const timer = useRef(null);
  const [lifted, setLifted] = useState(false);
  const [dy, setDy] = useState(0);
  const start = useRef(0);
  const moved = useRef(false);
  const liftedRef = useRef(false);
  const el = useRef(null);
  useEffect(() => {
    const node = el.current;
    const block = (e) => { if (liftedRef.current) e.preventDefault(); };
    node?.addEventListener('touchmove', block, { passive: false });
    return () => node?.removeEventListener('touchmove', block);
  }, []);

  const down = (e) => {
    if (s.done) return;
    start.current = e.touches[0].clientY;
    moved.current = false;
    timer.current = setTimeout(() => { liftedRef.current = true; setLifted(true); onStart(); navigator.vibrate?.(15); }, 380);
  };
  const move = (e) => {
    const y = e.touches[0].clientY;
    if (!liftedRef.current) { if (Math.abs(y - start.current) > 8) clearTimeout(timer.current); return; }
    moved.current = true;
    setDy(y - start.current);
    document.querySelectorAll('.day-drop').forEach((el) => {
      const r = el.getBoundingClientRect();
      el.classList.toggle('over', y >= r.top && y <= r.bottom);
    });
  };
  const up = (e) => {
    clearTimeout(timer.current);
    if (!liftedRef.current) return;
    liftedRef.current = false;
    const y = e.changedTouches[0].clientY;
    let date = null;
    document.querySelectorAll('.day-drop').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (y >= r.top && y <= r.bottom) date = el.dataset.date;
      el.classList.remove('over');
    });
    setLifted(false);
    setDy(0);
    onEnd(moved.current ? date : null);
  };

  return (
    <div
      ref={el}
      className={`drag-item ${lifted ? 'lifted' : ''}`}
      style={lifted ? { transform: `translateY(${dy}px)` } : undefined}
      draggable={!s.done}
      onDragStart={onStart}
      onDragEnd={() => onEnd(null)}
      onTouchStart={down}
      onTouchMove={move}
      onTouchEnd={up}
      onContextMenu={(e) => e.preventDefault()}
    >
      <SessionCard s={s} onOpen={(x) => !lifted && onOpen(x)} active={active} />
    </div>
  );
}
