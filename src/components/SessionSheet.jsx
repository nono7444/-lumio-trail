import { useState } from 'react';
import ExerciseAnim from './ExerciseAnim.jsx';
import Analysis, { AnalysisCard } from './Analysis.jsx';
import { Field, Icon, Scale, Sheet } from './ui.jsx';
import { fmtMin } from './SessionCard.jsx';
import { BLOCS, CODES } from '../data/knowledge.js';
import { EXERCISES, MOBILITE_SESSION } from '../data/exercises.js';
import { DAY_NAMES, addDays, checkMove, monday, parse } from '../lib/plan.js';

export function ExerciseRow({ id, onOpen, kbMode }) {
  const ex = EXERCISES[id];
  if (!ex) return null;
  const v = kbMode && ex.kettlebell ? { ...ex.kettlebell, cat: ex.cat } : ex;
  return (
    <button className="ex-row" onClick={() => onOpen(id)}>
      <ExerciseAnim id={v.anim} still className="ex-thumb" />
      <span className="ex-txt"><b>{v.nom}</b><span className="muted small">{v.dose || ex.dose}</span></span>
      <Icon name="next" size={18} />
    </button>
  );
}

function splitContenu(contenu) {
  const parts = contenu.split('+').map((x) => x.trim());
  if (parts.length < 2) return null;
  return { warm: parts[0], main: parts.slice(1, -1).join(' + ') || parts[1], cool: parts.length > 2 ? parts[parts.length - 1] : null };
}

export default function SessionSheet({ s, state, client, onClose, onSave, onMove, onExport, onShare, onExercise }) {
  const [mode, setMode] = useState(null); // 'done' | 'move'
  const [fb, setFb] = useState(s.feedback || { re: 6, sensations: 7, lever: 7, pain: 0, note: '' });
  const [kbMode, setKbMode] = useState(false);
  const [target, setTarget] = useState(s.date);
  const c = CODES[s.code] || CODES.E;
  const parts = s.code === 'I' || s.code === 'S' ? splitContenu(s.contenu) : null;
  const warns = target !== s.date ? checkMove(state.sessions, s.id, target) : [];
  const mon = monday(s.date);

  return (
    <Sheet open onClose={onClose} title={parse(s.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} full>
      <div className="s-head" style={{ '--c': c.color }}>
        <span className="eyebrow">{c.label} · {BLOCS[s.bloc]?.label || ''}{s.planWeek ? ` · semaine ${s.planWeek} du livre` : ''}</span>
        <h2>{s.title}</h2>
        <div className="pills">
          {s.minutes ? <span className="pill">{fmtMin(s.minutes)}</span> : null}
          {s.re && <span className="pill">RE {s.re}</span>}
          {s.recup && <span className="pill">Récup avant intensité : {s.recup}</span>}
        </div>
      </div>

      {s.adapted && <div className="warn">{s.adapted === 'stop' ? 'Séance remplacée à cause de ta douleur.' : s.adapted === 'reprise' ? 'Étape de reprise après douleur.' : 'Séance allégée à cause de ta douleur.'}</div>}

      {parts ? (
        <div className="steps">
          <div className="step"><span className="step-n">1</span><div><b>Échauffement</b><p>{parts.warm}</p></div></div>
          <div className="step main"><span className="step-n">2</span><div><b>Corps de séance</b><p>{parts.main}</p>{s.detail && <p className="detail">{s.detail}</p>}{s.recupSerie && <p className="muted small">Récup : {s.recupSerie}</p>}</div></div>
          {parts.cool && <div className="step"><span className="step-n">3</span><div><b>Retour au calme</b><p>{parts.cool}</p></div></div>}
        </div>
      ) : (
        <div className="card">
          <p>{s.contenu}</p>
          {s.detail && <p className="detail">{s.detail}</p>}
          {s.recupSerie && <p className="muted small">Récup : {s.recupSerie}</p>}
        </div>
      )}
      {s.option && <p className="muted small">« Option » : le livre laisse ce fractionné facultatif à ce niveau. Si tu es fatigué, fais juste un footing facile.</p>}
      {s.mountainTip && <p className="muted small">⛰️ {s.mountainTip}</p>}
      {s.testLie && <p className="muted small">🧪 Séance test : note ton chrono et ton dénivelé dans Profil &gt; Tests pour suivre tes progrès.</p>}

      {s.ficheLiee && (<><div className="section-title">La séance expliquée</div><ExerciseRow id={s.ficheLiee} onOpen={onExercise} /></>)}

      {s.fiches?.length > 0 && (
        <>
          <div className="section-title row-between">
            <span>{s.adapted ? 'Renfo adapté à ta douleur' : 'Renfo du livre'}</span>
            {!s.adapted && <button className={`chip ${kbMode ? 'on' : ''}`} onClick={() => setKbMode(!kbMode)}>Version kettlebell</button>}
          </div>
          {s.fiches.map((f) => <ExerciseRow key={f} id={f} onOpen={onExercise} kbMode={kbMode} />)}
        </>
      )}
      {s.force?.length > 0 && (
        <>
          <div className="section-title">Force kettlebell{Number(state.profile.kb) > 0 ? ` (${state.profile.kb} kg)` : ''}</div>
          <p className="muted small">Les études montrent que la force lourde + la pliométrie améliorent l'économie de course. 1 à 2 fois par semaine, loin des séances dures.</p>
          {s.force.map((f) => <ExerciseRow key={f} id={f} onOpen={onExercise} />)}
        </>
      )}
      {(s.code === 'E' || s.code === 'X') && (
        <details className="card"><summary>Mobilité après la séance (10 min)</summary>{MOBILITE_SESSION.map((f) => <ExerciseRow key={f} id={f} onOpen={onExercise} />)}</details>
      )}

      {s.code !== 'M' && s.code !== 'C' && (
        <>
          <div className="section-title">Analyse de la séance</div>
          <AnalysisCard analysis={s.analysis} />
          {(s.done || s.date <= new Date().toISOString().slice(0, 10)) && <Analysis s={s} client={client} onDone={(analysis) => onSave({ ...s, done: true, analysis }, 'Séance analysée')} />}
        </>
      )}

      {s.done && s.feedback && (
        <div className="card"><b>Fait ✅</b><p className="muted small">RE {s.feedback.re} · sensations {s.feedback.sensations}/10 · lever {s.feedback.lever}/10{s.feedback.pain ? ` · douleur ${s.feedback.pain}/10` : ''}</p>{s.feedback.note && <p>{s.feedback.note}</p>}</div>
      )}

      {mode === 'done' && (
        <div className="card">
          <Field label="Effort ressenti (RE)"><Scale value={fb.re} onChange={(v) => setFb({ ...fb, re: v })} min={1} max={10} labels={['Très facile', 'Maximal']} /></Field>
          <Field label="Sensations pendant la séance"><Scale value={fb.sensations} onChange={(v) => setFb({ ...fb, sensations: v })} min={1} max={10} labels={['Épuisé', 'Super forme']} /></Field>
          <Field label="État général au lever"><Scale value={fb.lever} onChange={(v) => setFb({ ...fb, lever: v })} min={1} max={10} labels={['Moral bas', 'Excellent']} /></Field>
          <Field label="Douleur (0 = aucune)"><Scale value={fb.pain} onChange={(v) => setFb({ ...fb, pain: v })} min={0} max={10} /></Field>
          <Field label="Note"><textarea rows={2} value={fb.note} onChange={(e) => setFb({ ...fb, note: e.target.value })} placeholder="Parcours, chrono, D+…" /></Field>
          <button className="btn primary big" onClick={() => onSave({ ...s, done: true, feedback: { ...fb, er: Math.round((fb.sensations + fb.lever) / 2) } })}>Valider</button>
        </div>
      )}

      {mode === 'move' && (
        <div className="card">
          <b>Déplacer la séance</b>
          <div className="day-pick">
            {[-7, 0, 7].map((off) => (
              <div key={off}>
                <div className="muted small">{off < 0 ? 'Semaine précédente' : off > 0 ? 'Semaine suivante' : 'Cette semaine'}</div>
                <div className="day-grid">
                  {DAY_NAMES.map((n, d) => {
                    const date = addDays(mon, off + d);
                    return <button key={date} className={`${date === target ? 'on' : ''} ${date === s.date ? 'orig' : ''}`} onClick={() => setTarget(date)}>{n.slice(0, 3)}<small>{parse(date).getDate()}</small></button>;
                  })}
                </div>
              </div>
            ))}
          </div>
          {warns.map((w) => <div key={w} className="warn">{w}</div>)}
          <button className="btn primary big" disabled={target === s.date} onClick={() => onMove(s.id, target)}>Déplacer ici</button>
        </div>
      )}

      {!mode && (
        <div className="actions">
          {s.code !== 'C' && <button className="btn primary" onClick={() => setMode('done')}><Icon name="check" /> {s.done ? 'Modifier mon retour' : 'J’ai fait la séance'}</button>}
          {!s.done && <button className="btn" onClick={() => setMode('move')}><Icon name="move" /> Déplacer</button>}
          {s.code !== 'C' && s.code !== 'M' && !s.done && <button className="btn" onClick={() => onExport(s)}><Icon name="watch" /> Envoyer à ma montre</button>}
          <button className="btn" onClick={() => onShare(s)}><Icon name="send" /> Partager à mon frère</button>
          {s.done && <button className="btn ghost" onClick={() => onSave({ ...s, done: false, feedback: null, analysis: null })}>Marquer comme non faite</button>}
        </div>
      )}
    </Sheet>
  );
}
