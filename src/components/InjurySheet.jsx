import { useState } from 'react';
import { ExerciseRow } from './SessionSheet.jsx';
import { Field, Scale, Sheet } from './ui.jsx';
import { INJURY_ZONES } from '../data/knowledge.js';
import { INJURY_EXERCISES } from '../data/exercises.js';
import { today } from '../lib/plan.js';

export default function InjurySheet({ injury, onClose, onApply, onHeal, onExercise }) {
  const [zone, setZone] = useState(injury?.zone || 'cheville');
  const [pain, setPain] = useState(injury?.pain ?? 2);
  const [better, setBetter] = useState(null);
  const label = INJURY_ZONES.find((z) => z.id === zone)?.label;

  return (
    <Sheet open onClose={onClose} title="Douleur / blessure" full>
      <div className="card">
        <Field label="Où as-tu mal ?">
          <div className="chips">
            {INJURY_ZONES.map((z) => <button key={z.id} type="button" className={`chip ${zone === z.id ? 'on' : ''}`} onClick={() => setZone(z.id)}>{z.label}</button>)}
          </div>
        </Field>
        <Field label="Douleur pendant l'effort ou au quotidien"><Scale value={pain} onChange={setPain} min={0} max={10} labels={['Aucune', 'Insupportable']} /></Field>
      </div>

      <div className={`card ${pain > 3 ? 'warn-card' : ''}`}>
        {pain === 0 && <p>Pas de douleur : tu peux reprendre le plan normal.</p>}
        {pain > 0 && pain <= 3 && <p><b>Douleur légère (≤ 3/10)</b> : tu peux courir, mais facile. Les 2 prochaines semaines passent en footing sur terrain plat et souple, sorties longues réduites de 30 %, pas de fractionné. Arrête si la douleur monte au-dessus de 3/10 ou si elle est pire le lendemain.</p>}
        {pain > 3 && <p><b>Douleur &gt; 3/10</b> : pas de course pour l'instant. Tes séances deviennent vélo, natation ou marche sans douleur, avec du renfo doux. Si ça ne passe pas en quelques jours, ou en cas de douleur vive, gonflement ou boiterie, <b>consulte un médecin ou un kiné</b>.</p>}
      </div>

      {pain > 0 && (
        <>
          <div className="section-title">Exercices conseillés ({label})</div>
          <p className="muted small">Uniquement sans douleur. Ils remplacent le renfo des séances adaptées.</p>
          {(INJURY_EXERCISES[zone] || []).map((f) => <ExerciseRow key={f} id={f} onOpen={onExercise} />)}
        </>
      )}

      <div className="actions">
        {pain > 0 && <button className="btn primary big" onClick={() => onApply({ active: true, zone, zoneLabel: label, pain, since: injury?.since || today(), stopped: pain > 3 || injury?.stopped })}>Adapter mes séances</button>}
        {injury?.active && (
          <>
            <p className="muted small">Ça va mieux ? La règle : douleur ≤ 3/10 pendant l'effort, qui disparaît en moins d'1 h et pas pire le lendemain.</p>
            <button className={`btn ${better === 'ok' ? 'primary' : ''}`} onClick={() => { setBetter('ok'); onHeal(injury.stopped); }}>Je n'ai plus mal → {injury.stopped ? 'reprise marche-course' : 'retour au plan'}</button>
          </>
        )}
      </div>
    </Sheet>
  );
}
