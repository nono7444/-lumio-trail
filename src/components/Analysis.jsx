import { useState } from 'react';
import { Icon } from './ui.jsx';
import { addDays, parse } from '../lib/plan.js';

export function ActivityLine({ a }) {
  return (
    <span className="act-line">
      <b>{a.name || a.type}</b>
      <span className="muted small">
        {[a.source === 'coros' ? 'COROS' : 'Strava', parse(a.date).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' }), a.distanceKm ? `${a.distanceKm} km` : null, a.movingMin ? `${a.movingMin} min` : null, a.dplus ? `${a.dplus} m D+` : null, a.hrAvg ? `FC ${a.hrAvg}` : null].filter(Boolean).join(' · ')}
      </span>
    </span>
  );
}

export function AnalysisCard({ analysis }) {
  if (!analysis) return null;
  return (
    <div className={`card glass analysis ${analysis.score}`}>
      <div className="row-between"><b><Icon name="sparkle" size={18} /> {analysis.verdict}</b><span className="tag soft">{analysis.source === 'ia' ? 'Coach IA' : 'Analyse auto'}</span></div>
      {analysis.activity && <p className="muted small">{analysis.activity.name} · {analysis.activity.distanceKm} km · {analysis.activity.movingMin} min{analysis.activity.hrAvg ? ` · FC ${analysis.activity.hrAvg}` : ''}</p>}
      <p className="pre">{analysis.text}</p>
    </div>
  );
}

// Lie la séance prévue à une activité COROS / Strava, puis demande l'analyse au serveur
export default function Analysis({ s, client, onDone }) {
  const [list, setList] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  if (!client) return <p className="muted small pad">Connecte COROS (via intervals.icu) ou Strava dans Profil pour analyser tes séances.</p>;

  const load = async () => {
    setBusy(true); setErr('');
    try {
      const r = await client.activities(30);
      const near = (r.activities || []).filter((a) => a.date >= addDays(s.date, -2) && a.date <= addDays(s.date, 2));
      setList(near.length ? near : (r.activities || []).slice(0, 8));
      if (r.error) setErr(r.error);
      if (!(r.activities || []).length) setErr(r.error || 'Aucune activité trouvée. Vérifie que COROS est relié à intervals.icu ou que Strava est connecté.');
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };

  const analyze = async (a) => {
    setBusy(true); setErr('');
    try {
      const r = await client.analyze(s, a, s.feedback);
      onDone({ ...r, activity: a });
      setList(null);
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };

  return (
    <div className="pad">
      {!list && <button className="btn glass-btn wide" disabled={busy} onClick={load}><Icon name="sparkle" /> {busy ? 'Chargement…' : s.analysis ? 'Refaire l’analyse' : 'Analyser avec ma montre'}</button>}
      {list && (
        <div className="card glass">
          <b>Quelle activité correspond ?</b>
          {list.map((a) => (
            <button key={`${a.source}-${a.id}`} className="list-row" disabled={busy} onClick={() => analyze(a)}>
              <ActivityLine a={a} /><Icon name="next" size={18} />
            </button>
          ))}
          {busy && <p className="muted small">Analyse en cours…</p>}
        </div>
      )}
      {err && <div className="warn">{err}</div>}
    </div>
  );
}
