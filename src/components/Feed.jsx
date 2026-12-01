import { useEffect, useMemo, useRef, useState } from 'react';
import Avatar from './Avatar.jsx';
import Team from './Team.jsx';
import CommunitySessions from './CommunitySessions.jsx';
import MapView from './MapView.jsx';
import ActivityDetail, { fmtPace, paceSec, sportOf } from './ActivityDetail.jsx';
import { Icon } from './ui.jsx';
import { decodePolyline } from '../lib/polyline.js';
import { parse, today } from '../lib/plan.js';

const dur = (m) => { const mm = Math.round(m || 0); return mm >= 60 ? `${Math.floor(mm / 60)}:${String(mm % 60).padStart(2, '0')}:00` : `${mm}:00`; };

// Vignette de carte, chargée seulement quand elle devient visible
function Thumb({ a, client }) {
  const el = useRef(null);
  const [pts, setPts] = useState(() => decodePolyline(a.polyline));
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { rootMargin: '200px' });
    if (el.current) io.observe(el.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!seen || pts.length || !a.distanceKm) return;
    client.activity(a.key, a.userId).then((d) => setPts(d.points?.length ? d.points : decodePolyline(d.polyline))).catch(() => {});
  }, [seen]);
  const [icon, color] = sportOf(a.type);
  return (
    <div className="thumb" ref={el}>
      {seen && pts.length > 1 ? <MapView points={pts} style="dark" padding={12} /> : <span className="thumb-ico" style={{ color }}><Icon name={icon} size={40} /></span>}
    </div>
  );
}

function Row({ a, me, client, onOpen }) {
  const [icon, color, label] = sportOf(a.type);
  const recent = a.date >= new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
  const date = a.date === today() ? 'Aujourd’hui' : parse(a.date).toLocaleDateString('fr-FR', recent ? { weekday: 'long' } : { day: 'numeric', month: 'short' });
  return (
    <button className="act-row" onClick={() => onOpen(a)}>
      <div className="ar-txt">
        <div className="ar-main"><span style={{ color }}><Icon name={icon} size={26} /></span>{a.distanceKm ? <b>{a.distanceKm.toFixed(2)}<small> km</small></b> : <b>{label}</b>}</div>
        <span className="ar-sub">{dur(a.movingMin)}{a.paceKmh && a.distanceKm ? `   ${fmtPace(paceSec(a.paceKmh))} /km` : a.hrAvg ? `   ${a.hrAvg} bpm` : ''}</span>
        <span className="ar-sub muted">{date} {a.name || label}</span>
        {a.userId !== me && <span className="ar-who"><Avatar src={a.avatar} name={a.userName} size={22} /> {a.userName}{a.kudoed ? ' · 👍' : ''}</span>}
      </div>
      <Thumb a={a} client={client} />
    </button>
  );
}

export default function Feed({ client, go, pending, clearPending }) {
  const [seg, setSeg] = useState(pending ? 'msg' : 'sessions');
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [who, setWho] = useState('all');
  const [open, setOpen] = useState(null);
  useEffect(() => {
    client?.feed(60).then((r) => { setData({ ...r, activities: (r.activities || []).map((a) => ({ ...a, avatar: r.avatars?.[a.userId] || a.avatar || null })) }); setErr(''); }).catch((e) => setErr(e.message));
  }, [client]);
  const me = data?.me?.id;

  const people = useMemo(() => {
    const m = new Map();
    (data?.activities || []).forEach((a) => { if (a.userId !== me) m.set(a.userId, a.userName); });
    return [...m];
  }, [data]);

  const months = useMemo(() => {
    const list = (data?.activities || []).filter((a) => who === 'all' || (who === 'me' ? a.userId === me : a.userId === who));
    const g = new Map();
    list.forEach((a) => { const k = a.date.slice(0, 7); if (!g.has(k)) g.set(k, []); g.get(k).push(a); });
    return [...g].map(([k, acts]) => ({ k, acts, km: acts.reduce((n, a) => n + (a.distanceKm || 0), 0), h: acts.reduce((n, a) => n + (a.movingMin || 0), 0) / 60 }));
  }, [data, who]);

  const kudo = async (a) => {
    const flip = (x) => (x.key === a.key && x.userId === a.userId ? { ...x, kudoed: !x.kudoed, lumioKudos: x.kudoed ? (x.lumioKudos || []).slice(0, -1) : [...(x.lumioKudos || []), 'Toi'] } : x);
    setData((d) => ({ ...d, activities: d.activities.map(flip) }));
    setOpen((o) => (o ? flip(o) : o));
    try { await client.kudos(a.key); } catch (e) { setErr(e.message); }
  };

  return (
    <div className="page">
      <div className="page-head"><div><h1>Communauté</h1></div></div>
      <div className="seg">
        <button className={seg === 'sessions' ? 'on' : ''} onClick={() => setSeg('sessions')}>Séances</button>
        <button className={seg === 'feed' ? 'on' : ''} onClick={() => setSeg('feed')}>Activités</button>
        <button className={seg === 'msg' ? 'on' : ''} onClick={() => setSeg('msg')}>Messages</button>
      </div>
      {seg === 'sessions' ? (
        <CommunitySessions client={client} go={go} />
      ) : seg === 'msg' ? (
        <Team client={client} connected={!!client} go={go} pending={pending} clearPending={clearPending} embedded />
      ) : (
        <>
          {people.length > 0 && (
            <div className="chips">
              <button className={`chip ${who === 'all' ? 'on' : ''}`} onClick={() => setWho('all')}>Tous</button>
              <button className={`chip ${who === 'me' ? 'on' : ''}`} onClick={() => setWho('me')}>Moi</button>
              {people.map(([id, name]) => <button key={id} className={`chip ${who === id ? 'on' : ''}`} onClick={() => setWho(id)}>{name}</button>)}
            </div>
          )}
          {err && <div className="warn">{err}</div>}
          {!data && !err && <p className="muted pad">Chargement…</p>}
          {data && !months.length && (
            <div className="card glass">
              <p>Aucune activité pour l’instant. Connecte COROS (via intervals.icu) ou Strava dans Profil.</p>
              <button className="btn" onClick={() => go('profile')}>Connecter</button>
            </div>
          )}
          {months.map((m) => (
            <div key={m.k} className="month">
              <div className="month-head">
                <span className="month-name">{parse(`${m.k}-01`).toLocaleDateString('fr-FR', { month: 'short' })}</span>
                <div className="month-sum"><b>{m.km.toFixed(2)} km</b><span className="muted">{m.acts.length} activité(s)   {m.h.toFixed(1)} heures</span></div>
              </div>
              {m.acts.map((a) => <Row key={`${a.userId}-${a.key}`} a={a} me={me} client={client} onOpen={setOpen} />)}
            </div>
          ))}
        </>
      )}
      {open && <ActivityDetail a={open} client={client} me={me} onClose={() => setOpen(null)} onKudo={kudo} />}
    </div>
  );
}
