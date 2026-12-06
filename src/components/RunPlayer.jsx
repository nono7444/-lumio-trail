// Lecteur de séance de course : chrono, allure cible, gammes et fractionné annoncés à la voix.
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './ui.jsx';
import ExerciseAnim from './ExerciseAnim.jsx';
import { buildRun, preview, runMinutes, summary } from '../lib/run.js';
import { beep, keepAwake, say, setMuted, stop, unlockAudio } from '../lib/voice.js';

const fmt = (s) => {
  const t = Math.max(0, Math.ceil(s));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(t % 60).padStart(2, '0')}`;
};
const KIND = { run: 'Footing', drill: 'Gammes', work: 'Effort', rest: 'Récup' };

function RunPlayerInner({ s, state, onClose, onFinish }) {
  const [gammes, setGammes] = useState(true);
  const steps = useMemo(() => buildRun(s, state, { gammes }), [s, state, gammes]);
  const [started, setStarted] = useState(false);
  const [i, setI] = useState(0);
  const [endsAt, setEndsAt] = useState(0);
  const [pausedLeft, setPausedLeft] = useState(null);
  const [now, setNow] = useState(Date.now());
  const [done, setDone] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const fired = useRef(new Set());
  const step = steps[i];
  const paused = pausedLeft !== null;
  const left = paused ? pausedLeft / 1000 : Math.max(0, (endsAt - now) / 1000);

  useEffect(() => { setMuted(!voiceOn); }, [voiceOn]);
  useEffect(() => () => { keepAwake(false); stop(); setMuted(false); }, []);

  // Horloge basée sur l'heure réelle : si l'écran se verrouille, on rattrape au retour
  useEffect(() => {
    if (!started || paused || done) return undefined;
    const t = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(t);
  }, [started, paused, done]);

  // Annonce de début d'étape
  useEffect(() => {
    if (!started || done) return;
    const st = steps[i];
    beep(1320, 320);
    if (st.say) setTimeout(() => say(st.say), 350);
  }, [i, started]);

  // Bips, pré-annonce 30 s avant, passage à l'étape suivante
  useEffect(() => {
    if (!started || paused || done) return;
    const sec = Math.ceil(left);
    const key = (k) => `${i}-${k}`;
    if (step.sec >= 40 && sec === 30 && !fired.current.has(key('pre'))) {
      fired.current.add(key('pre'));
      const msg = preview(steps[i + 1], steps[i + 2]);
      if (msg) say(msg);
    }
    if (step.kind === 'run' && step.sec >= 600 && sec > 60 && sec % 600 === 0 && sec !== step.sec && !fired.current.has(key(sec))) {
      fired.current.add(key(sec));
      say(`Encore ${Math.round(sec / 60)} minutes de ${step.nom.toLowerCase()}.`);
    }
    if (sec <= 3 && sec >= 1 && !fired.current.has(key(sec))) {
      fired.current.add(key(sec));
      beep(sec === 1 ? 990 : 880);
    }
    if (left <= 0) {
      // On rattrape les étapes déjà écoulées (écran verrouillé, appli en arrière-plan)
      let j = i;
      let over = now - endsAt;
      while (j < steps.length - 1 && over >= 0) {
        j += 1;
        over -= steps[j].sec * 1000;
      }
      if (j >= steps.length - 1 && over >= 0) {
        setDone(true);
        beep(660, 600);
        say('Séance terminée. Bravo !');
        keepAwake(false);
        return;
      }
      setI(j);
      setEndsAt(Date.now() - over);
    }
  }, [now]);

  const goTo = (k) => {
    if (k >= steps.length) { setDone(true); say('Séance terminée. Bravo !'); return; }
    const j = Math.max(0, k);
    fired.current = new Set([...fired.current].filter((x) => !x.startsWith(`${j}-`)));
    setI(j);
    if (paused) setPausedLeft(steps[j].sec * 1000);
    else setEndsAt(Date.now() + steps[j].sec * 1000);
  };

  const start = () => {
    unlockAudio();
    keepAwake(true);
    setStarted(true);
    setEndsAt(Date.now() + steps[0].sec * 1000);
    setNow(Date.now());
  };

  const togglePause = () => {
    if (paused) {
      setEndsAt(Date.now() + pausedLeft);
      setPausedLeft(null);
      setNow(Date.now());
      say('On reprend.');
    } else {
      setPausedLeft(Math.max(0, endsAt - Date.now()));
      stop();
    }
  };

  if (!started) {
    const g = steps.filter((x) => x.kind === 'drill').length;
    return (
      <div className="player done">
        <div className="pl-end run-intro">
          <div className="pl-trophy"><Icon name="run" size={40} /></div>
          <h1>{s.title}</h1>
          <p className="muted">~{runMinutes(steps)} min · {steps.filter((x) => x.kind === 'work').length ? `${steps.filter((x) => x.kind === 'work').length} répétitions` : 'footing continu'}{g ? ' · gammes incluses' : ''}</p>
          <ul className="run-plan">
            {summary(steps).map((x, k) => <li key={k}><b>{x.label}</b> · {x.text}</li>)}
          </ul>
          {!s.adapted && (
            <label className="run-opt"><input type="checkbox" checked={gammes} onChange={(e) => setGammes(e.target.checked)} /> Gammes en début de séance (≈ 5 min)</label>
          )}
          <p className="muted small">La voix annonce chaque changement 30 s avant. Garde l'appli ouverte : l'écran reste allumé pendant la séance.</p>
          <button className="btn primary big" onClick={start}>Démarrer</button>
          <button className="link" onClick={onClose}>Fermer</button>
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div className="player done">
        <div className="pl-end">
          <div className="pl-trophy"><Icon name="check" size={46} /></div>
          <h1>Séance terminée !</h1>
          <p className="muted">{runMinutes(steps)} min</p>
          <button className="btn primary big" onClick={onFinish}>Noter mon ressenti</button>
          <button className="btn ghost" onClick={onClose}>Fermer</button>
        </div>
      </div>
    );
  }

  const elapsed = steps.slice(0, i).reduce((n, x) => n + x.sec, 0) + (step.sec - left);
  const total = steps.reduce((n, x) => n + x.sec, 0);
  const next = steps[i + 1];

  return (
    <div className={`player k-${step.kind === 'work' ? 'work' : step.kind === 'drill' ? 'warm' : 'rest'}`}>
      <div className="pl-video"><ExerciseAnim id={step.anim} /></div>
      <div className="pl-shade" />
      <div className="pl-top">
        <button className="round" onClick={() => { stop(); onClose(); }} aria-label="Quitter"><Icon name="close" size={20} /></button>
        <div className="pl-prog"><i style={{ width: `${Math.min(100, (elapsed / total) * 100)}%` }} /></div>
        <button className={`pl-total ${voiceOn ? '' : 'on'}`} onClick={() => setVoiceOn(!voiceOn)} aria-label={voiceOn ? 'Couper la voix' : 'Activer la voix'}>
          {voiceOn ? '🔊' : '🔇'} {fmt(elapsed)}
        </button>
      </div>

      {paused && (
        <div className="pl-paused" onClick={togglePause}>
          <b>En pause</b>
          <button className="pl-main" aria-label="Reprendre"><Icon name="play" size={30} /></button>
        </div>
      )}
      <div className="pl-bottom">
        <span className="pl-kind">{KIND[step.kind]}{step.info ? ` · ${step.info}` : ''}</span>
        <h2>{step.nom}</h2>
        <div className={`pl-big ${left <= 3 ? 'hot' : ''}`}>{fmt(left)}</div>
        {step.pace && <div className="run-pace"><b>{step.pace}</b><small> /km</small></div>}
        {step.cue && <p className="pl-cue">{step.cue}</p>}
        {next && <p className="pl-cue muted">Ensuite : <b>{next.nom}</b> · {fmt(next.sec)}{next.pace ? ` à ${next.pace.split(' à ')[0]} /km` : ''}</p>}
        <div className="pl-ctrl">
          <button className="round" onClick={() => goTo(i - 1)} aria-label="Précédent" disabled={i === 0}><Icon name="back" size={22} /></button>
          <button className="pl-main" onClick={togglePause} aria-label={paused ? 'Reprendre' : 'Pause'}>
            {paused ? <Icon name="play" size={30} /> : <span className="pl-pause"><i /><i /></span>}
          </button>
          <button className="round" onClick={() => goTo(i + 1)} aria-label="Suivant"><Icon name="next" size={22} /></button>
        </div>
        <p className="pl-left muted small">Étape {i + 1}/{steps.length} · encore ~{Math.max(0, Math.round((total - elapsed) / 60))} min</p>
      </div>
    </div>
  );
}

export default function RunPlayer(props) {
  return createPortal(<RunPlayerInner {...props} />, document.body);
}
