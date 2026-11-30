import { useState } from 'react';
import ExerciseAnim from './ExerciseAnim.jsx';
import { ExerciseRow } from './SessionSheet.jsx';
import { Sheet } from './ui.jsx';
import { CATEGORIES, EXERCISES } from '../data/exercises.js';

const ZONE_TXT = ['', 'Douleur musculaire facile', 'Douleur supportable, limite', 'Douleur maximale, très limite', 'Extrême, proche de l’épuisement'];

export function ExerciseDetail({ id, onClose }) {
  const [kb, setKb] = useState(false);
  const ex = EXERCISES[id];
  if (!ex) return null;
  const v = kb && ex.kettlebell ? ex.kettlebell : ex;
  return (
    <Sheet open onClose={onClose} title={ex.nom} full>
      <ExerciseAnim id={v.anim} className="ex-big" />
      {ex.kettlebell && (
        <div className="seg">
          <button className={!kb ? 'on' : ''} onClick={() => setKb(false)}>Version du livre</button>
          <button className={kb ? 'on' : ''} onClick={() => setKb(true)}>Version kettlebell</button>
        </div>
      )}
      <div className="card">
        <h3>{v.nom}</h3>
        {ex.but && !kb && <p className="muted">{ex.but}</p>}
        <p><b>Dosage :</b> {v.dose || ex.dose}</p>
        {ex.zone && !kb && <p className="muted small">Zone {ex.zone} : {ZONE_TXT[ex.zone]} · {ex.niveaux}</p>}
        {kb && <p className="muted small">Variante ajoutée à partir des études sur la force (pas dans le livre). Prends une charge qui rend les dernières répétitions difficiles, sans perdre la technique.</p>}
      </div>
      {!kb && ex.consignes && (
        <div className="card"><b>Comment faire</b><ol>{ex.consignes.map((c) => <li key={c}>{c}</li>)}</ol></div>
      )}
      {!kb && ex.plusDur && (
        <div className="card"><b>Pour corser</b><ul>{ex.plusDur.map((c) => <li key={c}>{c}</li>)}</ul></div>
      )}
    </Sheet>
  );
}

export default function Library({ onExercise }) {
  const [cat, setCat] = useState('livre');
  return (
    <div className="page">
      <h1 className="page-title">Exercices</h1>
      <div className="chips scroll">
        {CATEGORIES.map((c) => <button key={c.id} className={`chip ${cat === c.id ? 'on' : ''}`} onClick={() => setCat(c.id)}>{c.label}</button>)}
      </div>
      {cat === 'livre' && <p className="muted small pad">Les 6 fiches de renfo du livre. Chaque fiche a aussi une version kettlebell.</p>}
      {cat === 'force' && <p className="muted small pad">Ajout basé sur les études : la force lourde et la pliométrie améliorent l'économie de course. 1 à 2 fois par semaine, jamais la veille d'une séance dure.</p>}
      {cat === 'mobilite' && <p className="muted small pad">10 minutes après les footings ou les jours de récup.</p>}
      {Object.entries(EXERCISES).filter(([, e]) => e.cat === cat).map(([id]) => <ExerciseRow key={id} id={id} onOpen={onExercise} />)}
    </div>
  );
}
