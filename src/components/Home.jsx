import SessionCard, { RestCard } from './SessionCard.jsx';
import { Icon } from './ui.jsx';
import Avatar from './Avatar.jsx';
import { BLOCS, FORMATS, LEVELS } from '../data/knowledge.js';
import { addDays, daysBetween, monday, parse, today, weekOf } from '../lib/plan.js';
import { reviewWeek } from '../lib/review.js';

export function Hero({ title, sub, children }) {
  return (
    <div className="hero">
      <div className="hero-txt">
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {children}
    </div>
  );
}

function SantaHat() {
  return (
    <svg className="santa-hat" viewBox="0 0 64 48" aria-hidden="true">
      <path d="M8 38 C14 14 34 2 52 10 C46 16 44 24 46 34 Z" fill="#e3263b" />
      <path d="M52 10 C58 12 60 20 58 26" stroke="#e3263b" strokeWidth="7" fill="none" strokeLinecap="round" />
      <circle cx="58" cy="28" r="6" fill="#fff" />
      <rect x="4" y="34" width="46" height="11" rx="5.5" fill="#fff" />
    </svg>
  );
}

export default function Home({ state, onOpen, go, onInjury, onAddGoal, onReview }) {
  const { profile, goal, sessions, injury } = state;
  const t = today();
  const todays = sessions.filter((s) => s.date === t);
  const next = sessions.filter((s) => s.date > t && !s.done).slice(0, 3);
  const cur = sessions.find((s) => s.date >= monday(t)) || sessions[0];
  const bloc = cur ? BLOCS[cur.adapted ? 'BL' : cur.bloc] : null;
  const wk = weekOf(sessions, monday(t));
  const done = wk.filter((s) => s.done).length;
  const lastWeekDone = weekOf(sessions, addDays(monday(t), -7)).filter((s) => s.done).length;
  const level = LEVELS.find((l) => l.id === profile.level)?.label;
  const rw = reviewWeek(t);
  const rwCount = rw ? weekOf(sessions, rw).length : 0;

  return (
    <div className="page">
      <div className="page-head">
        <span className="av-wrap"><Avatar src={profile.avatar} name={profile.name} size={46} onClick={() => go('profile')} />{state.theme === 'noel' && <SantaHat />}</span>
        <div><span className="muted small">{parse(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} / {parse(t).toLocaleDateString('fr-FR', { weekday: 'short' })}</span><h1>Aujourd'hui</h1></div>
      </div>
      <Hero
        title={state.theme === 'noel' ? `Joyeux Noël ${profile.name} 🎄` : `Salut ${profile.name} 👋`}
        sub={goal ? `${goal.name} · ${goal.distance} km${goal.dplus ? ` · ${goal.dplus} m D+` : ''} · J-${Math.max(0, daysBetween(t, goal.date))}` : 'Entraînement libre, sans objectif pour l’instant'}
      />

      <button className="card glass stat-card" onClick={() => go('program')}>
        <div>
          <div className="eyebrow">{bloc?.label || 'Plan'}</div>
          {goal ? (
            <div className="big-num">{Math.max(0, Math.ceil(daysBetween(t, goal.date) / 7))} <small>semaines avant l'objectif</small></div>
          ) : (
            <div className="big-num">{done}/{wk.length} <small>séances cette semaine</small></div>
          )}
          <div className="muted small">{goal ? `${FORMATS[goal.format]?.label} · ` : ''}{level}</div>
        </div>
        <div className="ring" style={{ '--p': wk.length ? done / wk.length : 0 }}><span>{done}/{wk.length}</span></div>
      </button>
      {bloc && <p className="muted small pad">{bloc.desc}</p>}
      {!goal && (
        <button className="banner mint" onClick={onAddGoal}>
          <Icon name="flag" /><span><b>Tu prépares une course ?</b><br />Ajoute ton objectif et je crée le plan du livre adapté.</span>
        </button>
      )}

      {injury?.active && (
        <button className="banner warn" onClick={onInjury}>
          <Icon name="bandage" /><span><b>Douleur : {injury.zoneLabel} ({injury.pain}/10)</b><br />Tes séances sont adaptées. Mets à jour ta douleur ici.</span>
        </button>
      )}

      {rw && rwCount > 0 && (
        <button className="banner review" onClick={() => onReview(rw)}>
          <Icon name="chart" /><span><b>Ton bilan de la semaine est prêt</b><br />{rw === monday(t) ? 'Comment s’est passée cette semaine ?' : 'Retour sur la semaine dernière'} · séances, volume, conseils.</span>
        </button>
      )}

      <div className="section-title">Aujourd'hui</div>
      {todays.length ? todays.map((s) => <SessionCard key={s.id} s={s} onOpen={onOpen} active={!s.done} />) : <RestCard />}

      {next.length > 0 && <div className="section-title">À venir</div>}
      {next.map((s) => <div key={s.id}><div className="day-label">{parse(s.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' })}</div><SessionCard s={s} onOpen={onOpen} /></div>)}

      <div className="tiles">
        <button className="tile glass" onClick={onInjury}><Icon name="bandage" /><span>J'ai mal</span></button>
        <button className="tile glass" onClick={() => go('nutrition')}><Icon name="food" /><span>Nutrition</span></button>
        <button className="tile glass" onClick={() => go('library')}><Icon name="dumbbell" /><span>Exercices</span></button>
        <button className="tile glass" onClick={() => onReview(rw || addDays(monday(t), -7))}><Icon name="chart" /><span>Bilan</span></button>
      </div>
      {lastWeekDone > 0 && <p className="muted small pad">Semaine dernière : {lastWeekDone} séance{lastWeekDone > 1 ? 's' : ''} faite{lastWeekDone > 1 ? 's' : ''}.</p>}
    </div>
  );
}
