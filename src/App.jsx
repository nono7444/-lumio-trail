import { useEffect, useMemo, useRef, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import Login from './components/Login.jsx';
import Onboarding from './components/Onboarding.jsx';
import Home from './components/Home.jsx';
import Planning from './components/Planning.jsx';
import Profile from './components/Profile.jsx';
import Library, { ExerciseDetail } from './components/Library.jsx';
import Nutrition from './components/Nutrition.jsx';
import Feed from './components/Feed.jsx';
import Analytics from './components/Analytics.jsx';
import Program from './components/Program.jsx';
import Avatar from './components/Avatar.jsx';
import { strengthOf, updateStrength } from './lib/strength.js';
import SessionSheet from './components/SessionSheet.jsx';
import RacePredictor from './components/RacePredictor.jsx';
import WeekReview from './components/WeekReview.jsx';
import Snow, { Garland } from './components/Snow.jsx';
import InjurySheet from './components/InjurySheet.jsx';
import { Icon, Toast } from './components/ui.jsx';
import { loadState, saveState } from './lib/storage.js';
import { api } from './lib/server.js';
import { toEvents } from './lib/intervals.js';
import { setPaceVma } from './lib/paceContext.js';
import { fcMaxOf } from './lib/explain.js';
import { applyOtherSports } from './lib/otherSports.js';
import { vmaOf } from './lib/explain.js';
import { applyInjury, buildFree, buildPlan, clearInjury, extendFree, mergeHistory, migrateFree, returnToRun, today } from './lib/plan.js';

const TABS = [
  { id: 'home', icon: 'home', label: 'Accueil' },
  { id: 'planning', icon: 'cal', label: 'Planning' },
  { id: 'feed', icon: 'team', label: 'Communauté' },
  { id: 'race', icon: 'flag', label: 'Course' },
  { id: 'nutrition', icon: 'food', label: 'Nutrition' },
  { id: 'analytics', icon: 'chart', label: 'Analyse' },
  { id: 'profile', icon: 'user', label: 'Profil' },
];

// Ce qui part sur le serveur : tout sauf les réglages de connexion
const shareable = (s) => { const { settings, ...rest } = s; return rest; };

export default function App() {
  const [state, setState] = useState(undefined);
  const [tab, setTab] = useState('home');
  const [review, setReview] = useState(null);
  const [open, setOpen] = useState(null);
  const [exercise, setExercise] = useState(null);
  const [injuryOpen, setInjuryOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [pending, setPending] = useState(null);
  const [syncInfo, setSyncInfo] = useState('');
  const [links, setLinks] = useState({});
  const [newGoal, setNewGoal] = useState(false);
  const [program, setProgram] = useState(false);
  const timer = useRef(null);
  const skipPush = useRef(false);

  const settings = state?.settings || {};
  const client = useMemo(() => (settings.token ? api(settings) : null), [settings.token, settings.serverUrl]);

  const say = (t) => { setToast(t); setTimeout(() => setToast(''), 2800); };

  // Récupère le plan sur le serveur (s'il est plus récent) et l'état des connexions
  const pull = async (st) => {
    if (!st?.settings?.token) return;
    try {
      const r = await api(st.settings).getState();
      setLinks(r.links || {});
      if (r?.state?.profile && (!st.updatedAt || r.updatedAt > st.updatedAt)) {
        skipPush.current = true;
        setState({ ...r.state, settings: st.settings, updatedAt: r.updatedAt });
        setSyncInfo('Plan rechargé depuis le serveur Lumio.');
      }
    } catch (e) {
      if (e.expired) setState((s) => ({ ...s, settings: { ...s.settings, token: null } }));
      setSyncInfo(`Serveur : ${e.message}`);
    }
  };

  useEffect(() => {
    loadState().then((local) => { setState(local || {}); pull(local); });
    // Retour dans l'appli (après Strava par ex.) : on rafraîchit
    const sub = CapApp.addListener?.('appStateChange', ({ isActive }) => { if (isActive) loadState().then(pull); });
    return () => { sub?.then?.((h) => h.remove()); };
  }, []);

  // Entraînement libre : on prolonge automatiquement les semaines
  useEffect(() => {
    if (state?.profile && !state.goal && Array.isArray(state.sessions)) {
      const base = migrateFree(state.sessions, state.profile) || state.sessions;
      const more = extendFree(base, state.profile) || (base !== state.sessions ? base : null);
      if (more) setState((s) => ({ ...s, sessions: applyOtherSports(more, s.profile), updatedAt: new Date().toISOString() }));
    }
  }, [state?.sessions?.length, state?.goal]);

  // Sauvegarde locale + envoi au serveur (après 1,5 s sans changement)
  useEffect(() => {
    if (!state) return;
    saveState(state);
    if (!client || !state.profile || skipPush.current) { skipPush.current = false; return; }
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

  // 1. Connexion obligatoire au lancement
  if (!settings.token) {
    return (
      <Login
        onLogged={async (conn) => {
          const remote = await api(conn).getState().catch(() => null);
          setLinks(remote?.links || {});
          if (remote?.state?.profile) {
            skipPush.current = true;
            setState({ ...remote.state, settings: conn, updatedAt: remote.updatedAt });
            say(`Bon retour ${conn.userName} ! Plan récupéré.`);
          } else {
            setState({ ...(state.profile && state.userId === conn.userId ? state : {}), settings: conn, userId: conn.userId });
          }
        }}
      />
    );
  }

  const makePlan = (profile, goal, old = []) => {
    if (!goal) {
      const done = old.filter((s) => s.done || s.manual);
      return { goal: null, sessions: applyOtherSports([...done, ...buildFree(profile)].sort((a, b) => a.date.localeCompare(b.date)), profile), plan: { format: 'libre' } };
    }
    const plan = buildPlan(profile, goal);
    return { goal, sessions: applyOtherSports(mergeHistory(old, plan), profile), plan: { format: plan.format, weeks: plan.weeks, base: plan.base, skipped: plan.skipped }, skipped: plan.skipped };
  };

  // 2. Profil et objectif (ou entraînement libre)
  if (!state.profile || newGoal) {
    return (
      <Onboarding
        initial={state}
        onCancel={newGoal ? () => setNewGoal(false) : null}
        onDone={(profile, goal) => {
          const r = makePlan(profile, goal, state.sessions || []);
          update({ v: 2, profile, goal: r.goal, sessions: r.sessions, plan: r.plan, injury: state.injury || null, tests: state.tests || [] });
          setNewGoal(false);
          setTab('home');
          if (r.skipped) say(`Course proche : on démarre à la semaine ${r.skipped + 1} du plan du livre.`);
        }}
      />
    );
  }

  const saveSession = (s, msg) => {
    const prev = state.sessions.find((x) => x.id === s.id);
    let extra = {};
    let note = null;
    // Renfo validé : le niveau de muscu évolue selon le ressenti
    if (s.code === 'M' && s.done && s.feedback?.re && !prev?.feedback) {
      const r = updateStrength(strengthOf(state), s.feedback.re, s.date);
      extra = { strength: r.strength };
      note = r.msg;
    }
    update((st) => ({ ...extra, sessions: st.sessions.map((x) => (x.id === s.id ? s : x)) }));
    setOpen(s);
    say(note || msg || (s.done ? 'Séance enregistrée 💪' : 'Séance mise à jour'));
  };
  const addSession = (sess) => { update((st) => ({ sessions: [...st.sessions, sess].sort((a, b) => a.date.localeCompare(b.date)) })); say(sess.done ? 'Activité ajoutée ✅' : 'Activité ajoutée au planning'); };
  const moveSession = (id, date) => { update((st) => ({ sessions: st.sessions.map((x) => (x.id === id ? { ...x, date, moved: true } : x)).sort((a, b) => a.date.localeCompare(b.date)) })); setOpen(null); say('Séance déplacée'); };

  const replan = (profile, goal) => {
    const r = makePlan(profile, goal, state.sessions);
    let sessions = r.sessions;
    if (state.injury?.active) sessions = applyInjury(sessions, state.injury);
    update({ profile, goal: r.goal, sessions, plan: r.plan });
    say('Plan recalculé');
  };

  const exportSessions = async (list) => {
    try {
      const r = await client.pushEvents(toEvents(list.filter((s) => !s.done && s.date >= today())));
      say(r.count ? `${r.count} séance${r.count > 1 ? 's' : ''} envoyée${r.count > 1 ? 's' : ''} vers COROS` : 'Rien à envoyer');
    } catch (e) { say(e.message); }
  };

  setPaceVma(vmaOf(state), fcMaxOf(state?.profile));
  const go = (t) => (t === 'program' ? setProgram(true) : setTab(t));
  const level = strengthOf(state).level;
  const corosOn = Boolean(links.intervals);
  const page = {
    home: <Home state={state} onOpen={setOpen} go={go} onInjury={() => setInjuryOpen(true)} onAddGoal={() => setNewGoal(true)} onReview={setReview} />,
    race: <RacePredictor state={state} update={update} />,
    planning: <Planning state={state} onOpen={setOpen} onMove={moveSession} onAdd={addSession} onExportWeek={exportSessions} onProgram={() => setProgram(true)} corosOn={corosOn} />,
    library: <Library onExercise={setExercise} level={level} />,
    nutrition: <Nutrition state={state} update={update} />,
    feed: <Feed client={client} go={go} pending={pending} clearPending={() => setPending(null)} />,
    analytics: <Analytics client={client} state={state} go={go} />,
    profile: (
      <Profile
        state={state}
        update={update}
        onReplan={replan}
        links={links}
        syncInfo={syncInfo}
        onSetGoal={() => setNewGoal(true)}
        onLogout={() => { setState({ settings: { serverUrl: settings.serverUrl } }); setTab('home'); }}
        onDeletePlan={async () => {
          await client.deleteState().catch(() => {});
          update({ goal: null, sessions: [], plan: null, injury: null });
          setNewGoal(true);
          say('Plan supprimé');
        }}
        onIntervals={async (key, athlete) => {
          await client.setIntervals(key, athlete);
          setLinks((l) => ({ ...l, intervals: Boolean(key) }));
          say(key ? 'COROS connecté via intervals.icu' : 'Clé retirée');
        }}
        onStrava={() => Browser.open({ url: client.stravaUrl() }).catch(() => window.open(client.stravaUrl(), '_blank'))}
        onStravaOff={async () => { await client.stravaDisconnect(); setLinks((l) => ({ ...l, strava: false })); say('Strava déconnecté'); }}
      />
    ),
  }[tab];

  return (
    <div className={`app ${state.theme === 'noel' ? 'noel' : ''}`}>
      <div className="bg" />
      {state.theme === 'noel' && <><Snow /><Garland /></>}
      <div className="topfade" />
      {tab === 'library' && <button className="round glass-btn back-btn" onClick={() => setTab('home')}><Icon name="back" /></button>}
      {page}
      <nav className="tabbar">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)} aria-label={t.label}>
            {t.id === 'profile' && state.profile.avatar ? <Avatar src={state.profile.avatar} name={state.profile.name} size={34} /> : <Icon name={t.icon} size={24} />}
          </button>
        ))}
      </nav>

      {review && <WeekReview state={state} mon={review} client={links.intervals || links.strava ? client : null} onClose={() => setReview(null)} />}
      {open && (
        <SessionSheet
          s={state.sessions.find((x) => x.id === open.id) || open}
          state={state}
          client={links.intervals || links.strava ? client : null}
          corosOn={corosOn}
          onClose={() => setOpen(null)}
          onSave={saveSession}
          onExport={(s) => exportSessions([s])}
          onExercise={setExercise}
        />
      )}
      {injuryOpen && (
        <InjurySheet
          injury={state.injury}
          onClose={() => setInjuryOpen(false)}
          onExercise={setExercise}
          onApply={(inj) => { update((st) => ({ injury: inj, sessions: applyInjury(clearInjury(st.sessions), inj) })); setInjuryOpen(false); say('Séances adaptées pour 2 semaines'); }}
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
      {program && <Program state={state} onClose={() => setProgram(false)} onOpen={(s) => { setProgram(false); setOpen(s); }} />}
      {exercise && <ExerciseDetail id={exercise} level={level} onClose={() => setExercise(null)} />}
      <Toast text={toast} />
    </div>
  );
}
