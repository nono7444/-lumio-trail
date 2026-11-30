import { useEffect, useState } from 'react';
import { ActivityLine } from './Analysis.jsx';
import { Icon } from './ui.jsx';

// Activités récentes reçues de COROS (via intervals.icu) et de Strava
export default function Activities({ client, sessions, onOpen, go }) {
  const [list, setList] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    client?.activities(30).then((r) => { setList(r.activities || []); if (r.error) setErr(r.error); }).catch((e) => setErr(e.message));
  }, [client]);
  return (
    <div className="page">
      <h1 className="page-title" style={{ paddingLeft: 76 }}>Activités</h1>
      <p className="muted small pad">Tes sorties enregistrées sur COROS (via intervals.icu) et Strava. Touche une activité pour l'analyser avec la séance prévue ce jour-là.</p>
      {err && <div className="warn">{err}</div>}
      {list === null && !err && <p className="muted pad">Chargement…</p>}
      {list?.length === 0 && (
        <div className="card glass">
          <p>Aucune activité pour l'instant.</p>
          <button className="btn" onClick={() => go('profile')}>Connecter COROS ou Strava</button>
        </div>
      )}
      <div className="card glass list">
        {(list || []).map((a) => {
          const s = sessions.find((x) => x.date === a.date && x.code !== 'M' && x.code !== 'C');
          return (
            <button key={`${a.source}-${a.id}`} className="list-row" onClick={() => s && onOpen(s)} disabled={!s}>
              <ActivityLine a={a} />
              {s ? <span className="tag">{s.analysis ? '✓' : 'Analyser'}</span> : <Icon name="next" size={16} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
