import { useState } from 'react';
import ExerciseAnim from './ExerciseAnim.jsx';
import { ExerciseRow } from './SessionSheet.jsx';
import { Sheet } from './ui.jsx';
import { CATEGORIES, EXERCISES, STRENGTH_LEVELS } from '../data/exercises.js';

const ZONE_TXT = ['', 'Douleur musculaire facile', 'Douleur supportable, limite', 'Douleur maximale, très limite', 'Extrême, proche de l’épuisement'];

export function ExerciseDetail({ id, onClose, level = 0 }) {
  const ex = EXERCISES[id];
  if (!ex) return null;
  return (
    <Sheet open onClose={onClose} title={ex.nom} full>
      {ex.anims ? (
        <div className="ex-duo">{ex.anims.map(([a, label]) => <div key={a}><ExerciseAnim id={a} className="ex-big" /><span className="ex-duo-l">{label}</span></div>)}</div>
      ) : <ExerciseAnim id={ex.anim} className="ex-big" />}
      <div className="card glass">
        <h3>{ex.nom}</h3>
        {ex.but && <p className="muted">{ex.but}</p>}
        {ex.levels ? (
          <div className="levels">{ex.levels.map((d, i) => <div key={i} className={`lvl ${i === level ? 'on' : ''}`}><span>{STRENGTH_LEVELS[i]}{i === level ? ' · toi' : ''}</span><b>{d}</b></div>)}</div>
        ) : <p><b>Dosage :</b> {ex.dose}</p>}
        {ex.zone && <p className="muted small">Zone {ex.zone} : {ZONE_TXT[ex.zone]} · {ex.niveaux}</p>}
        {ex.cat === 'force' && <p className="muted small">Exercice de force ajouté au renfo du livre (études sur la force et l’économie de course). Prends une charge qui rend les dernières répétitions difficiles, sans perdre la technique.</p>}
      </div>
      {ex.explication && <div className="card glass"><b>C’est quoi ?</b><p>{ex.explication}</p></div>}
      {ex.consignes && (
        <div className="card glass"><b>Comment faire</b><ol>{ex.consignes.map((c) => <li key={c}>{c}</li>)}</ol></div>
      )}
      {ex.erreurs && (
        <div className="card glass"><b>Erreurs à éviter</b><ul>{ex.erreurs.map((c) => <li key={c}>{c}</li>)}</ul></div>
      )}
      {ex.plusDur && (
        <div className="card glass"><b>Pour corser</b><ul>{ex.plusDur.map((c) => <li key={c}>{c}</li>)}</ul></div>
      )}
    </Sheet>
  );
}

export default function Library({ onExercise, level = 0 }) {
  const [cat, setCat] = useState('livre');
  return (
    <div className="page">
      <h1 className="page-title" style={{ paddingLeft: 76 }}>Exercices</h1>
      <p className="muted small pad">Ton niveau muscu : <b>{STRENGTH_LEVELS[level]}</b>. Il monte tout seul quand tes séances de renfo deviennent faciles.</p>
      <div className="chips scroll">
        {CATEGORIES.map((c) => <button key={c.id} className={`chip ${cat === c.id ? 'on' : ''}`} onClick={() => setCat(c.id)}>{c.label}</button>)}
      </div>
      {cat === 'livre' && <p className="muted small pad">Les 6 fiches de renfo du livre. Dans tes séances, elles sont mélangées avec les exercices de force kettlebell en un seul circuit.</p>}
      {cat === 'force' && <p className="muted small pad">Ajout basé sur les études : la force lourde et la pliométrie améliorent l'économie de course. 1 à 2 fois par semaine, jamais la veille d'une séance dure.</p>}
      {cat === 'mobilite' && <p className="muted small pad">10 minutes après les footings ou les jours de récup.</p>}
      {Object.entries(EXERCISES).filter(([, e]) => e.cat === cat).map(([id]) => <ExerciseRow key={id} id={id} onOpen={onExercise} level={level} />)}
    </div>
  );
}
