// Réglage des autres sports récurrents (ex. foot loisir tous les lundis soir)
import { useState } from 'react';
import { Field, Icon, Seg } from './ui.jsx';
import { DAY_NAMES } from '../lib/plan.js';
import { INTENSITIES, SPORT_PRESETS } from '../lib/otherSports.js';

const blank = () => ({ id: Math.random().toString(36).slice(2, 8), name: 'Foot loisir', day: 0, minutes: 90, re: '7-8', when: 'soir' });

export default function OtherSportsForm({ list, setList }) {
  const [draft, setDraft] = useState(null);
  const pick = (name) => {
    const p = SPORT_PRESETS.find((x) => x.name === name);
    setDraft({ ...draft, name, minutes: p?.minutes ?? draft.minutes, re: p?.re ?? draft.re });
  };
  return (
    <>
      <p className="muted small pad">Un sport que tu fais chaque semaine (foot, vélo, natation…) apparaît dans ton planning et compte dans ta charge. S'il est intense, le plan évite de mettre une séance dure ce jour-là, la veille ou le lendemain.</p>
      <div className="card glass list">
        {list.length === 0 && <p className="muted small">Aucun autre sport pour l'instant.</p>}
        {list.map((sp) => (
          <div key={sp.id} className="list-row">
            <span><b>{sp.name}</b><span className="muted small"> · {DAY_NAMES[sp.day].toLowerCase()}{sp.when ? ` ${sp.when}` : ''} · {sp.minutes} min · {INTENSITIES.find((x) => x.value === sp.re)?.label || `RE ${sp.re}`}</span></span>
            <span className="row-btns">
              <button className="icon-btn" onClick={() => setDraft(sp)} aria-label="Modifier"><Icon name="more" size={18} /></button>
              <button className="icon-btn" onClick={() => setList(list.filter((x) => x.id !== sp.id))} aria-label="Supprimer"><Icon name="trash" size={18} /></button>
            </span>
          </div>
        ))}
      </div>
      {!draft && <button className="btn glass-btn wide" onClick={() => setDraft(blank())}><Icon name="plus" /> Ajouter un sport</button>}
      {draft && (
        <div className="card glass">
          <Field label="Sport">
            <select value={SPORT_PRESETS.some((p) => p.name === draft.name) ? draft.name : '__autre'} onChange={(e) => (e.target.value === '__autre' ? setDraft({ ...draft, name: '' }) : pick(e.target.value))}>
              {SPORT_PRESETS.map((p) => <option key={p.name} value={p.name}>{p.emoji} {p.name}</option>)}
              <option value="__autre">Autre…</option>
            </select>
          </Field>
          {!SPORT_PRESETS.some((p) => p.name === draft.name) && (
            <Field label="Nom du sport"><input value={draft.name} placeholder="Escalade" onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></Field>
          )}
          <div className="row2">
            <Field label="Jour">
              <select value={draft.day} onChange={(e) => setDraft({ ...draft, day: Number(e.target.value) })}>
                {DAY_NAMES.map((n, d) => <option key={n} value={d}>{n}</option>)}
              </select>
            </Field>
            <Field label="Moment">
              <select value={draft.when} onChange={(e) => setDraft({ ...draft, when: e.target.value })}>
                {['matin', 'midi', 'après-midi', 'soir'].map((w) => <option key={w} value={w}>{w}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Durée (min)"><input inputMode="numeric" value={draft.minutes} onChange={(e) => setDraft({ ...draft, minutes: e.target.value })} /></Field>
          <Field label="Intensité"><Seg value={draft.re} onChange={(v) => setDraft({ ...draft, re: v })} options={INTENSITIES} /></Field>
          <div className="row-btns">
            <button className="btn" onClick={() => setDraft(null)}>Annuler</button>
            <button className="btn primary" disabled={!draft.name || !Number(draft.minutes)} onClick={() => {
              const clean = { ...draft, minutes: Number(draft.minutes) };
              setList(list.some((x) => x.id === clean.id) ? list.map((x) => (x.id === clean.id ? clean : x)) : [...list, clean]);
              setDraft(null);
            }}>Enregistrer</button>
          </div>
        </div>
      )}
    </>
  );
}
