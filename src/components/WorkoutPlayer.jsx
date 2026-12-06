import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './ui.jsx';
import ExerciseAnim from './ExerciseAnim.jsx';
import { buildWorkout, buildWorkoutFor, workoutMinutes } from '../lib/workout.js';
import { keepAwake, say, spokenDur, stop, unlockAudio } from '../lib/voice.js';

// Bips (Web Audio) : petit bip à 3-2-1, bip long à la fin
let ctx = null;
function beep(freq = 880, ms = 120, vol = 0.18) {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = freq;
    g.gain.value = vol;
    o.connect(g); g.connect(ctx.destination);
    o.start();
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + ms / 1000);
    o.stop(ctx.currentTime + ms / 1000 + 0.02);
  } catch { /* pas de son */ }
}
const fmt = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, Math.ceil(s) % 60)).padStart(2, '0')}`;
const KIND = { warm: 'Échauffement', prep: 'Prépare-toi', work: 'Effort', rest: 'Récup', switch: 'Change de côté' };

const KEY = (id) => `lumio-trail-player-${id}`;
function loadSaved(id, n) {
  try {
    const v = JSON.parse(localStorage.getItem(KEY(id)) || 'null');
    if (v && v.i > 0 && v.i < n && Date.now() - v.at < 12 * 3600e3) return v;
  } catch { /* stockage indisponible */ }
  return null;
}

function WorkoutPlayerInner({ s, state, onClose, onFinish, minutes }) {
  const steps = useMemo(() => (minutes ? buildWorkoutFor(s, state, minutes) : buildWorkout(s, state)), [s, state, minutes]);
  const [saved, setSaved] = useState(() => loadSaved(s.id, steps.length));
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(steps[0]?.sec || 0);
  const [up, setUp] = useState(0); // chrono montant pour les séries en répétitions
  const [paused, setPaused] = useState(false);
  const [total, setTotal] = useState(0);
  const [done, setDone] = useState(false);
  const wake = useRef(null);
  const step = steps[i];
  const timed = !!step?.sec;

  // Écran allumé pendant la séance
  useEffect(() => {
    unlockAudio();
    keepAwake(true);
    return () => { keepAwake(false); stop(); };
  }, []);

  // La voix annonce chaque étape (ex. « Montées de genoux, 30 secondes »)
  useEffect(() => {
    if (saved || done || !step) return;
    const nextWork = steps.slice(i + 1).find((x) => x.kind === 'work' || x.kind === 'warm');
    let t = '';
    if (step.kind === 'warm') t = `${step.nom}, ${spokenDur(step.sec)}.`;
    else if (step.kind === 'prep') t = `Prépare-toi : ${step.nom}.`;
    else if (step.kind === 'work') t = `${step.nom}${step.sec ? `, ${spokenDur(step.sec)}` : step.reps ? `, ${step.reps} répétitions` : ''}${step.info?.includes('·') ? `, ${step.info.split('·').pop().trim().toLowerCase()}` : ''}.`;
    else if (step.kind === 'switch') t = 'Change de côté.';
    else if (step.kind === 'rest') t = `Récupération, ${spokenDur(step.sec)}.${nextWork ? ` Ensuite : ${nextWork.nom}.` : ''}`;
    const h = setTimeout(() => say(t), 300);
    return () => clearTimeout(h);
  }, [i, saved, done]);

  // Sauvegarde de l'étape en cours (pour reprendre si on quitte)
  useEffect(() => {
    if (saved) return;
    try {
      if (done) localStorage.removeItem(KEY(s.id));
      else if (i > 0) localStorage.setItem(KEY(s.id), JSON.stringify({ i, total, at: Date.now() }));
    } catch { /* rien */ }
  }, [i, done, saved, total]);

  const go = (n) => {
    if (n >= steps.length) { setDone(true); beep(660, 500); return; }
    const k = Math.max(0, n);
    setI(k);
    setLeft(steps[k].sec || 0);
    setUp(0);
  };

  useEffect(() => {
    if (paused || done || saved) return undefined;
    const t = setInterval(() => {
      setTotal((x) => x + 1);
      if (timed) {
        setLeft((x) => Math.max(0, x - 1));
      } else setUp((x) => x + 1);
    }, 1000);
    return () => clearInterval(t);
  }, [i, paused, done, timed]);

  useEffect(() => {
    if (!timed || paused || done) return;
    if (left > 0 && left <= 3) beep(left === 1 ? 990 : 880);
    if (left === 0) { beep(1320, 350); go(i + 1); }
  }, [left]);

  // Exercice en plusieurs phases (ex. équilibre sur un pied) : la vidéo et la consigne suivent le chrono
  let phase = null;
  if (step.phases && timed) {
    let acc = 0;
    const el = step.sec - left;
    for (let k = 0; k < step.phases.length; k++) {
      const [d, anim, label] = step.phases[k];
      if (el < acc + d || k === step.phases.length - 1) { phase = { k, anim, label, left: acc + d - el, n: step.phases.length }; break; }
      acc += d;
    }
  }
  const prevPhase = useRef(null);
  useEffect(() => {
    if (phase && prevPhase.current !== null && prevPhase.current !== phase.k) beep(660, 160);
    prevPhase.current = phase ? phase.k : null;
  }, [phase?.k, i]);

  const next = steps.slice(i + 1).find((x) => x.kind === 'work' || x.kind === 'warm');
  const progress = (i + (timed && step.sec ? 1 - left / step.sec : 0)) / steps.length;
  const remainingMin = workoutMinutes(steps.slice(i + 1));

  if (saved) {
    const st = steps[saved.i];
    return (
      <div className="player done">
        <div className="pl-end">
          <div className="pl-trophy"><Icon name="play" size={40} /></div>
          <h1>Reprendre la séance ?</h1>
          <p className="muted">Tu t’étais arrêté à l’étape {saved.i + 1}/{steps.length} : <b>{st?.nom}</b>{st?.info ? ` · ${st.info}` : ''}.</p>
          <button className="btn primary big" onClick={() => { setTotal(saved.total || 0); go(saved.i); setSaved(null); }}>Reprendre</button>
          <button className="btn ghost" onClick={() => { try { localStorage.removeItem(KEY(s.id)); } catch { /* rien */ } setSaved(null); }}>Recommencer depuis le début</button>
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
          <p className="muted">{fmt(total)} d’effort · {steps.filter((x) => x.kind === 'work').length} séries</p>
          <button className="btn primary big" onClick={onFinish}>Noter mon ressenti</button>
          <button className="btn ghost" onClick={onClose}>Fermer</button>
        </div>
      </div>
    );
  }

  return (
    <div className={`player k-${step.kind}`}>
      <div className="pl-video"><ExerciseAnim id={phase?.anim || step.anim} /></div>
      <div className="pl-shade" />
      <div className="pl-top">
        <button className="round" onClick={onClose} aria-label="Quitter"><Icon name="close" size={20} /></button>
        <div className="pl-prog"><i style={{ width: `${Math.min(100, progress * 100)}%` }} /></div>
        <button className={`pl-total ${paused ? 'on' : ''}`} onClick={() => setPaused(!paused)} aria-label={paused ? 'Reprendre' : 'Pause'}>
          {paused ? <Icon name="play" size={14} /> : <span className="pl-pause sm"><i /><i /></span>} {fmt(total)}
        </button>
      </div>

      {paused && (
        <div className="pl-paused" onClick={() => setPaused(false)}>
          <b>En pause</b>
          <button className="pl-main" aria-label="Reprendre"><Icon name="play" size={30} /></button>
          <span className="muted small">Touche pour reprendre · ta progression est gardée si tu quittes</span>
        </div>
      )}
      <div className="pl-bottom">
        <span className="pl-kind">{KIND[step.kind]}{step.info ? ` · ${step.info}` : ''}</span>
        <h2>{step.nom}</h2>
        {step.kind === 'work' && (step.reps || step.dist) ? (
          <div className="pl-big">{step.reps ? `${step.reps}` : `${step.dist} m`}<small>{step.reps ? ' répétitions' : ''}</small></div>
        ) : (
          <div className={`pl-big ${timed && left <= 3 ? 'hot' : ''}`}>{timed ? fmt(left) : fmt(up)}</div>
        )}
        {step.kind === 'work' && !timed && <p className="pl-sub">À ton rythme · {fmt(up)}</p>}
        {phase ? (
          <div className="pl-phase">
            <div className="pl-dots">{step.phases.map((p, k) => <i key={k} className={k < phase.k ? 'done' : k === phase.k ? 'on' : ''} />)}</div>
            <b>{phase.label}</b>
            <span className="muted small">encore {Math.ceil(phase.left)} s{phase.k < phase.n - 1 ? ` · puis : ${step.phases[phase.k + 1][2].toLowerCase()}` : ''}</span>
          </div>
        ) : step.cue && step.kind !== 'rest' && <p className="pl-cue">{step.cue}</p>}
        {step.kind === 'rest' && next && <p className="pl-cue">Ensuite : <b>{next.nom}</b>{next.info ? ` · ${next.info}` : ''}</p>}

        <div className="pl-ctrl">
          <button className="round" onClick={() => go(i - 1)} aria-label="Précédent" disabled={i === 0}><Icon name="back" size={22} /></button>
          {timed ? (
            <button className="pl-main" onClick={() => setPaused(!paused)} aria-label={paused ? 'Reprendre' : 'Pause'}>
              {paused ? <Icon name="play" size={30} /> : <span className="pl-pause"><i /><i /></span>}
            </button>
          ) : (
            <button className="pl-main ok" onClick={() => { beep(1320, 200); setPaused(false); go(i + 1); }}>
              <Icon name="check" size={28} /><small>Série faite</small>
            </button>
          )}
          <button className="round" onClick={() => go(i + 1)} aria-label="Suivant"><Icon name="next" size={22} /></button>
        </div>
        {step.kind === 'rest' && <button className="link small pl-skip" onClick={() => setLeft((x) => x + 15)}>+15 s de récup</button>}
        <p className="pl-left muted small">Étape {i + 1}/{steps.length} · encore ~{remainingMin} min</p>
      </div>
    </div>
  );
}

// Rendu au niveau de la page (sinon le lecteur reste coincé dans la fiche de la séance)
export default function WorkoutPlayer(props) {
  return createPortal(<WorkoutPlayerInner {...props} />, document.body);
}
