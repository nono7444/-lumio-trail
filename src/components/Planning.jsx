import CorosLogo from './CorosLogo.jsx';
import { useEffect, useRef, useState } from 'react';
import SessionCard, { RestCard } from './SessionCard.jsx';
import { Hero } from './Home.jsx';
import { Icon } from './ui.jsx';
import AddActivity from './AddActivity.jsx';
import { BLOCS } from '../data/knowledge.js';
import { addDays, daysBetween, monday, parse, today, weekOf } from '../lib/plan.js';

const short = (s) => parse(s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

export default function Planning({ state, onOpen, onMove, onAdd, onExportWeek, onProgram, corosOn }) {
  const { sessions, goal } = state;
  const t = today();
  const first = monday(sessions[0]?.date || t);
  const lastDate = sessions.reduce((m, x) => (x.date > m ? x.date : m), t);
  const last = monday(goal ? goal.date : lastDate);
  const count = Math.max(1, Math.floor(daysBetween(first, last) / 7) + 1);
  const curIdx = Math.min(count - 1, Math.max(0, Math.floor(daysBetween(first, monday(t)) / 7)));
  const [idx, setIdx] = useState(curIdx);
  const [drag, setDrag] = useState(null);
  const [adding, setAdding] = useState(null);
  useDragLoop(drag, setDrag, (sess, date) => { if (date && date !== sess.date) onMove(sess.id, date); });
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
        <p className="muted small">Pour déplacer une séance : appui long dessus (ou sur ⋮⋮), puis glisse-la sur un autre jour. Le + à côté d’un jour ajoute une activité (foot, vélo…).</p>
      </div>
      {days.map((d) => {
        const list = wk.filter((s) => s.date === d);
        return (
          <div
            key={d}
            className={`day-drop ${drag ? 'dragging' : ''} ${drag?.over === d ? 'over' : ''} ${drag?.over === d && d === drag.s.date ? 'same' : ''}`}
            data-date={d}
          >
            <div className={`day-label ${d === t ? 'today' : ''}`}>
              <span>{d === t ? "Aujourd'hui" : parse(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' })}</span>
              {onAdd && <button className="day-add" onClick={() => setAdding(d)} aria-label="Ajouter une activité ce jour"><Icon name="plus" size={18} /></button>}
            </div>
            {list.map((s) => (
              <DragItem key={s.id} s={s} onOpen={onOpen} active={d === t && !s.done} dragging={drag?.s.id === s.id} onStart={(sess, info) => setDrag({ s: sess, ...info, over: sess.date })} />
            ))}
            {!list.length && <RestCard />}
            {drag && drag.over === d && d !== drag.s.date && <div className="drop-hint">Déposer {d === t ? "aujourd'hui" : parse(d).toLocaleDateString('fr-FR', { weekday: 'long' })}</div>}
          </div>
        );
      })}
      {drag && (
        <div className="drag-ghost" style={{ top: drag.y - drag.offset, left: drag.left, width: drag.width }}>
          <SessionCard s={drag.s} onOpen={() => {}} handleProps={{}} />
        </div>
      )}
      <AddActivity date={adding} onClose={() => setAdding(null)} onAdd={(sess) => { onAdd(sess); setAdding(null); }} />
      <div className="row-btns pad">
        <button className="btn ghost" disabled={idx === 0} onClick={() => setIdx(idx - 1)}><Icon name="back" /> Semaine</button>
        <button className="btn ghost" disabled={idx >= count - 1} onClick={() => setIdx(idx + 1)}>Semaine <Icon name="next" /></button>
      </div>
    </div>
  );
}

// Glisser-déposer : appui long sur la carte (ou tout de suite sur la poignée ⋮⋮).
// La carte d'origine reste en place (estompée), une copie suit le doigt : la page ne bouge pas sous le doigt.
const LONG_PRESS = 320;
function DragItem({ s, onOpen, active, onStart, dragging }) {
  const timer = useRef(null);
  const startPt = useRef(null);
  const blockClick = useRef(false);
  const begin = (e, el) => {
    const r = (el.querySelector('.session') || el).getBoundingClientRect();
    blockClick.current = true;
    navigator.vibrate?.(15);
    onStart(s, { y: e.clientY, offset: e.clientY - r.top, left: r.left, width: r.width, height: r.height, pointerId: e.pointerId });
  };
  const cancel = () => { clearTimeout(timer.current); timer.current = null; };
  const onPointerDown = (e) => {
    if (s.done || e.button > 0) return;
    const el = e.currentTarget;
    const grip = e.target.closest('.s-grip');
    startPt.current = { x: e.clientX, y: e.clientY };
    blockClick.current = false;
    if (grip) { e.preventDefault(); begin(e, el); return; }
    cancel();
    const ev = { clientY: e.clientY, pointerId: e.pointerId };
    timer.current = setTimeout(() => { timer.current = null; begin(ev, el); }, LONG_PRESS);
  };
  const onPointerMove = (e) => {
    if (!timer.current || !startPt.current) return;
    if (Math.hypot(e.clientX - startPt.current.x, e.clientY - startPt.current.y) > 8) cancel(); // c'est un défilement
  };
  return (
    <div
      className={`drag-item ${dragging ? 'placeholder' : ''}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={cancel}
      onPointerCancel={cancel}
      onContextMenu={(e) => e.preventDefault()}
      onClickCapture={(e) => { if (blockClick.current) { e.stopPropagation(); e.preventDefault(); blockClick.current = false; } }}
    >
      <SessionCard s={s} onOpen={onOpen} active={active} handleProps={{}} />
    </div>
  );
}

// Suivi du doigt pendant le déplacement + défilement automatique près des bords
function useDragLoop(drag, setDrag, onDrop) {
  const pos = useRef(null);
  useEffect(() => {
    if (!drag) return undefined;
    pos.current = drag.y;
    document.body.classList.add('is-dragging');
    const target = (y) => {
      let date = null;
      document.querySelectorAll('.day-drop').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (y >= r.top - 6 && y <= r.bottom + 6) date = el.dataset.date;
      });
      return date;
    };
    const move = (e) => {
      pos.current = e.clientY;
      setDrag((d) => (d ? { ...d, y: e.clientY, over: target(e.clientY) } : d));
    };
    const up = () => {
      const date = target(pos.current);
      setDrag(null);
      onDrop(drag.s, date);
    };
    const stopScroll = (e) => e.preventDefault();
    let raf;
    const loop = () => {
      const y = pos.current;
      const top = 110, bottom = window.innerHeight - 140;
      let v = 0;
      if (y < top) v = -Math.min(18, (top - y) / 4);
      else if (y > bottom) v = Math.min(18, (y - bottom) / 4);
      if (v) { window.scrollBy(0, v); setDrag((d) => (d ? { ...d, over: target(y) } : d)); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    document.addEventListener('touchmove', stopScroll, { passive: false });
    return () => {
      cancelAnimationFrame(raf);
      document.body.classList.remove('is-dragging');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      document.removeEventListener('touchmove', stopScroll);
    };
  }, [drag?.s?.id]);
}
