import CorosLogo from './CorosLogo.jsx';
import { useEffect, useMemo, useState } from 'react';
import Avatar from './Avatar.jsx';
import MapView from './MapView.jsx';
import { Icon } from './ui.jsx';
import { decodePolyline } from '../lib/polyline.js';
import { parse } from '../lib/plan.js';

export const SPORT = {
  Run: ['run', '#f5b942', 'Course'], TrailRun: ['mountain', '#f5b942', 'Trail'], Ride: ['bike', '#38bdf8', 'Vélo'], VirtualRide: ['bike', '#38bdf8', 'Vélo'],
  Walk: ['run', '#a3e635', 'Marche'], Hike: ['mountain', '#a3e635', 'Rando'], Swim: ['run', '#60a5fa', 'Natation'],
  WeightTraining: ['dumbbell', '#d946ef', 'Musculation'], Workout: ['dumbbell', '#d946ef', 'Renfo'],
};
export const sportOf = (t) => SPORT[t] || (/run/i.test(t || '') ? SPORT.Run : /ride|bike/i.test(t || '') ? SPORT.Ride : ['run', '#f5b942', t || 'Activité']);
export const fmtDur = (min) => { const m = Math.round(min || 0); return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:00` : `${m}:00`; };
export const fmtPace = (sec) => (sec ? `${Math.floor(sec / 60)}'${String(Math.round(sec % 60)).padStart(2, '0')}"` : '–');
export const paceSec = (kmh) => (kmh ? 3600 / kmh : null);

function Profile({ profile }) {
  if (!profile || profile.length < 3) return null;
  const w = 340, h = 110;
  const maxD = profile[profile.length - 1][0] || 1;
  const alts = profile.map((p) => p[1]);
  const lo = Math.min(...alts), hi = Math.max(...alts);
  const y = (a) => h - 8 - ((a - lo) / (hi - lo || 1)) * (h - 24);
  const d = profile.map((p, i) => `${i ? 'L' : 'M'}${((p[0] / maxD) * w).toFixed(1)},${y(p[1]).toFixed(1)}`).join('');
  return (
    <div className="card glass">
      <div className="row-between"><b>Altitude</b><span className="muted small">{Math.round(lo)} – {Math.round(hi)} m</span></div>
      <svg viewBox={`0 0 ${w} ${h}`} className="elev">
        <defs><linearGradient id="elg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d7ff3a" stopOpacity=".55" /><stop offset="1" stopColor="#d7ff3a" stopOpacity="0" /></linearGradient></defs>
        <path d={`${d}L${w},${h}L0,${h}Z`} fill="url(#elg)" />
        <path d={d} fill="none" stroke="#d7ff3a" strokeWidth="2" />
      </svg>
      <div className="row-between muted small"><span>0 km</span><span>{maxD.toFixed(1)} km</span></div>
    </div>
  );
}

export default function ActivityDetail({ a, client, me, onClose, onKudo }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { client.activity(a.key, a.userId).then(setD).catch((e) => setErr(e.message)); }, [a.key]);
  const points = useMemo(() => (d?.points?.length ? d.points : decodePolyline(d?.polyline || a.polyline)), [d, a.polyline]);
  const [icon, color, label] = sportOf(a.type);
  const sum = { ...(d?.summary || {}), ...a };
  const stats = [
    ['Durée', fmtDur(a.movingMin)],
    ['Allure moyenne', a.paceKmh ? `${fmtPace(paceSec(a.paceKmh))} /km` : '–'],
    ['Meilleur km', d?.bestKmSec ? `${fmtPace(d.bestKmSec)} /km` : '–'],
    ['FC moyenne', a.hrAvg ? `${a.hrAvg} bpm` : '–'],
    ['FC max', sum.hrMax ? `${Math.round(sum.hrMax)} bpm` : '–'],
    ['Dénivelé pos.', `${a.dplus || 0} m`],
    ['Calories', sum.calories ? `${Math.round(sum.calories)} kcal` : '–'],
    ['Charge', a.load ? `${Math.round(a.load)}` : '–'],
    ['Temps total', a.elapsedMin ? fmtDur(a.elapsedMin) : '–'],
  ];
  const date = parse(a.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  const hour = a.start ? String(a.start).slice(11, 16) : '';

  return (
    <div className="act-detail">
      <div className="ad-map">
        {points.length > 1 ? <MapView points={points} style="sat" interactive padding={40} /> : <div className="ad-nomap"><Icon name={icon} size={64} /></div>}
        <div className="ad-top">
          <button className="round glass-btn" onClick={onClose}><Icon name="back" /></button>
          <span className="ad-ico" style={{ color }}><Icon name={icon} size={26} /></span>
          <div className="ad-title"><b>{a.name || label}</b><span>{date}{hour ? ` à ${hour}` : ''}</span></div>
        </div>
      </div>
      <div className="ad-panel">
        <div className="ad-grab" />
        <div className="row-between">
          <span className="ad-src">{a.source === 'coros' ? <><CorosLogo size={14} /> COROS</> : 'STRAVA'}</span>
        </div>
        <div className="row-between ad-hero">
          <div><div className="ad-dist">{a.distanceKm ? a.distanceKm.toFixed(2) : '–'}<small> km</small></div><span className="muted">Dist.</span></div>
          <div className="ad-who"><Avatar src={a.avatar} name={a.userName} size={64} /><span>{a.userId === me ? 'Toi' : a.userName}</span></div>
        </div>
        <div className="ad-grid">{stats.map(([l, v]) => <div key={l}><b>{v}</b><span className="muted small">{l}</span></div>)}</div>
        {a.userId !== me && (
          <button className={`kudo big ${a.kudoed ? 'on' : ''}`} onClick={() => onKudo(a)}><Icon name="thumb" size={22} /> {a.kudoed ? 'Bravo envoyé !' : 'Bien joué'}</button>
        )}
        {a.lumioKudos?.length > 0 && <p className="muted small">👍 {a.lumioKudos.join(', ')}</p>}
        {err && <div className="warn">{err}</div>}
        {!d && !err && <p className="muted small">Chargement du parcours…</p>}
        <Profile profile={d?.profile} />
        {d?.splits?.length > 0 && (
          <div className="card glass">
            <b>Kilomètre par kilomètre</b>
            <div className="splits">
              <div className="sp head"><span>km</span><span>Allure</span><span /><span>FC</span><span>D+</span></div>
              {d.splits.map((s) => {
                const fast = Math.min(...d.splits.map((x) => x.sec));
                const slow = Math.max(...d.splits.map((x) => x.sec));
                const w = 30 + 70 * (1 - (s.sec - fast) / (slow - fast || 1));
                return (
                  <div key={s.km} className="sp">
                    <span>{s.dist < 0.95 ? s.dist.toFixed(2) : s.km}</span>
                    <span>{fmtPace(s.sec)}</span>
                    <span className="sp-bar"><i style={{ width: `${w}%` }} /></span>
                    <span>{s.hr || '–'}</span>
                    <span>{s.up}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {d?.summary?.description && <div className="card glass"><p>{d.summary.description}</p></div>}
      </div>
    </div>
  );
}
