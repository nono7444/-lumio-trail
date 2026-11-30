import { useEffect, useMemo, useRef, useState } from 'react';
import Onboarding from './components/Onboarding.jsx';
import Home from './components/Home.jsx';
import Planning from './components/Planning.jsx';
import Team from './components/Team.jsx';
import Profile from './components/Profile.jsx';
import Library, { ExerciseDetail } from './components/Library.jsx';
import Nutrition from './components/Nutrition.jsx';
import SessionSheet from './components/SessionSheet.jsx';
import InjurySheet from './components/InjurySheet.jsx';
import { Icon, Toast } from './components/ui.jsx';
import { loadState, saveState } from './lib/storage.js';
import { api, jellyfinLogin } from './lib/server.js';
import { exportToIntervals } from './lib/intervals.js';
import { applyInjury, buildPlan, clearInjury, mergeHistory, returnToRun, today } from './lib/plan.js';

const TABS = [
  { id: 'home', icon: 'home', label: 'Accueil' },
  { id: 'planning', icon: 'cal', label: 'Planning' },
  { id: 'library', icon: 'dumbbell', label: 'Exercices' },
  { id: 'team', icon: 'team', label: 'Équipe' },
  { id: 'profile', icon: 'user', label: 'Profil' },
];

// Ce qui part sur le serveur : tout sauf les réglages de connexion
const shareable = (s) => { const { settings, ...rest } = s; return rest; };

export default function App() {
  const [state, setState] = useState(undefined);
  const [tab, setTab] = useState('home');
  const [open, setOpen] = useState(null);
  const [exercise, setExercise] = useState(null);
  const [injuryOpen, setInjuryOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [pending, setPending] = useState(null);
  const [syncInfo, setSyncInfo] = useState('');
  const timer = useRef(null);
  const skipPush = useRef(false);

  const settings = state?.settings || {};
  const client = useMemo(() => (settings.token ? api(settings) : null), [settings.token, settings.serverUrl]);

  const say = (t) => { setToast(t); setTimeout(() => setToast(''), 2600); };

  // Chargement : local, puis serveur s'il est plus récent
  useEffect(() => {
    loadState().then(async (local) => {
      setState(local || null);
      if (local?.settings?.token) {
        try {
          const r = await api(local.settings).getState();
          if (r?.state && (!local.updatedAt || r.updatedAt > local.updatedAt)) {
            skipPush.current = true;
            setState({ ...r.state, settings: local.settings, updatedAt: r.updatedAt });
            setSyncInfo('Plan rechargé depuis le serveur Lumio.');
          }
        } catch (e) { setSyncInfo(`Serveur injoignable : ${e.message}`); }
      }
    });
  }, []);

  // Sauvegarde locale + envoi au serveur (après 1,5 s sans changement)
  useEffect(() => {
    if (!state) return;
    saveState(state);
    if (!client || skipPush.current) { skipPush.current = false; return; }
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        const r = await client.putState(shareable(state));
        setSyncInfo(`Sauvegardé sur le serveur Lumio à ${new Date(r.updatedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}.`);
      } catch (e) { setSyncInfo(`Pas de sauvegarde serveur : ${e.message}`); }
    }, 1500);
  }, [state, client]);

  const update = (patch) => setState((s) => ({ ...s, ...(typeof patch === 'function' ? patch(s) : patch), updatedAt: new Date().toISOString() }));

  if (state === undefined) return <div className="splash">LUMIO <span>TRAIL</span></div>;

  if (!state || !state.goal) {
    return (
      <Onboarding
        initial={state}
        onDone={(profile, goal) => {
          const plan = buildPlan(profile, goal);
          setState({ ...(state || {}), v: 1, profile, goal, sessions: plan.sessions, plan: { format: plan.format, weeks: plan.weeks, base: plan.base, skipped: plan.skipped }, injury: null, tests: state?.tests || [], updatedAt: new Date().toISOString() });
          if (plan.skipped) say(`Course proche : on démarre à la semaine ${plan.skipped + 1} du plan du livre.`);
        }}
      />
    );
  }

  const saveSession = (s) => { update((st) => ({ sessions: st.sessions.map((x) => (x.id === s.id ? s : x)) })); setOpen(s); say(s.done ? 'Séance enregistrée 💪' : 'Séance mise à jour'); };
  const moveSession = (id, date) => { update((st) => ({ sessions: st.sessions.map((x) => (x.id === id ? { ...x, date, moved: true } : x)).sort((a, b) => a.date.localeCompare(b.date)) })); setOpen(null); say('Séance déplacée'); };

  const replan = (profile, goal) => {
    const plan = buildPlan(profile, goal);
    let sessions = mergeHistory(state.sessions, plan);
    if (state.injury?.active) sessions = applyInjury(sessions, state.injury);
    update({ profile, goal, sessions, plan: { format: plan.format, weeks: plan.weeks, base: plan.base, skipped: plan.skipped } });
    say('Plan recalculé');
  };

  const exportSessions = async (list) => {
    try {
      const n = await exportToIntervals(settings, list.filter((s) => !s.done && s.date >= today()));
      say(n ? `${n} séance${n > 1 ? 's' : ''} envoyée${n > 1 ? 's' : ''} vers COROS` : 'Rien à envoyer');
    } catch (e) { say(e.message); }
  };

  const login = async (c) => {
    const r = await jellyfinLogin(c.jfUrl, c.user, c.pass);
    const next = { ...settings, serverUrl: c.serverUrl, jfUrl: c.jfUrl, token: r.token, userName: r.name };
    const remote = await api(next).getState().catch(() => null);
    if (remote?.state?.goal && remote.updatedAt > (state.updatedAt || '')) {
      skipPush.current = true;
      setState({ ...remote.state, settings: next, updatedAt: remote.updatedAt });
      say('Plan récupéré depuis le serveur Lumio');
    } else {
      update({ settings: next });
      say('Connecté, plan sauvegardé sur le serveur');
    }
  };

  const go = (t) => setTab(t);
  const page = {
    home: <Home state={state} onOpen={setOpen} go={go} onInjury={() => setInjuryOpen(true)} />,
    planning: <Planning state={state} onOpen={setOpen} onMove={moveSession} onExportWeek={exportSessions} />,
    library: <Library onExercise={setExercise} />,
    nutrition: <Nutrition state={state} />,
    team: <Team client={client} connected={!!client} go={go} pending={pending} clearPending={() => setPending(null)} />,
    profile: <Profile state={state} update={update} onReplan={replan} onLogin={login} onLogout={() => update({ settings: { ...settings, token: null, userName: null } })} syncInfo={syncInfo} />,
  }[tab];

  return (
    <div className="app">
      {tab === 'nutrition' && <button className="round back-btn" onClick={() => setTab('home')}><Icon name="back" /></button>}
      {page}
      <nav className="tabbar">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)} aria-label={t.label}>
            <Icon name={t.icon} size={24} />
          </button>
        ))}
      </nav>

      {open && (
        <SessionSheet
          s={state.sessions.find((x) => x.id === open.id) || open}
          state={state}
          onClose={() => setOpen(null)}
          onSave={saveSession}
          onMove={moveSession}
          onExport={(s) => exportSessions([s])}
          onShare={(s) => { setPending({ text: s.done ? `J'ai fait « ${s.title} »${s.feedback ? ` (RE ${s.feedback.re})` : ''} 💪` : `Prochaine séance : « ${s.title} »`, ref: { type: 'session', id: s.id, label: s.title } }); setOpen(null); setTab('team'); }}
          onExercise={setExercise}
        />
      )}
      {injuryOpen && (
        <InjurySheet
          injury={state.injury}
          onClose={() => setInjuryOpen(false)}
          onExercise={setExercise}
          onApply={(inj) => { update((st) => ({ injury: inj, sessions: applyInjury(st.sessions, inj) })); setInjuryOpen(false); say('Séances adaptées pour 2 semaines'); }}
          onHeal={(stopped) => {
            update((st) => {
              let sessions = clearInjury(st.sessions);
              if (stopped) sessions = returnToRun(sessions);
              return { injury: null, sessions };
            });
            setInjuryOpen(false);
            say(stopped ? 'Reprise marche-course sur les prochains jours' : 'Retour au plan normal');
          }}
        />
      )}
      {exercise && <ExerciseDetail id={exercise} onClose={() => setExercise(null)} />}
      <Toast text={toast} />
    </div>
  );
}
