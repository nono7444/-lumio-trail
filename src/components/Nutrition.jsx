import { useMemo, useState } from 'react';
import { Icon, Seg } from './ui.jsx';
import { dailyCarbs, racePlan, SCIENCE_NOTES } from '../data/knowledge.js';
import { dayLoad, LOAD_LABEL, shoppingList, weekMenus } from '../data/menus.js';
import { CODES } from '../data/knowledge.js';
import { addDays, monday, parse, today } from '../lib/plan.js';
import FoodJournal from './FoodJournal.jsx';

const fmtH = (h) => `${Math.floor(h)}h${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
const LOAD_TO_CARBS = { repos: 'repos', leger: 'repos', modere: 'modere', gros: 'gros', course: 'gros' };

function Menus({ state }) {
  const { profile } = state;
  const sessions = state.sessions || [];
  const [mon, setMon] = useState(monday(today()));
  const [open, setOpen] = useState(today());
  const [list, setList] = useState(false);

  const menus = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => {
      const date = addDays(mon, i);
      const day = sessions.filter((s) => s.date === date);
      const next = sessions.filter((s) => s.date === addDays(date, 1));
      return { date, sessions: day, load: dayLoad(day), tomorrowLong: next.some((s) => s.code === 'L' || s.code === 'C' || (s.minutes || 0) >= 100) };
    });
    return weekMenus(days, profile.weight).map((m, i) => ({ ...m, sessions: days[i].sessions }));
  }, [mon, sessions, profile.weight]);
  const shop = useMemo(() => shoppingList(menus), [menus]);
  const cats = [...new Set(shop.map((x) => x.cat))];
  const thisWeek = mon === monday(today());

  return (
    <>
      <div className="week-nav">
        <button className="icon-btn" onClick={() => setMon(addDays(mon, -7))} aria-label="Semaine précédente"><Icon name="back" /></button>
        <b>{thisWeek ? 'Cette semaine' : `Semaine du ${parse(mon).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}`}</b>
        <button className="icon-btn" onClick={() => setMon(addDays(mon, 7))} aria-label="Semaine suivante"><Icon name="next" /></button>
      </div>
      <p className="muted small pad">Menus simples calés sur tes séances : plus de féculents les jours durs et la veille des sorties longues. Portions pour toi ({profile.weight || 70} kg) ; pour la famille, ajoute les portions des autres.</p>

      {menus.map((m) => {
        const isOpen = open === m.date;
        const carbs = dailyCarbs(profile.weight, LOAD_TO_CARBS[m.load]);
        return (
          <div key={m.date} className={`card glass menu-day ${m.load} ${m.date === today() ? 'today' : ''}`}>
            <button className="menu-head" onClick={() => setOpen(isOpen ? null : m.date)}>
              <span className="menu-date"><b>{parse(m.date).toLocaleDateString('fr-FR', { weekday: 'long' })}</b><span className="muted small">{parse(m.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</span></span>
              <span className="menu-sum">
                <span className={`load-tag ${m.load}`}>{LOAD_LABEL[m.load]}</span>
                <span className="muted small">{m.sessions.length ? m.sessions.map((s) => CODES[s.code]?.label || s.title).join(' + ') : 'Pas de séance'}</span>
              </span>
              <Icon name={isOpen ? 'down' : 'next'} size={18} />
            </button>
            {isOpen && (
              <div className="menu-body">
                <p className="muted small">Repère du jour : {carbs[0]}-{carbs[1]} g de glucides, {Math.round((profile.weight || 70) * 1.6)} g de protéines environ.</p>
                {m.meals.map((meal) => (
                  <div key={meal.t} className="meal">
                    <span className="meal-t">{meal.t}</span>
                    <ul>{meal.items.map((it) => <li key={it}>{it}</li>)}</ul>
                  </div>
                ))}
                {m.note && <p className="tip-line">💡 {m.note}</p>}
              </div>
            )}
          </div>
        );
      })}

      <button className="btn glass-btn wide" onClick={() => setList(!list)}><Icon name="list" /> {list ? 'Masquer la liste de courses' : 'Liste de courses de la semaine'}</button>
      {list && (
        <div className="card glass">
          {cats.map((c) => (
            <div key={c} className="shop-cat">
              <b>{c}</b>
              {shop.filter((x) => x.cat === c).map((x) => <div key={x.k} className="row-between shop-row"><span>{x.k}</span><span className="muted">{x.q}</span></div>)}
            </div>
          ))}
          <p className="muted small">Quantités pour 1 personne. Légumes : compte une belle portion par repas.</p>
        </div>
      )}
    </>
  );
}

function Race({ state }) {
  const { profile, goal } = state;
  if (!goal || !Number(goal.distance)) {
    return <div className="card glass"><b>Pas de course prévue</b><p className="muted small">Ajoute un objectif (Profil › Objectif) pour avoir ton plan de ravitaillement : glucides, eau et sodium par heure.</p></div>;
  }
  const plan = racePlan(goal, profile.level, profile.weight);
  return (
    <div className="card glass">
      <b>{goal.name || 'Ma course'}</b>
      <p className="muted small">Durée estimée : <b>{fmtH(plan.hours)}</b> (d'après distance, D+ et niveau — à corriger avec ton expérience).</p>
      <div className="grid3">
        <div><div className="big-num">{plan.carbs[0]}-{plan.carbs[1]}</div><span className="muted small">g glucides / h</span></div>
        <div><div className="big-num">{plan.water[0]}-{plan.water[1]}</div><span className="muted small">ml d'eau / h</span></div>
        <div><div className="big-num">{plan.sodium[0]}-{plan.sodium[1]}</div><span className="muted small">mg sodium / h</span></div>
      </div>
      {plan.hours >= 1 && <p>Au total ≈ <b>{plan.totalCarbs} g</b> de glucides, soit l'équivalent de ~{plan.gels} gels de 25 g (à répartir entre boisson, gels, barres et vrai repas) et ~{plan.bottles} flasques de 500 ml.</p>}
      <ul>{plan.tips.map((t) => <li key={t}>{t}</li>)}</ul>
    </div>
  );
}

function Basics({ state }) {
  const w = Number(state.profile.weight) || 70;
  return (
    <>
      <div className="card glass">
        <b>Au quotidien</b>
        <p className="muted small">Glucides : {Math.round(w * 3)}-{Math.round(w * 5)} g les jours légers, {Math.round(w * 5)}-{Math.round(w * 7)} g les jours d'entraînement, jusqu'à {Math.round(w * 10)} g les très grosses journées.</p>
        <p className="muted small">Protéines : {Math.round(w * 1.4)}-{Math.round(w * 1.8)} g/jour, réparties sur les repas, surtout après les séances.</p>
      </div>
      {SCIENCE_NOTES.map((n) => <div key={n.t} className="card glass"><b>{n.t}</b><p className="muted small">{n.d}</p></div>)}
      <p className="muted small pad">Repères généraux, pas un avis médical. Pour un plan précis (intolérances, perte de poids, ultra), vois un diététicien du sport.</p>
    </>
  );
}

export default function Nutrition({ state, update }) {
  const [tab, setTab] = useState('journal');
  if (!state?.profile) return null;
  return (
    <div className="page">
      <h1 className="page-title">Nutrition</h1>
      <Seg value={tab} onChange={setTab} options={[{ value: 'journal', label: 'Journal' }, { value: 'menus', label: 'Menus' }, { value: 'course', label: 'Course' }, { value: 'reperes', label: 'Repères' }]} />
      {tab === 'journal' && <FoodJournal state={state} update={update} />}
      {tab === 'menus' && <Menus state={state} />}
      {tab === 'course' && <Race state={state} />}
      {tab === 'reperes' && <Basics state={state} />}
    </div>
  );
}
