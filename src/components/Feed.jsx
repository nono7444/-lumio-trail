import { useEffect, useState } from 'react';
import Avatar from './Avatar.jsx';
import Team from './Team.jsx';
import { Icon } from './ui.jsx';
import { decodePolyline, routePath } from '../lib/polyline.js';
import { parse, today } from '../lib/plan.js';

const SPORT = { Run: '🏃', TrailRun: '⛰️', Ride: '🚴', VirtualRide: '🚴', Walk: '🚶', Hike: '🥾', Swim: '🏊', WeightTraining: '🏋️', Workout: '💪' };

function when(a) {
  const d = a.date === today() ? 'Aujourd’hui' : parse(a.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' });
  const h = a.start ? String(a.start).slice(11, 16).replace(':', 'h') : '';
  return `${d}${h ? ` · ${h}` : ''}`;
}
const dur = (m) => (m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : `${m} min`);
const pace = (kmh) => { if (!kmh) return null; const s = 3600 / kmh; return `${Math.floor(s / 60)}'${String(Math.round(s % 60)).padStart(2, '0')}/km`; };

function Route({ polyline }) {
  const p = routePath(decodePolyline(polyline), 340, 170, 14);
  if (!p) return null;
  return (
    <svg className="route" viewBox="0 0 340 170">
      <defs>
        <linearGradient id="rt" x1="0" x2="1"><stop offset="0" stopColor="#34e2a6" /><stop offset="1" stopColor="#3b82f6" /></linearGradient>
        <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="rgba(255,255,255,.05)" /></pattern>
      </defs>
      <rect width="340" height="170" fill="url(#grid)" />
      <path d={p.d} fill="none" stroke="rgba(0,0,0,.5)" strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" />
      <path d={p.d} fill="none" stroke="url(#rt)" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={p.start[0]} cy={p.start[1]} r="5" fill="#34e2a6" stroke="#0b0f0e" strokeWidth="2" />
      <circle cx={p.end[0]} cy={p.end[1]} r="5" fill="#f2f3f3" stroke="#0b0f0e" strokeWidth="2" />
    </svg>
  );
}

function ActivityCard({ a, me, onKudo }) {
  const stats = [
    a.distanceKm ? ['Distance', `${a.distanceKm} km`] : null,
    a.dplus ? ['D+', `${a.dplus} m`] : null,
    a.movingMin ? ['Temps', dur(a.movingMin)] : null,
    a.paceKmh && /Run/.test(a.type || '') ? ['Allure', pace(a.paceKmh)] : null,
    a.hrAvg ? ['FC moy.', `${a.hrAvg}`] : null,
  ].filter(Boolean).slice(0, 4);
  const count = (a.lumioKudos?.length || 0) + (a.kudos || 0);
  return (
    <div className="card glass act-card">
      <div className="act-head">
        <Avatar src={a.avatar} name={a.userName} size={42} />
        <div className="act-who"><b>{a.userId === me ? 'Toi' : a.userName}</b><span className="muted small">{when(a)} · {a.source === 'coros' ? 'COROS' : 'Strava'}</span></div>
      </div>
      <h3 className="act-title">{SPORT[a.type] || '🏃'} {a.name || a.type}</h3>
      <div className="act-stats">{stats.map(([l, v]) => <div key={l}><span className="muted small">{l}</span><b>{v}</b></div>)}</div>
      {a.polyline && <Route polyline={a.polyline} />}
      <div className="act-foot">
        <button className={`kudo ${a.kudoed ? 'on' : ''}`} onClick={() => onKudo(a)} disabled={a.userId === me}>
          <Icon name="thumb" size={20} /> {a.kudoed ? 'Bravo !' : 'Bien joué'}
        </button>
        {count > 0 && <span className="muted small">{a.lumioKudos?.length ? `${a.lumioKudos.join(', ')}` : ''}{a.lumioKudos?.length && a.kudos ? ' + ' : ''}{a.kudos ? `${a.kudos} sur Strava` : ''}</span>}
      </div>
    </div>
  );
}

export default function Feed({ client, go, pending, clearPending }) {
  const [seg, setSeg] = useState(pending ? 'msg' : 'feed');
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const load = () => client?.feed(21).then((r) => { setData(r); setErr(''); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [client]);

  const kudo = async (a) => {
    setData((d) => ({ ...d, activities: d.activities.map((x) => (x.key === a.key ? { ...x, kudoed: !x.kudoed, lumioKudos: x.kudoed ? x.lumioKudos.slice(0, -1) : [...(x.lumioKudos || []), 'Toi'] } : x)) }));
    try { await client.kudos(a.key); } catch (e) { setErr(e.message); }
  };

  return (
    <div className="page">
      <h1 className="page-title">Activités</h1>
      <div className="seg">
        <button className={seg === 'feed' ? 'on' : ''} onClick={() => setSeg('feed')}>Fil</button>
        <button className={seg === 'msg' ? 'on' : ''} onClick={() => setSeg('msg')}>Messages</button>
      </div>
      {seg === 'msg' ? (
        <Team client={client} connected={!!client} go={go} pending={pending} clearPending={clearPending} embedded />
      ) : (
        <>
          {err && <div className="warn">{err}</div>}
          {!data && !err && <p className="muted pad">Chargement…</p>}
          {data?.activities?.length === 0 && (
            <div className="card glass">
              <p>Aucune activité pour l’instant. Connectez chacun votre Strava (ou COROS via intervals.icu) dans Profil pour voir vos sorties ici.</p>
              <button className="btn" onClick={() => go('profile')}>Connecter Strava</button>
            </div>
          )}
          {data?.activities?.map((a) => <ActivityCard key={`${a.userId}-${a.key}`} a={a} me={data.me?.id} onKudo={kudo} />)}
        </>
      )}
    </div>
  );
}
