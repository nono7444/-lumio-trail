import { useState } from 'react';
import { nextDate, searchRaces } from '../data/races.js';
import { Field, Icon, Seg } from './ui.jsx';
import { FORMATS, INJURY_ZONES, LEVELS, formatFor, suggestLevel } from '../data/knowledge.js';
import { DAY_NAMES, addDays, today } from '../lib/plan.js';
import { ROAD, feasibility, fmtTime, parseTime, roadPaces } from '../lib/road.js';
import { vmaOf } from '../lib/explain.js';

const STEPS = ['profil', 'experience', 'blessures', 'semaine', 'objectif', 'niveau'];

export const emptyProfile = {
  name: '', age: '', sex: 'h', weight: '', height: '',
  years: '', longestKm: '', longestHours: '', wantsPerf: false,
  pastInjuries: [], kb: '12', days: [1, 3, 5, 6], longDay: 5, level: null,
};

export function RaceSearch({ onPick, picked }) {
  const [q, setQ] = useState('');
  const [fmt, setFmt] = useState('');
  const [open, setOpen] = useState(!picked);
  const list = searchRaces(q, fmt).slice(0, 12);
  if (!open) {
    return (
      <div className="card glass race-picked">
        <span><Icon name="flag" size={18} /> <b>{picked}</b></span>
        <button type="button" className="link" onClick={() => setOpen(true)}>Changer</button>
      </div>
    );
  }
  return (
    <div className="card glass">
      <div className="search"><Icon name="search" size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chercher une course (6000D, UTMB…)" /></div>
      <div className="chips scroll">
        {[['', 'Toutes'], ['court', '< 42 km'], ['long', '42-80 km'], ['ultra', '> 80 km']].map(([v, l]) => <button key={v} type="button" className={`chip ${fmt === v ? 'on' : ''}`} onClick={() => setFmt(v)}>{l}</button>)}
      </div>
      <div className="race-list">
        {list.map((r) => (
          <button key={r.name} type="button" className={`race ${picked === r.name ? 'on' : ''}`} onClick={() => { onPick({ name: r.name, distance: String(r.km), dplus: String(r.dplus), date: nextDate(r.month) }); setOpen(false); }}>
            <span className="race-txt"><b>{r.name}</b>
              <span className="muted small">{r.place} · {r.km} km · {r.dplus} m D+ · {new Date(2026, r.month - 1, 1).toLocaleDateString('fr-FR', { month: 'long' })}</span></span>
            <Icon name={picked === r.name ? 'check' : 'plus'} size={20} />
          </button>
        ))}
        {!list.length && <p className="muted small">Pas trouvée : remplis les infos à la main ci-dessous.</p>}
      </div>
      <p className="muted small">Touche une course pour remplir le formulaire. Distance, D+ et date sont indicatifs : vérifie-les sur le site de la course.</p>
    </div>
  );
}

const KINDS = [{ value: 'trail', label: 'Trail' }, { value: 'route10', label: '10 km' }, { value: 'marathon', label: 'Marathon' }];

function RoadGoal({ goal, setGoal, vma }) {
  const cfg = ROAD[goal.kind];
  const sec = parseTime(goal.target);
  const P = sec ? roadPaces(goal.kind, sec) : null;
  const f = sec ? feasibility(goal.kind, sec, vma) : null;
  const weeks = Math.round((new Date(goal.date) - new Date()) / (7 * 864e5));
  return (
    <>
      <div className="card glass">
        <Field label="Nom de la course"><input value={goal.name} placeholder={goal.kind === 'marathon' ? 'Marathon de Paris' : '10 km de ma ville'} onChange={(e) => setGoal({ ...goal, name: e.target.value })} /></Field>
        <Field label="Date"><input type="date" value={goal.date} min={addDays(today(), 21)} onChange={(e) => setGoal({ ...goal, date: e.target.value })} /></Field>
        <Field label="Temps visé" hint={goal.kind === 'marathon' ? 'ex. 3:30:00' : 'ex. 45:00'}>
          <input inputMode="numeric" value={goal.target || ''} placeholder={goal.kind === 'marathon' ? '3:30:00' : '45:00'} onChange={(e) => { const t = parseTime(e.target.value); setGoal({ ...goal, target: e.target.value, targetSec: t || null }); }} />
        </Field>
        <p className="muted small">Plan conseillé : {cfg.weeks} semaines{weeks > 0 ? ` (ta course est dans ${weeks} semaines${weeks < cfg.weeks - 2 ? ' : plan raccourci' : weeks > cfg.weeks ? ' : semaines de base en plus au début' : ''})` : ''}.</p>
      </div>
      {P && (
        <div className="card glass">
          <b>Tes allures pour {fmtTime(sec)}</b>
          <div className="pace-grid">
            <span>Course</span><b>{P.race}/km</b>
            <span>Footing</span><b>{P.easy}/km</b>
            {goal.kind === 'marathon' && <><span>Allure marathon</span><b>{P.marathon}/km</b></>}
            <span>Seuil</span><b>{P.threshold}/km</b>
            <span>VMA (fractionné)</span><b>{P.interval}/km</b>
          </div>
          {f ? <p className={`small ${f.level === 'trop' ? 'warn' : 'muted'}`}>{f.text}</p> : <p className="muted small">Fais le test VMA de 6 min (Profil › Tests) pour savoir si ce temps est réaliste.</p>}
          <p className="muted small">~80 % de footing facile, 2 séances dures par semaine, sortie longue qui monte progressivement, semaine allégée toutes les 4 semaines, affûtage de 2 semaines, renfo coureur chaque semaine.</p>
        </div>
      )}
    </>
  );
}

export function GoalForm({ goal, setGoal, vma }) {
  const kind = ROAD[goal.kind] ? goal.kind : 'trail';
  const fmt = formatFor(goal.distance);
  const setKind = (k) => setGoal(k === 'trail'
    ? { ...goal, kind: 'trail', distance: ROAD[goal.kind] ? '' : goal.distance, dplus: ROAD[goal.kind] ? '' : goal.dplus }
    : { ...goal, kind: k, distance: String(ROAD[k].km), dplus: '0', objective: 'chrono' });
  return (
    <>
      <Seg value={kind} onChange={setKind} options={KINDS} />
      {kind !== 'trail' ? <RoadGoal goal={goal} setGoal={setGoal} vma={vma} /> : (
        <>
          <RaceSearch picked={goal.name} onPick={(r) => setGoal({ ...goal, ...r })} />
          <div className="card glass">
            <Field label="Nom de la course"><input value={goal.name} placeholder="Maxi Race" onChange={(e) => setGoal({ ...goal, name: e.target.value })} /></Field>
            <Field label="Date"><input type="date" value={goal.date} min={addDays(today(), 7)} onChange={(e) => setGoal({ ...goal, date: e.target.value })} /></Field>
          </div>
          <div className="card glass">
            <div className="row2">
              <Field label="Distance (km)"><input inputMode="decimal" value={goal.distance} onChange={(e) => setGoal({ ...goal, distance: e.target.value })} /></Field>
              <Field label="Dénivelé + (m)"><input inputMode="numeric" value={goal.dplus} onChange={(e) => setGoal({ ...goal, dplus: e.target.value })} /></Field>
            </div>
            {goal.distance ? <p className="muted small">Format du livre : <b>{FORMATS[fmt].label}</b> ({FORMATS[fmt].range}, plan de {FORMATS[fmt].weeks} semaines)</p> : null}
          </div>
          <div className="card glass">
            <Field label="Objectif">
              <Seg value={goal.objective} onChange={(v) => setGoal({ ...goal, objective: v })} options={[{ value: 'finisher', label: 'Finisher' }, { value: 'chrono', label: 'Chrono' }]} />
            </Field>
          </div>
        </>
      )}
    </>
  );
}

export const goalFormat = (goal) => (ROAD[goal.kind] ? goal.kind : formatFor(goal.distance));
export const goalValid = (goal) => (ROAD[goal.kind] ? Boolean(goal.name && goal.date && goal.targetSec) : Boolean(goal.name && goal.date && Number(goal.distance) > 0));

export function DaysForm({ p, set }) {
  const toggle = (d) => set({ ...p, days: p.days.includes(d) ? p.days.filter((x) => x !== d) : [...p.days, d].sort() });
  return (
    <>
      <div className="card glass list">
        {DAY_NAMES.map((n, d) => (
          <button key={n} type="button" className={`list-row ${p.days.includes(d) ? 'on' : ''}`} onClick={() => toggle(d)}>
            <span>{n}</span>{p.days.includes(d) && <Icon name="check" />}
          </button>
        ))}
      </div>
      <p className="muted small">Le livre : 3 séances minimum, 3 à 4 idéal. Les séances dures en semaine, la sortie longue le week-end.</p>
      <div className="card glass">
        <Field label="Jour de ta sortie longue">
          <select value={p.longDay} onChange={(e) => set({ ...p, longDay: Number(e.target.value) })}>
            {DAY_NAMES.map((n, d) => <option key={n} value={d}>{n}</option>)}
          </select>
        </Field>
      </div>
    </>
  );
}

export default function Onboarding({ initial, onDone, onCancel }) {
  const [step, setStep] = useState(initial?.profile?.name ? STEPS.indexOf('objectif') : 0);
  const [noGoal, setNoGoal] = useState(false);
  const [p, setP] = useState({ ...emptyProfile, ...(initial?.profile || {}) });
  const [goal, setGoal] = useState({ name: '', date: addDays(today(), 90), distance: '', dplus: '', objective: 'finisher' });
  const sug = suggestLevel(p);
  const level = p.level || sug;
  const id = STEPS[step];
  const set = (k) => (e) => setP({ ...p, [k]: e?.target ? e.target.value : e });

  const canNext = {
    profil: p.name && p.weight && p.height,
    experience: p.years !== '',
    blessures: true,
    semaine: p.days.length >= 3 && p.days.includes(p.longDay),
    objectif: noGoal || goalValid(goal),
    niveau: true,
  }[id];

  const next = () => {
    if (step < STEPS.length - 1) setStep(step + 1);
    else onDone({ ...p, level }, noGoal ? null : { ...goal, format: goalFormat(goal) });
  };

  return (
    <div className="onb">
      <div className="topfade" />
      <div className="onb-top">
        <button className="round" onClick={() => (step ? setStep(step - 1) : onCancel?.())} disabled={!step && !onCancel}><Icon name="back" /></button>
        <div className="progress"><div style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} /></div>
      </div>

      {id === 'profil' && (
        <>
          <h1>Faisons connaissance</h1>
          <p className="muted">Ces infos servent à personnaliser ton plan et ta nutrition.</p>
          <div className="card glass">
            <Field label="Prénom"><input value={p.name} onChange={set('name')} /></Field>
            <div className="row2">
              <Field label="Âge"><input inputMode="numeric" value={p.age} onChange={set('age')} /></Field>
              <Field label="Sexe"><Seg value={p.sex} onChange={set('sex')} options={[{ value: 'h', label: 'Homme' }, { value: 'f', label: 'Femme' }]} /></Field>
            </div>
            <div className="row2">
              <Field label="Poids (kg)"><input inputMode="decimal" value={p.weight} onChange={set('weight')} /></Field>
              <Field label="Taille (cm)"><input inputMode="numeric" value={p.height} onChange={set('height')} /></Field>
            </div>
            <Field label="FC max (facultatif)" hint="Sinon estimée avec ton âge, pour tes zones cardio"><input inputMode="numeric" value={p.hrMax || ''} onChange={set('hrMax')} /></Field>
          </div>
        </>
      )}

      {id === 'experience' && (
        <>
          <h1>Ton expérience</h1>
          <div className="card glass">
            <Field label="Années de trail"><input inputMode="decimal" value={p.years} onChange={set('years')} /></Field>
            <div className="row2">
              <Field label="Plus longue course (km)"><input inputMode="numeric" value={p.longestKm} onChange={set('longestKm')} /></Field>
              <Field label="Plus long effort (h)"><input inputMode="decimal" value={p.longestHours} onChange={set('longestHours')} /></Field>
            </div>
            <button type="button" className={`list-row ${p.wantsPerf ? 'on' : ''}`} onClick={() => setP({ ...p, wantsPerf: !p.wantsPerf })}>
              <span>Je vise le classement / la performance</span>{p.wantsPerf && <Icon name="check" />}
            </button>
          </div>
        </>
      )}

      {id === 'blessures' && (
        <>
          <h1>Blessures passées</h1>
          <p className="muted">Coche les zones déjà blessées : le renfo et la mobilité insisteront dessus.</p>
          <div className="chips">
            {INJURY_ZONES.map((z) => {
              const on = p.pastInjuries.includes(z.id);
              return <button key={z.id} type="button" className={`chip ${on ? 'on' : ''}`} onClick={() => setP({ ...p, pastInjuries: on ? p.pastInjuries.filter((x) => x !== z.id) : [...p.pastInjuries, z.id] })}>{z.label}</button>;
            })}
          </div>
          <div className="card glass">
            <Field label="Kettlebell disponible (kg)" hint="0 si tu n'en as pas"><input inputMode="numeric" value={p.kb} onChange={set('kb')} /></Field>
          </div>
        </>
      )}

      {id === 'semaine' && (<><h1>Tes jours d'entraînement</h1><DaysForm p={p} set={setP} /></>)}

      {id === 'objectif' && (
        <>
          <h1>Ton objectif</h1>
          <div className="seg">
            <button type="button" className={!noGoal ? 'on' : ''} onClick={() => setNoGoal(false)}>Une course</button>
            <button type="button" className={noGoal ? 'on' : ''} onClick={() => setNoGoal(true)}>Pas d'objectif</button>
          </div>
          {noGoal ? (
            <div className="card glass">
              <b>Entraînement libre</b>
              <p className="muted small">Sans course en vue, le livre conseille de garder au moins 1/3 de ta charge pour ne pas perdre tes acquis. Je te prépare des semaines équilibrées : 1 séance intense qui tourne (30/30, côtes, fartlek, côtes longues), du footing facile, du renfo et une sortie longue, avec une semaine plus légère toutes les 4 semaines. Tu pourras ajouter une course quand tu veux.</p>
            </div>
          ) : <GoalForm goal={goal} setGoal={setGoal} vma={vmaOf(initial || {})} />}
        </>
      )}

      {id === 'niveau' && (
        <>
          <h1>Ton niveau</h1>
          <p className="muted">D'après tes réponses, je te propose <b>{LEVELS.find((l) => l.id === sug).label}</b>. Tu peux changer.</p>
          {LEVELS.map((l) => (
            <button key={l.id} type="button" className={`card level ${level === l.id ? 'on' : ''}`} onClick={() => setP({ ...p, level: l.id })}>
              <div className="level-head"><b>{l.label}</b>{l.id === sug && <span className="tag">Conseillé</span>}{level === l.id && <Icon name="check" />}</div>
              <span className="muted small">{l.desc}</span>
            </button>
          ))}
          {!noGoal && goalFormat(goal) === 'ultra' && Number(p.years) < 2 && <div className="warn">Le livre conseille 2-3 ans de trail et une course de 42-80 km avant un ultra.</div>}
        </>
      )}

      <button className="btn primary big" disabled={!canNext} onClick={next}>{step === STEPS.length - 1 ? 'Créer mon plan' : 'Suivant'}</button>
    </div>
  );
}
