import SessionCard from './SessionCard.jsx';
import { Icon } from './ui.jsx';
import { BLOCS, FORMATS } from '../data/knowledge.js';
import { addDays, daysBetween, monday, parse, today, weekOf } from '../lib/plan.js';

export function Hero({ title, sub, children }) {
  return (
    <div className="hero">
      <svg className="hero-bg" viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1f6f5c" /><stop offset="1" stopColor="#0f1512" /></linearGradient>
        </defs>
        <rect width="400" height="220" fill="url(#sky)" />
        <path d="M0 150 70 80l40 40 60-70 70 80 40-30 60 60 60-40v100H0z" fill="#16352c" />
        <path d="M0 180 60 130l50 30 70-50 60 50 50-20 110 40v40H0z" fill="#0f241d" />
        <path d="M150 52 170 50l-10 14z" fill="#e8f5ef" opacity=".7" />
      </svg>
      <div className="hero-shade" />
      <div className="hero-txt">
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {children}
    </div>
  );
}

export default function Home({ state, onOpen, go, onInjury }) {
  const { profile, goal, sessions, injury } = state;
  const t = today();
  const todays = sessions.filter((s) => s.date === t);
  const next = sessions.filter((s) => s.date > t && !s.done).slice(0, 2);
  const cur = sessions.find((s) => s.date >= monday(t)) || sessions[0];
  const bloc = cur ? BLOCS[cur.adapted ? 'BL' : cur.bloc] : null;
  const weeksLeft = Math.max(0, Math.ceil(daysBetween(t, goal.date) / 7));
  const wk = weekOf(sessions, monday(t));
  const done = wk.filter((s) => s.done).length;
  const lastWeekDone = weekOf(sessions, addDays(monday(t), -7)).filter((s) => s.done).length;

  return (
    <div className="page">
      <div className="brand">LUMIO <span>TRAIL</span></div>
      <Hero title={`Salut ${profile.name} 👋`} sub={`${goal.name} · ${goal.distance} km${goal.dplus ? ` · ${goal.dplus} m D+` : ''} · J-${Math.max(0, daysBetween(t, goal.date))}`} />

      <div className="card stat-card">
        <div>
          <div className="eyebrow">{bloc?.label || 'Plan'}</div>
          <div className="big-num">{weeksLeft} <small>semaines avant l'objectif</small></div>
          <div className="muted small">{FORMATS[goal.format]?.label} · {profile.level === 'initie' ? 'Initié' : profile.level === 'expert' ? 'Expert' : 'Performer'}</div>
        </div>
        <div className="ring" style={{ '--p': wk.length ? done / wk.length : 0 }}><span>{done}/{wk.length}</span></div>
      </div>
      {bloc && <p className="muted small pad">{bloc.desc}</p>}

      {injury?.active && (
        <button className="banner warn" onClick={onInjury}>
          <Icon name="bandage" /><span><b>Douleur : {injury.zoneLabel} ({injury.pain}/10)</b><br />Tes séances sont adaptées. Mets à jour ta douleur ici.</span>
        </button>
      )}

      <div className="section-title">Aujourd'hui</div>
      {todays.length ? todays.map((s) => <SessionCard key={s.id} s={s} onOpen={onOpen} active={!s.done} />) : <div className="card muted">Repos aujourd'hui. Le repos fait partie de l'entraînement 😉</div>}

      {next.length > 0 && <div className="section-title">À venir</div>}
      {next.map((s) => <div key={s.id}><div className="day-label">{parse(s.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' })}</div><SessionCard s={s} onOpen={onOpen} /></div>)}

      <div className="tiles">
        <button className="tile" onClick={onInjury}><Icon name="bandage" /><span>J'ai mal</span></button>
        <button className="tile" onClick={() => go('nutrition')}><Icon name="food" /><span>Nutrition</span></button>
        <button className="tile" onClick={() => go('library')}><Icon name="dumbbell" /><span>Exercices</span></button>
      </div>
      {lastWeekDone > 0 && <p className="muted small pad">Semaine dernière : {lastWeekDone} séance{lastWeekDone > 1 ? 's' : ''} faite{lastWeekDone > 1 ? 's' : ''}.</p>}
    </div>
  );
}
