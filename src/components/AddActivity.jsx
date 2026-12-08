// Ajout ponctuel d'une activité (ex. foot lundi soir) sur un jour du planning.
// Jour passé ou aujourd'hui → comptée comme faite ; jour à venir → prévue.
import { useState } from 'react';
import { Field, Icon, Seg, Sheet } from './ui.jsx';
import { parse, today } from '../lib/plan.js';
import { INTENSITIES, SPORT_PRESETS } from '../lib/otherSports.js';

export default function AddActivity({ date, onClose, onAdd }) {
  const [d, setD] = useState({ name: 'Foot loisir', minutes: 90, re: '7-8' });
  const known = SPORT_PRESETS.some((p) => p.name === d.name);
  const past = date && date <= today();
  const pick = (name) => {
    const p = SPORT_PRESETS.find((x) => x.name === name);
    setD({ ...d, name, minutes: p?.minutes ?? d.minutes, re: p?.re ?? d.re });
  };
  const save = () => {
    const preset = SPORT_PRESETS.find((p) => p.name === d.name);
    onAdd({
      id: `x-${Math.random().toString(36).slice(2, 8)}-${date}`,
      code: 'O',
      title: `${preset?.emoji || '🏅'} ${d.name}`,
      contenu: `${d.name} — activité ajoutée, comptée dans ta charge de la semaine.`,
      detail: null,
      re: d.re,
      minutes: Number(d.minutes) || 60,
      date,
      week: null,
      planWeek: null,
      bloc: null,
      done: past,
      feedback: past ? { re: Number(d.re.split('-')[1]) || 6 } : null,
      fiches: null,
      force: null,
      recurring: false,
      manual: true,
    });
  };
  return (
    <Sheet open={Boolean(date)} onClose={onClose} title="Ajouter une activité">
      {date && (
        <>
          <p className="muted small pad">
            {parse(date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
            {past ? ' · comptée comme faite' : ' · prévue'}
          </p>
          <div className="card glass">
            <Field label="Sport">
              <select value={known ? d.name : '__autre'} onChange={(e) => (e.target.value === '__autre' ? setD({ ...d, name: '' }) : pick(e.target.value))}>
                {SPORT_PRESETS.map((p) => <option key={p.name} value={p.name}>{p.emoji} {p.name}</option>)}
                <option value="__autre">Autre…</option>
              </select>
            </Field>
            {!known && <Field label="Nom du sport"><input value={d.name} placeholder="Escalade" onChange={(e) => setD({ ...d, name: e.target.value })} /></Field>}
            <Field label="Durée (min)"><input inputMode="numeric" value={d.minutes} onChange={(e) => setD({ ...d, minutes: e.target.value })} /></Field>
            <Field label="Intensité"><Seg value={d.re} onChange={(v) => setD({ ...d, re: v })} options={INTENSITIES} /></Field>
            <button className="btn primary big wide" disabled={!d.name || !Number(d.minutes)} onClick={save}><Icon name="check" /> Ajouter</button>
          </div>
          <p className="muted small pad">Tu le fais chaque semaine ? Profil → Autres sports : il sera ajouté automatiquement.</p>
        </>
      )}
    </Sheet>
  );
}
