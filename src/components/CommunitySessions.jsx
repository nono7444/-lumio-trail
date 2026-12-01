import { useEffect, useState } from 'react';
import Avatar from './Avatar.jsx';
import { Icon } from './ui.jsx';
import { CODES } from '../data/knowledge.js';
import { parse, today } from '../lib/plan.js';

const fmtMin = (m) => (m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : `${m} min`);
const SCORE = { ok: '✅', partiel: '🟡', trop: '🟠' };

// Séances du plan validées par chacun, avec kudos (comme Strava)
export default function CommunitySessions({ client, go }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [who, setWho] = useState('all');
  const load = () => client?.community(45).then((r) => { setData(r); setErr(''); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [client]);
  if (!client) return <p className="muted pad">Connecte-toi au serveur Lumio pour voir la communauté.</p>;
  const me = data?.me?.id;
  const people = [...new Map((data?.sessions || []).map((s) => [s.userId, s.userName]))];
  const list = (data?.sessions || []).filter((s) => who === 'all' || s.userId === who);

  const kudo = async (s) => {
    setData((d) => ({ ...d, sessions: d.sessions.map((x) => (x.key === s.key ? { ...x, kudoed: !x.kudoed, kudoCount: (x.kudoCount ?? x.lumioKudos.length) + (x.kudoed ? -1 : 1) } : x)) }));
    try { await client.kudos(s.key); } catch (e) { setErr(e.message); }
  };

  return (
    <>
      {people.length > 1 && (
        <div className="chips">
          <button className={`chip ${who === 'all' ? 'on' : ''}`} onClick={() => setWho('all')}>Tous</button>
          {people.map(([id, name]) => <button key={id} className={`chip ${who === id ? 'on' : ''}`} onClick={() => setWho(id)}>{id === me ? 'Moi' : name}</button>)}
        </div>
      )}
      {err && <div className="warn">{err}</div>}
      {!data && !err && <p className="muted pad">Chargement…</p>}
      {data && !list.length && <div className="card glass"><p>Aucune séance validée ces dernières semaines. Quand l’un de vous coche « J’ai fait la séance », elle apparaît ici.</p></div>}
      {list.map((s) => {
        const c = CODES[s.code] || CODES.E;
        const count = s.kudoCount ?? s.lumioKudos.length;
        const mine = s.userId === me;
        return (
          <div key={s.key} className="card glass cs-card" style={{ '--c': c.color }}>
            <div className="cs-head">
              <Avatar src={data.avatars?.[s.userId]} name={s.userName} size={40} />
              <div className="cs-who"><b>{mine ? 'Toi' : s.userName}</b><span className="muted small">{s.date === today() ? 'Aujourd’hui' : parse(s.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' })}</span></div>
              <span className="cs-code">{c.label}</span>
            </div>
            <h3>{s.title}</h3>
            <div className="cs-stats">
              {s.minutes ? <span><b>{fmtMin(s.minutes)}</b><small>prévu</small></span> : null}
              {s.rpe ? <span><b>{s.rpe}/10</b><small>ressenti</small></span> : null}
              {s.grade ? <span><b>{'★'.repeat(s.grade)}</b><small>débrief</small></span> : null}
            </div>
            {s.verdict && <p className="small">{SCORE[s.score] || '✨'} {s.verdict}</p>}
            {s.note && <p className="muted small">« {s.note} »</p>}
            {s.pain > 3 && <p className="small warn-txt">Douleur {s.pain}/10 signalée</p>}
            <div className="cs-foot">
              <span className="muted small">{count ? `${count} kudo${count > 1 ? 's' : ''}${s.lumioKudos.length ? ` · ${s.lumioKudos.join(', ')}` : ''}` : mine ? 'Pas encore de kudos' : 'Sois le premier !'}</span>
              {!mine && <button className={`kudo-btn ${s.kudoed ? 'on' : ''}`} onClick={() => kudo(s)} aria-label="Kudo"><Icon name="thumb" size={20} /></button>}
            </div>
          </div>
        );
      })}
      {data && <button className="btn ghost wide" onClick={load}>Actualiser</button>}
    </>
  );
}
