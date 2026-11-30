import { useEffect, useRef, useState } from 'react';
import { Icon } from './ui.jsx';
import { fmtMin } from './SessionCard.jsx';
import { parse } from '../lib/plan.js';
import { ActivityLine } from './Analysis.jsx';

const dayTxt = (d) => parse(d).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });

export default function Team({ client, connected, go, pending, clearPending }) {
  const [friends, setFriends] = useState([]);
  const [msgs, setMsgs] = useState([]);
  const [me, setMe] = useState(null);
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const end = useRef(null);

  const load = async () => {
    if (!client) return;
    try {
      const [f, m] = await Promise.all([client.friends(), client.messages()]);
      setFriends(f.friends || []);
      setMsgs(m.messages || []);
      setMe(m.me);
      setErr('');
    } catch (e) { setErr(e.message); }
  };

  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, [client]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [msgs.length]);
  useEffect(() => { if (pending) { setText(pending.text); } }, [pending]);

  const send = async (t = text, ref = pending?.ref) => {
    if (!t.trim()) return;
    try {
      const m = await client.send(t.trim(), ref);
      setMsgs((x) => [...x, m]);
      setText('');
      clearPending();
    } catch (e) { setErr(e.message); }
  };

  if (!connected) {
    return (
      <div className="page">
        <h1 className="page-title">Équipe</h1>
        <div className="card">
          <p>Connecte-toi au serveur Lumio avec ton compte Jellyfin pour voir le programme de ton frère, discuter et sauvegarder ton plan sur le serveur.</p>
          <button className="btn primary" onClick={() => go('profile')}>Se connecter</button>
        </div>
      </div>
    );
  }

  return (
    <div className="page chat-page">
      <h1 className="page-title">Équipe</h1>
      {err && <div className="warn">{err}</div>}
      {friends.length === 0 && <div className="card glass muted">Personne d'autre n'utilise encore Lumio Trail. Dès que ton frère aura créé son plan, il apparaîtra ici.</div>}
      {friends.map((f) => (
        <div key={f.id} className="card glass friend">
          <div className="row-between"><b>{f.name}</b>{f.goal && <span className="tag">{f.goal.name} · {f.goal.distance} km</span>}</div>
          <p className="muted small">{f.doneWeek} séance{f.doneWeek > 1 ? 's' : ''} sur les 7 derniers jours{f.injury ? ` · douleur ${f.injury.zone} ${f.injury.pain}/10` : ''}</p>
          {f.lastDone && <p className="small">✅ {dayTxt(f.lastDone.date)} : <b>{f.lastDone.title}</b>{f.lastDone.feedback ? ` (RE ${f.lastDone.feedback.re})` : ''}</p>}
          {f.next && <p className="small">⏭️ {dayTxt(f.next.date)} : {f.next.title} {fmtMin(f.next.minutes)}</p>}
          {f.activities?.length > 0 && (
            <details className="acts"><summary className="small">Ses activités Strava ({f.activities.length})</summary>{f.activities.map((a) => <div key={a.id} className="act-item"><ActivityLine a={a} /></div>)}</details>
          )}
          {!f.strava && <p className="muted small">Strava pas encore connecté.</p>}
          {f.lastDone && <button className="chip" onClick={() => send(`💪 Bravo ${f.name} pour ta séance « ${f.lastDone.title} » !`, { type: 'session', id: f.lastDone.id, label: f.lastDone.title })}>👏 Bravo</button>}
        </div>
      ))}

      <div className="section-title">Messages</div>
      <div className="chat">
        {msgs.map((m) => (
          <div key={m.id} className={`bubble ${m.userId === me?.id ? 'mine' : ''}`}>
            {m.userId !== me?.id && <span className="b-name">{m.name}</span>}
            {m.ref && <span className="b-ref">🏃 {m.ref.label}</span>}
            <span>{m.text}</span>
            <span className="b-time">{new Date(m.createdAt).toLocaleString('fr-FR', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</span>
          </div>
        ))}
        <div ref={end} />
      </div>
      <div className="composer">
        {pending?.ref && <span className="b-ref">🏃 {pending.ref.label} <button onClick={clearPending}>✕</button></span>}
        <div className="row-between">
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Message…" onKeyDown={(e) => e.key === 'Enter' && send()} />
          <button className="round primary" onClick={() => send()}><Icon name="send" size={20} /></button>
        </div>
      </div>
    </div>
  );
}
