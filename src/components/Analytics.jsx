import { useEffect, useState } from 'react';
import { Icon } from './ui.jsx';
import { addDays, monday, parse, today, weekOf } from '../lib/plan.js';

const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const last = (arr, k) => [...arr].reverse().find((x) => x[k] != null);
const fmtH = (min) => `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')}`;

function Bars({ values, labels, color = '#34e2a6', height = 90, hi, unit = '' }) {
  const max = Math.max(1, ...values);
  const w = 100 / values.length;
  return (
    <div className="bars">
      <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" style={{ height }}>
        {values.map((v, i) => {
          const h = Math.max(v ? 2 : 0.8, (v / max) * (height - 4));
          return <rect key={i} x={i * w + w * 0.22} y={height - h} width={w * 0.56} height={h} rx="1.5" fill={i === hi ? color : v ? `${color}88` : 'rgba(255,255,255,.12)'} />;
        })}
      </svg>
      <div className="bars-labels">{labels.map((l, i) => <span key={i} className={i === hi ? 'on' : ''}>{l}</span>)}</div>
      {unit && <span className="muted small">{unit}</span>}
    </div>
  );
}

function Gauge({ value, min, max, color, label }) {
  const p = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const a = Math.PI * (1 - p);
  const x = 60 + 46 * Math.cos(a);
  const y = 60 - 46 * Math.sin(a);
  return (
    <svg viewBox="0 0 120 70" className="gauge">
      <path d="M14 60a46 46 0 0 1 92 0" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="9" strokeLinecap="round" />
      <path d={`M14 60A46 46 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}`} fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" />
      <text x="60" y="58" textAnchor="middle" fill="#f2f3f3" fontSize="11" fontWeight="600">{label}</text>
    </svg>
  );
}

function Tile({ icon, title, children, color }) {
  return (
    <div className="card glass a-tile">
      <div className="a-title" style={{ color }}><Icon name={icon} size={20} /> <span>{title}</span></div>
      {children}
    </div>
  );
}

function formState(tsb) {
  if (tsb == null) return null;
  if (tsb < -30) return { label: 'Surcharge', color: '#ef4444', tip: 'Fatigue très élevée : allège les prochains jours.' };
  if (tsb < -10) return { label: 'Productif', color: '#f97316', tip: 'Tu encaisses bien la charge, c’est là qu’on progresse.' };
  if (tsb <= 5) return { label: 'Maintien', color: '#eab308', tip: 'Charge stable : ta forme se maintient.' };
  return { label: 'Frais', color: '#34e2a6', tip: 'Bien récupéré : idéal avant une course ou une séance clé.' };
}

export default function Analytics({ client, state, go }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { client?.wellness(84).then(setD).catch((e) => setErr(e.message)); }, [client]);

  const t = today();
  const mon = monday(t);
  const W = d?.wellness || [];
  const A = (d?.activities || []).filter((a) => a.date);
  const runs = A.filter((a) => /Run|Hike|Walk/i.test(a.type || ''));

  // Km et D+ par semaine (12 semaines)
  const weeks = Array.from({ length: 12 }, (_, i) => addDays(mon, -7 * (11 - i)));
  const kmWeek = weeks.map((w) => Math.round(runs.filter((a) => a.date >= w && a.date <= addDays(w, 6)).reduce((n, a) => n + (a.distanceKm || 0), 0)));
  const dpWeek = weeks.map((w) => runs.filter((a) => a.date >= w && a.date <= addDays(w, 6)).reduce((n, a) => n + (a.dplus || 0), 0));
  // Charge de la semaine en cours, jour par jour
  const days = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const loadDay = days.map((x) => A.filter((a) => a.date === x).reduce((n, a) => n + (a.load || 0), 0));
  const loadWeek = loadDay.reduce((a, b) => a + b, 0);
  const lw = last(W, 'ctl');
  const ctl = lw?.ctl;
  const atl = lw?.atl;
  const tsb = ctl != null && atl != null ? Math.round(ctl - atl) : null;
  const fs = formState(tsb);
  const reco = ctl ? [Math.round(ctl * 7 * 0.85), Math.round(ctl * 7 * 1.25)] : null;
  // Sommeil, VFC, FC repos
  const sleep7 = Array.from({ length: 7 }, (_, i) => W.find((w) => w.date === addDays(t, i - 6))?.sleepMin || 0);
  const ls = last(W, 'sleepMin');
  const hrvs = W.filter((w) => w.hrv).slice(-30).map((w) => w.hrv);
  const hrvLast = last(W, 'hrv')?.hrv;
  const hrvAvg = avg(hrvs);
  const sd = hrvs.length > 3 ? Math.sqrt(avg(hrvs.map((h) => (h - hrvAvg) ** 2))) : null;
  const hrvState = hrvLast && sd ? (hrvLast < hrvAvg - sd ? ['Réduite', '#f97316'] : hrvLast > hrvAvg + sd ? ['Élevée', '#3b82f6'] : ['Normale', '#34e2a6']) : null;
  const rhr = last(W, 'restingHR');
  const rhrAvg = avg(W.filter((w) => w.restingHR).slice(-30).map((w) => w.restingHR));
  const weight = last(W, 'weight');
  // Plan
  const sessions = state.sessions || [];
  const month = sessions.filter((s) => s.date >= addDays(t, -28) && s.date <= t && s.code !== 'C');
  const doneRate = month.length ? Math.round((month.filter((s) => s.done).length / month.length) * 100) : null;
  const reAvg = avg(month.filter((s) => s.feedback?.re).map((s) => s.feedback.re));
  const wk = weekOf(sessions, mon);

  return (
    <div className="page">
      <div className="page-head">
        <div><span className="muted small">{parse(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} / {parse(t).toLocaleDateString('fr-FR', { weekday: 'short' })}</span><h1>Analyse</h1></div>
      </div>
      {err && <div className="warn">{err}</div>}
      {d?.error && (
        <div className="card glass"><p>{d.error}</p><button className="btn" onClick={() => go('profile')}>Connecter</button></div>
      )}
      {!d && !err && <p className="muted pad">Chargement de tes données…</p>}

      <Tile icon="cal" title="Mon plan" color="#34e2a6">
        <div className="a-row">
          <div><div className="a-big">{wk.filter((s) => s.done).length}/{wk.length}</div><span className="muted small">séances cette semaine</span></div>
          <div><div className="a-big">{doneRate ?? '–'}<small>%</small></div><span className="muted small">réalisées sur 4 sem.</span></div>
          <div><div className="a-big">{reAvg ? reAvg.toFixed(1) : '–'}</div><span className="muted small">RE moyen</span></div>
        </div>
      </Tile>

      {d && (
        <>
          <Tile icon="chart" title="Charge d'entraînement hebdo." color="#5eead4">
            <div className="a-row">
              <div><div className="a-big">{Math.round(loadWeek)}</div>{reco && <span className="muted small">{reco[0]}-{reco[1]} recommandé</span>}</div>
              <Bars values={loadDay} labels={['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']} hi={(parse(t).getDay() + 6) % 7} color="#5eead4" height={60} />
            </div>
          </Tile>

          {fs && (
            <Tile icon="bolt" title="Niveau d'entraînement" color="#fb923c">
              <div className="a-state" style={{ color: fs.color }}>{fs.label}</div>
              <p className="muted small">{fs.tip}</p>
              <div className="a-row three">
                <div><div className="a-mid">{Math.round(atl)}</div><span className="muted small">Fatigue (7 j)</span></div>
                <div><div className="a-mid">{Math.round(ctl)}</div><span className="muted small">Condition physique</span></div>
                <div><div className="a-mid">{tsb > 0 ? '+' : ''}{tsb}</div><span className="muted small">Forme</span></div>
              </div>
            </Tile>
          )}

          {fs && (
            <Tile icon="heart" title="Récupération" color="#2dd4bf">
              <div className="a-row">
                <div><div className="a-big">{Math.max(0, Math.min(100, Math.round(70 + tsb * 1.5)))}<small>%</small></div><span className="muted small">estimée d’après ta forme</span></div>
                <Gauge value={tsb} min={-40} max={20} color={fs.color} label={fs.label} />
              </div>
            </Tile>
          )}

          <Tile icon="run" title="Kilomètres par semaine" color="#fbbf24">
            <div className="a-row">
              <div><div className="a-big">{kmWeek[11]}<small> km</small></div><span className="muted small">{dpWeek[11]} m D+ cette semaine</span></div>
              <div><div className="a-mid">{Math.round(avg(kmWeek.slice(-4)) || 0)} km</div><span className="muted small">moy. 4 sem.</span></div>
            </div>
            <Bars values={kmWeek} labels={weeks.map((w, i) => (i % 2 ? '' : parse(w).toLocaleDateString('fr-FR', { day: 'numeric', month: 'numeric' })))} hi={11} color="#fbbf24" height={80} />
          </Tile>

          {ls && (
            <Tile icon="moon" title="Sommeil" color="#818cf8">
              <div className="a-row">
                <div><div className="a-big">{ls.sleepScore ?? '–'}</div><span className="muted small">score</span></div>
                <div><div className="a-big">{fmtH(ls.sleepMin)}</div><span className="muted small">dernière nuit</span></div>
              </div>
              <Bars values={sleep7} labels={Array.from({ length: 7 }, (_, i) => parse(addDays(t, i - 6)).toLocaleDateString('fr-FR', { weekday: 'narrow' }))} hi={6} color="#818cf8" height={50} />
            </Tile>
          )}

          {hrvLast && (
            <Tile icon="heart" title="VFC nocturne" color="#22d3ee">
              <div className="a-state" style={{ color: hrvState?.[1] }}>{hrvState?.[0] || `${Math.round(hrvLast)} ms`}</div>
              <p className="muted small">Dernière {Math.round(hrvLast)} ms · moyenne 30 j {Math.round(hrvAvg)} ms{sd ? ` · plage normale ${Math.round(hrvAvg - sd)}-${Math.round(hrvAvg + sd)} ms` : ''}</p>
              {hrvState?.[0] === 'Réduite' && <p className="small">VFC basse : privilégie une séance facile aujourd’hui.</p>}
            </Tile>
          )}

          {rhr && (
            <Tile icon="heart" title="FC au repos" color="#f472b6">
              <div className="a-row">
                <div><div className="a-big">{rhr.restingHR}<small> bpm</small></div><span className="muted small">moy. 30 j {Math.round(rhrAvg)} bpm</span></div>
                {rhr.restingHR > rhrAvg + 5 && <span className="small warn-txt">+{Math.round(rhr.restingHR - rhrAvg)} : fatigue ou début de maladie ?</span>}
              </div>
            </Tile>
          )}

          {weight && (
            <Tile icon="user" title="Poids" color="#fb7185">
              <div className="a-big">{weight.weight}<small> kg</small></div>
            </Tile>
          )}

          {d && !W.length && !d.error && <p className="muted small pad">Sommeil, VFC et FC au repos s’affichent si ta montre les envoie à intervals.icu (Settings › Connections › COROS : coche les données de santé).</p>}
        </>
      )}
    </div>
  );
}
