import { useState } from 'react';
import { Seg } from './ui.jsx';
import { dailyCarbs, racePlan, SCIENCE_NOTES } from '../data/knowledge.js';

const fmtH = (h) => `${Math.floor(h)}h${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;

export default function Nutrition({ state }) {
  const { profile, goal } = state;
  const [load, setLoad] = useState('modere');
  const [carbs] = [dailyCarbs(profile.weight, load)];
  const plan = racePlan(goal, profile.level, profile.weight);

  return (
    <div className="page">
      <h1 className="page-title" style={{ paddingLeft: 76 }}>Nutrition</h1>

      <div className="section-title">Au quotidien</div>
      <div className="card">
        <Seg value={load} onChange={setLoad} options={[{ value: 'repos', label: 'Jour léger' }, { value: 'modere', label: 'Entraînement' }, { value: 'gros', label: 'Grosse charge' }]} />
        <div className="big-num">{carbs[0]}-{carbs[1]} g <small>de glucides / jour</small></div>
        <p className="muted small">Pour {profile.weight} kg. Féculents, fruits, pain, riz… On ajuste selon la charge du jour : moins les jours de repos, plus avant et après les grosses sorties.</p>
        <p className="muted small">Protéines : environ 1,4 à 1,8 g/kg/jour ({Math.round(profile.weight * 1.4)}-{Math.round(profile.weight * 1.8)} g), réparties sur les repas, surtout après les séances.</p>
      </div>

      <div className="section-title">Plan de course : {goal.name}</div>
      <div className="card">
        <p className="muted small">Durée estimée : <b>{fmtH(plan.hours)}</b> (d'après distance, D+ et niveau — à corriger avec ton expérience).</p>
        <div className="grid3">
          <div><div className="big-num">{plan.carbs[0]}-{plan.carbs[1]}</div><span className="muted small">g glucides / h</span></div>
          <div><div className="big-num">{plan.water[0]}-{plan.water[1]}</div><span className="muted small">ml d'eau / h</span></div>
          <div><div className="big-num">{plan.sodium[0]}-{plan.sodium[1]}</div><span className="muted small">mg sodium / h</span></div>
        </div>
        {plan.hours >= 1 && <p>Au total ≈ <b>{plan.totalCarbs} g</b> de glucides, soit l'équivalent de ~{plan.gels} gels de 25 g (à répartir entre boisson, gels, barres et vrai repas) et ~{plan.bottles} flasques de 500 ml.</p>}
        <ul>{plan.tips.map((t) => <li key={t}>{t}</li>)}</ul>
      </div>

      <div className="section-title">Ce que disent les études</div>
      {SCIENCE_NOTES.map((n) => <div key={n.t} className="card"><b>{n.t}</b><p className="muted small">{n.d}</p></div>)}
      <p className="muted small pad">Repères généraux, pas un avis médical. Pour un plan précis (intolérances, perte de poids, ultra), vois un diététicien du sport.</p>
    </div>
  );
}
