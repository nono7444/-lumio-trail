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

const fmtPace = (sec) => (sec ? `${Math.floor(sec / 60)}'${String(Math.round(sec % 60)).padStart(2, '0')}` : '—');
const OK = { ok: 'good', vite: 'warn', lent: 'warn', haut: 'warn', bas: 'meh' };

export function AnalysisCard({ analysis }) {
  if (!analysis) return null;
  const reps = analysis.reps || [];
  const m = analysis.metrics || {};
  const lines = String(analysis.text || '').split('\n').filter(Boolean);
  return (
    <div className={`card glass analysis ${analysis.score}`}>
      <div className="row-between"><b><Icon name="sparkle" size={18} /> {analysis.verdict}</b><span className="tag soft">{analysis.source === 'ia' ? 'Coach IA' : 'Coach auto'}</span></div>
      {analysis.note ? (
        <div className="stars" aria-label={`Note ${analysis.note} sur 5`}>{[1, 2, 3, 4, 5].map((i) => <span key={i} className={i <= analysis.note ? 'on' : ''}>★</span>)}<span className="muted small"> {analysis.note}/5</span></div>
      ) : null}
      {analysis.activity && <p className="muted small">{analysis.activity.name} · {analysis.activity.distanceKm} km · {analysis.activity.movingMin} min{analysis.activity.hrAvg ? ` · FC ${analysis.activity.hrAvg}` : ''}</p>}
      {(m.meanPace || m.meanHr || m.cv != null || m.highPct != null) && (
        <div className="a-metrics">
          {m.meanPace ? <div><b>{fmtPace(m.meanPace)}</b><span>allure moy. répét.</span></div> : null}
          {m.meanHr ? <div><b>{m.meanHr}</b><span>FC moy. répét.</span></div> : null}
          {m.cv != null ? <div><b>{m.cv} %</b><span>écart entre répét.</span></div> : null}
          {m.fade != null ? <div><b>{m.fade > 0 ? '+' : ''}{m.fade} %</b><span>1re → dernière</span></div> : null}
          {m.highPct != null ? <div><b>{m.highPct} %</b><span>temps trop haut</span></div> : null}
          {m.durationPct ? <div><b>{m.durationPct} %</b><span>de la durée prévue</span></div> : null}
        </div>
      )}
      {reps.length > 0 && (
        <table className="reps">
          <thead><tr><th>#</th><th>Durée</th><th>Allure</th><th>FC</th></tr></thead>
          <tbody>{reps.map((r) => (
            <tr key={r.n}><td>{r.n}</td><td>{r.min >= 1 ? `${r.min}'` : `${Math.round(r.min * 60)}"`}</td>
              <td className={OK[r.paceOk] || ''}>{fmtPace(r.pace)}{r.paceOk && r.paceOk !== 'ok' ? ` ${r.paceOk === 'vite' ? '↑' : '↓'}` : ''}</td>
              <td className={OK[r.hrOk] || ''}>{r.hr || '—'}</td></tr>
          ))}</tbody>
        </table>
      )}
      <div className="a-text">{lines.map((l, i) => <p key={i} className={l.startsWith('✓') ? 'good' : l.startsWith('•') ? 'bad' : l.startsWith('→') ? 'tip' : i === 0 ? 'head' : ''}>{l}</p>)}</div>
    </div>
  );
}

// Lie la séance prévue à une activité COROS / Strava, puis demande l'analyse au serveur
export default function Analysis({ s, client, targets, onDone }) {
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
      const r = await client.analyze(s, a, s.feedback, targets);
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
