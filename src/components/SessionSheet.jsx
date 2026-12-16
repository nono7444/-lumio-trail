import { useEffect, useRef, useState } from 'react';
import ExerciseAnim from './ExerciseAnim.jsx';
import Analysis, { AnalysisCard } from './Analysis.jsx';
import WorkoutChart from './WorkoutChart.jsx';
import { Field, Icon, Scale, Sheet } from './ui.jsx';
import { fmtMin } from './SessionCard.jsx';
import { BLOCS, CODES } from '../data/knowledge.js';
import { EXERCISES, MOBILITE_SESSION, STRENGTH_LEVELS } from '../data/exercises.js';
import { analysisTargets, explain } from '../lib/explain.js';
import { mixedCircuit, strengthOf } from '../lib/strength.js';
import CorosLogo from './CorosLogo.jsx';
import WorkoutPlayer from './WorkoutPlayer.jsx';
import RunPlayer from './RunPlayer.jsx';
import { buildRun, runMinutes } from '../lib/run.js';
import { hillyTarget, isHilly, paceLabel } from '../lib/paceContext.js';
import { buildWorkout, buildWorkoutFor, warmupFor, warmupMinutes, workoutMinutes } from '../lib/workout.js';
import { parse, today } from '../lib/plan.js';

export function ExerciseRow({ id, onOpen, level, tag, n }) {
  const ex = EXERCISES[id];
  if (!ex) return null;
  const dose = level !== undefined && ex.levels ? ex.levels[level] : ex.dose;
  return (
    <button className="ex-row" onClick={() => onOpen(id)}>
      {n ? <span className="ex-n">{n}</span> : null}
      <ExerciseAnim id={ex.anim} still className="ex-thumb" />
      <span className="ex-txt"><b>{ex.nom}{tag ? <span className={`ex-tag ${tag}`}>{tag === 'livre' ? 'Livre' : tag === 'kb' ? 'KB' : 'Force'}</span> : null}</b><span className="muted small">{dose}</span></span>
      <Icon name="next" size={18} />
    </button>
  );
}

function Target({ label, t }) {
  if (!t) return null;
  return (
    <div className="target">
      <span className="t-label">{label}</span>
      <span className="t-main">RE {t.re} · {t.vma}</span>
      <span className="muted small">{[t.pace, t.hr].filter(Boolean).join(' · ')}</span>
      <span className="muted small">{t.feel}</span>
    </div>
  );
}

function splitContenu(contenu) {
  const parts = contenu.split('+').map((x) => x.trim());
  if (parts.length < 2) return null;
  return { warm: parts[0], main: parts.slice(1, -1).join(' + ') || parts[1], cool: parts.length > 2 ? parts[parts.length - 1] : null };
}

export default function SessionSheet({ s, state, client, corosOn, onClose, onSave, onExport, onExercise }) {
  const [mode, setMode] = useState(null);
  const [fb, setFb] = useState(s.feedback || { re: 6, sensations: 7, lever: 7, pain: 0, note: '' });
  const c = CODES[s.code] || CODES.E;
  const parts = s.code === 'I' || s.code === 'S' ? splitContenu(s.contenu) : null;
  const ex = explain(s, state);
  const st = strengthOf(state);
  const isRenfo = s.code === 'M' || s.code === 'R';
  const circuit = mixedCircuit(s, state.profile, st.level);
  const [play, setPlay] = useState(false);
  const [run, setRun] = useState(false);
  const isRun = ['E', 'I', 'S'].includes(s.code) || (s.code === 'X' && !/vélo|natation|bike/i.test(`${s.title} ${s.contenu}`) && s.adapted !== 'stop');
  const runSteps = isRun ? buildRun(s, state) : null;
  const [warmOpen, setWarmOpen] = useState(null);
  const formRef = useRef(null);
  useEffect(() => { if (mode === 'done') setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60); }, [mode]);
  const warm = isRenfo && circuit.length ? warmupFor(s, state.profile) : [];
  const wk = warm.length ? buildWorkout(s, state) : null;
  const totalMin = wk ? workoutMinutes(wk) : 0;

  return (
    <Sheet open onClose={onClose} title={parse(s.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} full>
      <div className="s-head" style={{ '--c': c.color }}>
        <div className="row-between">
          <span className="eyebrow">{c.label}{BLOCS[s.bloc] ? ` · ${BLOCS[s.bloc].label}` : ''}{s.planWeek ? ` · sem. ${s.planWeek} du livre` : ''}</span>
          {corosOn && !s.done && !isRenfo && s.code !== 'C' && <button className="pill-btn coros" onClick={() => onExport(s)} aria-label="Envoyer à COROS"><CorosLogo size={18} /> Envoyer</button>}
        </div>
        <h2>{s.title}</h2>
        <div className="pills">
          {s.minutes ? <span className="pill">{fmtMin(s.minutes)}</span> : null}
          {s.re && <span className="pill">RE {s.re}{paceLabel(s) ? ` · ${paceLabel(s)}` : ''}</span>}
          {s.recup && <span className="pill">Récup : {s.recup}</span>}
          {isRenfo && <span className="pill">Niveau {STRENGTH_LEVELS[st.level]}</span>}
        </div>
        {(s.code === 'I' || s.code === 'S') && <WorkoutChart s={s} color={c.color} height={54} className="big" />}
      </div>

      {isHilly(s) && !['M', 'R', 'C'].includes(s.code) && (() => {
        const h = hillyTarget(s);
        return (
          <div className="card glass hilly">
            <b>⛰️ Avec du dénivelé, oublie l’allure au km</b>
            <ul>
              <li>Suis {h.hr ? <>ta <b>FC : {h.hr}</b> et </> : ''}le ressenti : tu dois pouvoir parler.</li>
              <li>Montées : raccourcis la foulée, et <b>marche</b> dès que la pente devient raide (≈ 15 %) ou que tu passes au-dessus de la FC visée.</li>
              <li>Descentes : relâché, petits pas rapides, sans freiner fort.</li>
              {h.flat && <li className="muted">Sur les portions plates seulement, ça correspond à {h.flat} /km.</li>}
            </ul>
            <p className="muted small">Regarde plutôt la durée et le D+ que la distance : 1h20 en nature avec 300 m D+ peut faire 2 à 3 km de moins que sur route.</p>
          </div>
        );
      })()}
      {s.adapted && <div className="warn">{s.adapted === 'stop' ? 'Séance remplacée à cause de ta douleur.' : s.adapted === 'reprise' ? 'Étape de reprise après douleur.' : 'Séance allégée à cause de ta douleur.'}</div>}

      {parts ? (
        <div className="steps">
          <div className="step"><span className="step-n">1</span><div><b>Échauffement</b><p>{parts.warm}</p></div></div>
          <div className="step main"><span className="step-n">2</span><div><b>Corps de séance</b><p>{parts.main}</p>{s.detail && <p className="detail">{s.detail}</p>}{s.recupSerie && <p className="muted small">Récup : {s.recupSerie}</p>}{!s.recupSerie && ex?.main?.sets > 1 && !/entre (les )?séries/.test(s.detail || '') && <p className="muted small">{Math.round((ex.main.setRest || 180) / 60)}' de footing tranquille entre les séries</p>}</div></div>
          {parts.cool && <div className="step"><span className="step-n">3</span><div><b>Retour au calme</b><p>{parts.cool}</p></div></div>}
        </div>
      ) : (
        <div className="card glass">
          <p>{s.contenu}</p>
          {s.detail && <p className="detail">{s.detail}</p>}
          {s.recupSerie && <p className="muted small">Récup : {s.recupSerie}</p>}{!s.recupSerie && ex?.main?.sets > 1 && !/entre (les )?séries/.test(s.detail || '') && <p className="muted small">{Math.round((ex.main.setRest || 180) / 60)}' de footing tranquille entre les séries</p>}
        </div>
      )}

      {ex && (
        <>
          <div className="section-title">Comment la faire : {ex.kind}</div>
          <div className="card glass">
            <p><b>Terrain :</b> {ex.terrain}</p>
            <ol>{ex.how.map((h) => <li key={h}>{h}</li>)}</ol>
          </div>
          <div className="targets">
            <Target label="Échauffement" t={ex.warm} />
            <Target label="Effort" t={ex.effort} />
            <Target label="Récup" t={ex.recovery} />
          </div>
          {ex.missing && <p className="muted small pad">{ex.missing}</p>}
        </>
      )}
      {s.mountainTip && <p className="muted small pad">⛰️ {s.mountainTip}</p>}
      {s.testLie && <p className="muted small pad">🧪 Séance test : note ton chrono et ton D+ dans Profil &gt; Tests.</p>}

      {s.ficheLiee && (<><div className="section-title">Fiche du livre</div><ExerciseRow id={s.ficheLiee} onOpen={onExercise} /></>)}

      {run && <RunPlayer s={s} state={state} onClose={() => setRun(false)} onFinish={() => { setRun(false); setMode('done'); }} />}
      {isRun && (
        <button className="launch" onClick={() => setRun(true)}>
          <span className="launch-ic"><Icon name="play" size={26} /></span>
          <span><b>{s.done ? 'Refaire la séance' : 'Lancer la séance guidée'}</b><small>Voix, chrono et allures · gammes incluses · ~{runMinutes(runSteps)} min</small></span>
        </button>
      )}
      {play && <WorkoutPlayer s={s} state={state} minutes={play === true ? null : play} onClose={() => setPlay(false)} onFinish={() => { setPlay(false); setMode('done'); }} />}
      {warm.length > 0 && (
        <div className="launch-duo">
          <button className="launch" onClick={() => setPlay(20)}>
            <span className="launch-ic"><Icon name="play" size={26} /></span>
            <span><b>Version 20 min</b><small>Peu de temps · ~{workoutMinutes(buildWorkoutFor(s, state, 20))} min, échauffement court</small></span>
          </button>
          <button className="launch" onClick={() => setPlay(40)}>
            <span className="launch-ic"><Icon name="play" size={26} /></span>
            <span><b>Version 40 min</b><small>Séance complète · ~{workoutMinutes(buildWorkoutFor(s, state, 40))} min</small></span>
          </button>
        </div>
      )}
      {warmOpen && (
        <Sheet open onClose={() => setWarmOpen(null)} title={warmOpen.nom} full>
          <ExerciseAnim id={warmOpen.anim} className="ex-big" />
          <div className="card glass"><h3>{warmOpen.nom}</h3><p className="muted">{warmOpen.sec} s</p><p>{warmOpen.cue}</p></div>
        </Sheet>
      )}
      {warm.length > 0 && (
        <>
          <div className="section-title">Échauffement · {warmupMinutes(warm)} min</div>
          <div className="card glass warm-list">
            {warm.map((w) => (
              <button key={w.nom} className="warm-row" onClick={() => setWarmOpen(w)}><ExerciseAnim id={w.anim} still className="ex-thumb" /><span className="ex-txt"><b>{w.nom}</b><span className="muted small">{w.sec} s · {w.cue}</span></span><Icon name="play" size={18} /></button>
            ))}
          </div>
        </>
      )}
      {circuit.length > 0 && (
        <>
          <div className="section-title">{s.adapted ? 'Renfo adapté à ta douleur' : `Circuit renfo · livre + ${Number(state.profile.kb) > 0 ? `kettlebell ${state.profile.kb} kg` : 'force'}`}</div>
          {!s.adapted && s.kbFocus && <p className="muted small pad">Exercices kettlebell dans l’ordre, toutes les séries d’un exercice avant de passer au suivant (1 min de récup entre les séries, 45 s entre deux exercices), puis le gainage du livre. Prends une charge qui rend les 2 dernières répétitions difficiles.</p>}
          {!s.adapted && !s.kbFocus && s.force?.length > 0 && <p className="muted small pad">Enchaîne dans l’ordre, séries indiquées. Une fiche du livre (gainage, équilibre, explosivité) puis un exercice de force : les muscles alternent, tu récupères en avançant.</p>}
          {circuit.map((x, i) => <ExerciseRow key={x.id} id={x.id} n={i + 1} tag={x.src} onOpen={onExercise} level={st.level} />)}
        </>
      )}
      {isRenfo && !s.adapted && (
        <p className="muted small pad">Niveau muscu <b>{STRENGTH_LEVELS[st.level]}</b>. Note ton ressenti après chaque renfo : 3 séances faciles (RE ≤ 6) et tu passes au niveau au-dessus automatiquement.</p>
      )}
      {(s.code === 'E' || s.code === 'X') && (
        <details className="card glass"><summary>Mobilité après la séance (10 min)</summary>{MOBILITE_SESSION.map((f) => <ExerciseRow key={f} id={f} onOpen={onExercise} level={st.level} />)}</details>
      )}

      {s.code !== 'M' && s.code !== 'C' && (s.done || s.date <= today()) && (
        <>
          <div className="section-title">Analyse avec ta montre</div>
          <AnalysisCard analysis={s.analysis} />
          <Analysis s={s} client={client} targets={analysisTargets(s, state)} onDone={(analysis) => onSave({ ...s, done: true, analysis }, 'Séance analysée')} />
        </>
      )}

      {s.done && s.feedback && (
        <div className="card glass"><b>Fait ✅</b><p className="muted small">RE {s.feedback.re} · sensations {s.feedback.sensations}/10 · lever {s.feedback.lever}/10{s.feedback.pain ? ` · douleur ${s.feedback.pain}/10` : ''}</p>{s.feedback.note && <p>{s.feedback.note}</p>}</div>
      )}

      {mode === 'done' && (
        <div className="card glass" ref={formRef}>
          <Field label="Effort ressenti (RE)"><Scale value={fb.re} onChange={(v) => setFb({ ...fb, re: v })} min={1} max={10} labels={['Très facile', 'Maximal']} /></Field>
          <Field label="Sensations pendant la séance"><Scale value={fb.sensations} onChange={(v) => setFb({ ...fb, sensations: v })} min={1} max={10} labels={['Épuisé', 'Super forme']} /></Field>
          <Field label="État général au lever"><Scale value={fb.lever} onChange={(v) => setFb({ ...fb, lever: v })} min={1} max={10} labels={['Moral bas', 'Excellent']} /></Field>
          <Field label="Douleur (0 = aucune)"><Scale value={fb.pain} onChange={(v) => setFb({ ...fb, pain: v })} min={0} max={10} /></Field>
          <Field label="Note"><textarea rows={2} value={fb.note} onChange={(e) => setFb({ ...fb, note: e.target.value })} placeholder="Parcours, chrono, D+…" /></Field>
          <button className="btn primary big" onClick={() => onSave({ ...s, done: true, feedback: { ...fb, er: Math.round((fb.sensations + fb.lever) / 2) } })}>Valider</button>
        </div>
      )}

      {!mode && s.code !== 'C' && (
        <div className="actions">
          <button className="btn primary" onClick={() => setMode('done')}><Icon name="check" /> {s.done ? 'Modifier mon ressenti' : 'J’ai fait la séance'}</button>
          {s.done && <button className="btn ghost" onClick={() => onSave({ ...s, done: false, feedback: null, analysis: null })}>Marquer comme non faite</button>}
        </div>
      )}
    </Sheet>
  );
}
