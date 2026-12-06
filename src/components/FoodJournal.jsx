// Journal alimentaire : je note ce que je mange, l'appli compare avec mes besoins du jour.
import { useMemo, useState } from 'react';
import { Field, Icon, Seg, Sheet } from './ui.jsx';
import { FOOD_CATS, macrosFor, searchFoods } from '../data/foods.js';
import { ACTIVITIES, FOOD_GOALS, MEALS, advice, dayTargets, sumItems } from '../lib/foodTargets.js';
import { addDays, parse, today } from '../lib/plan.js';

const uid = () => Math.random().toString(36).slice(2, 9);

function Bar({ label, val, max, unit, color }) {
  const pct = max ? Math.min(100, (val / max) * 100) : 0;
  return (
    <div className="fj-bar">
      <div className="row-between small"><span>{label}</span><span><b>{Math.round(val)}</b><span className="muted"> / {max} {unit}</span></span></div>
      <div className="fj-track"><i style={{ width: `${pct}%`, background: val > max * 1.1 ? '#ff8f6b' : color }} /></div>
    </div>
  );
}

function AddFood({ custom, recent, onAdd, onCustom, onClose, meal }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState(null);
  const [pick, setPick] = useState(null);
  const [qty, setQty] = useState('');
  const [unit, setUnit] = useState('portion');
  const [creating, setCreating] = useState(null);
  const list = useMemo(() => {
    let l = searchFoods(q, custom);
    if (cat) l = l.filter((x) => x.cat === cat);
    return l.slice(0, 60);
  }, [q, cat, custom]);
  const recentFoods = recent.map((id) => [...custom, ...searchFoods('', [])].find((x) => x.id === id)).filter(Boolean).slice(0, 8);
  const grams = pick ? (unit === 'portion' ? (Number(qty) || 1) * pick.portion : Number(qty) || 0) : 0;
  const m = pick ? macrosFor(pick, grams) : null;

  if (creating) {
    const c = creating;
    const ok = c.name && Number(c.kcal) >= 0 && c.kcal !== '';
    return (
      <Sheet open onClose={() => setCreating(null)} title="Nouvel aliment" full>
        <div className="card glass">
          <Field label="Nom"><input value={c.name} onChange={(e) => setCreating({ ...c, name: e.target.value })} placeholder="Ma recette de granola" /></Field>
          <p className="muted small">Valeurs pour 100 g (sur l'étiquette : « pour 100 g »).</p>
          <div className="row2">
            <Field label="Kcal"><input inputMode="decimal" value={c.kcal} onChange={(e) => setCreating({ ...c, kcal: e.target.value })} /></Field>
            <Field label="Protéines (g)"><input inputMode="decimal" value={c.p} onChange={(e) => setCreating({ ...c, p: e.target.value })} /></Field>
          </div>
          <div className="row2">
            <Field label="Glucides (g)"><input inputMode="decimal" value={c.c} onChange={(e) => setCreating({ ...c, c: e.target.value })} /></Field>
            <Field label="Lipides (g)"><input inputMode="decimal" value={c.f} onChange={(e) => setCreating({ ...c, f: e.target.value })} /></Field>
          </div>
          <div className="row2">
            <Field label="Portion (g)"><input inputMode="numeric" value={c.portion} onChange={(e) => setCreating({ ...c, portion: e.target.value })} /></Field>
            <Field label="Nom de la portion"><input value={c.portionLabel} onChange={(e) => setCreating({ ...c, portionLabel: e.target.value })} placeholder="1 bol" /></Field>
          </div>
        </div>
        <button className="btn primary big" disabled={!ok} onClick={() => {
          const food = { id: `perso-${uid()}`, name: c.name, kcal: Number(c.kcal) || 0, p: Number(c.p) || 0, c: Number(c.c) || 0, f: Number(c.f) || 0, portion: Number(c.portion) || 100, portionLabel: c.portionLabel || `${Number(c.portion) || 100} g`, cat: 'Mes aliments' };
          onCustom(food);
          setCreating(null);
          setPick(food);
          setQty('1');
          setUnit('portion');
        }}>Créer l'aliment</button>
      </Sheet>
    );
  }

  return (
    <Sheet open onClose={onClose} title={`Ajouter · ${meal}`} full>
      {!pick ? (
        <>
          <div className="card glass fj-search"><Icon name="search" size={18} /><input autoFocus placeholder="Chercher un aliment (riz, skyr, banane…)" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          {!q && recentFoods.length > 0 && (
            <>
              <div className="section-title">Récents</div>
              <div className="chips">{recentFoods.map((f) => <button key={f.id} className="chip" onClick={() => { setPick(f); setQty('1'); setUnit('portion'); }}>{f.name}</button>)}</div>
            </>
          )}
          <div className="chips">
            <button className={`chip ${!cat ? 'on' : ''}`} onClick={() => setCat(null)}>Tout</button>
            {[...(custom.length ? ['Mes aliments'] : []), ...FOOD_CATS].map((c) => <button key={c} className={`chip ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>{c}</button>)}
          </div>
          <div className="card glass list">
            {list.map((f) => (
              <button key={f.id} className="list-row" onClick={() => { setPick(f); setQty('1'); setUnit('portion'); }}>
                <span>{f.name}<span className="muted small"> · {f.portionLabel}</span></span>
                <span className="muted small">{Math.round((f.kcal * f.portion) / 100)} kcal</span>
              </button>
            ))}
            {!list.length && <p className="muted small">Rien trouvé.</p>}
          </div>
          <button className="btn glass-btn wide" onClick={() => setCreating({ name: q, kcal: '', p: '', c: '', f: '', portion: '100', portionLabel: '' })}><Icon name="plus" /> Créer un aliment (étiquette)</button>
        </>
      ) : (
        <>
          <div className="card glass">
            <b>{pick.name}</b>
            <p className="muted small">Pour 100 g : {pick.kcal} kcal · P {pick.p} g · G {pick.c} g · L {pick.f} g</p>
            <Seg value={unit} onChange={(u) => { setUnit(u); setQty(u === 'portion' ? '1' : String(pick.portion)); }} options={[{ value: 'portion', label: `Portion (${pick.portionLabel})` }, { value: 'g', label: 'Grammes' }]} />
            <Field label={unit === 'portion' ? 'Nombre de portions' : 'Quantité (g ou ml)'}>
              <div className="qty">
                {unit === 'portion' && <button className="round" onClick={() => setQty(String(Math.max(0.5, (Number(qty) || 1) - 0.5)))}>−</button>}
                <input inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value.replace(',', '.'))} />
                {unit === 'portion' && <button className="round" onClick={() => setQty(String((Number(qty) || 0) + 0.5))}>+</button>}
              </div>
            </Field>
            {m && <p className="fj-preview"><b>{m.kcal} kcal</b> · P {m.p} g · G {m.c} g · L {m.f} g <span className="muted small">({Math.round(grams)} g)</span></p>}
          </div>
          <div className="row-btns">
            <button className="btn" onClick={() => setPick(null)}>Retour</button>
            <button className="btn primary" disabled={!grams} onClick={() => onAdd({ id: uid(), foodId: pick.id, name: pick.name, g: Math.round(grams), ...m })}>Ajouter</button>
          </div>
        </>
      )}
    </Sheet>
  );
}

export default function FoodJournal({ state, update }) {
  const food = state.food || {};
  const settings = food.settings || { goal: 'maintien', activity: 'assis' };
  const [date, setDate] = useState(today());
  const [adding, setAdding] = useState(null);
  const [setup, setSetup] = useState(!food.settings);
  const items = (food.log || {})[date] || [];
  const sessions = (state.sessions || []).filter((s) => s.date === date);
  const tgt = dayTargets(state.profile, sessions, settings);
  const tot = sumItems(items);
  const tips = advice(tot, tgt, date === today());

  const save = (patch) => update((st) => ({ food: { ...(st.food || {}), ...patch(st.food || {}) } }));
  const setItems = (fn) => save((f) => ({ log: { ...(f.log || {}), [date]: fn((f.log || {})[date] || []) } }));

  return (
    <>
      <div className="week-nav">
        <button className="icon-btn" onClick={() => setDate(addDays(date, -1))} aria-label="Jour précédent"><Icon name="back" /></button>
        <b>{date === today() ? 'Aujourd’hui' : parse(date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' })}</b>
        <button className="icon-btn" onClick={() => setDate(addDays(date, 1))} aria-label="Jour suivant"><Icon name="next" /></button>
      </div>

      <div className="card glass fj-sum">
        <div className="fj-kcal">
          <div><span className="big-num">{Math.round(tgt.kcal - tot.kcal)}</span><span className="muted small"> kcal restantes</span></div>
          <span className="muted small">{tot.kcal} mangées / {tgt.kcal} visées · {FOOD_GOALS.find((g) => g.value === settings.goal)?.label}</span>
        </div>
        <Bar label="Calories" val={tot.kcal} max={tgt.kcal} unit="kcal" color="#d7ff3a" />
        <Bar label="Protéines" val={tot.p} max={tgt.p} unit="g" color="#8fb8ff" />
        <Bar label="Glucides" val={tot.c} max={tgt.c} unit="g" color="#f5b942" />
        <Bar label="Lipides" val={tot.f} max={tgt.f} unit="g" color="#c79bff" />
        <p className="muted small">Dépense estimée {tgt.tdee} kcal{tgt.sport ? `, dont ${tgt.sport} kcal de sport (${sessions.map((s) => s.title).join(', ')})` : ' (jour sans séance)'}.</p>
      </div>
      {tips.map((t) => <p key={t} className="tip-line">💡 {t}</p>)}

      {MEALS.map((meal) => {
        const list = items.filter((x) => (x.meal || 'Déjeuner') === meal);
        const s = sumItems(list);
        return (
          <div key={meal} className="card glass fj-meal">
            <div className="row-between"><b>{meal}</b><span className="muted small">{s.kcal ? `${s.kcal} kcal` : ''}</span></div>
            {list.map((x) => (
              <div key={x.id} className="fj-item">
                <span>{x.name}<span className="muted small"> · {x.g} g</span></span>
                <span className="muted small">{x.kcal} kcal</span>
                <button className="icon-btn" onClick={() => setItems((l) => l.filter((y) => y.id !== x.id))} aria-label="Retirer"><Icon name="close" size={16} /></button>
              </div>
            ))}
            <button className="link small" onClick={() => setAdding(meal)}><Icon name="plus" size={14} /> Ajouter</button>
          </div>
        );
      })}

      <div className="row-btns">
        <button className="btn glass-btn" onClick={() => {
          const prev = (food.log || {})[addDays(date, -1)] || [];
          if (prev.length) setItems((l) => [...l, ...prev.map((x) => ({ ...x, id: uid() }))]);
        }}>Copier la veille</button>
        <button className="btn glass-btn" onClick={() => setSetup(true)}><Icon name="more" size={16} /> Réglages</button>
      </div>

      {adding && (
        <AddFood
          meal={adding}
          custom={food.custom || []}
          recent={food.recent || []}
          onClose={() => setAdding(null)}
          onCustom={(f) => save((fd) => ({ custom: [...(fd.custom || []), f] }))}
          onAdd={(it) => {
            setItems((l) => [...l, { ...it, meal: adding }]);
            save((fd) => ({ recent: [it.foodId, ...(fd.recent || []).filter((x) => x !== it.foodId)].slice(0, 12) }));
            setAdding(null);
          }}
        />
      )}

      <Sheet open={setup} onClose={() => { if (!food.settings) save(() => ({ settings })); setSetup(false); }} title="Réglages nutrition" full>
        <div className="card glass">
          <Field label="Ton objectif"><Seg value={settings.goal} onChange={(v) => save(() => ({ settings: { ...settings, goal: v } }))} options={FOOD_GOALS.map((g) => ({ value: g.value, label: g.label }))} /></Field>
          <p className="muted small">{FOOD_GOALS.find((g) => g.value === settings.goal)?.desc}</p>
          <Field label="Activité hors sport"><Seg value={settings.activity} onChange={(v) => save(() => ({ settings: { ...settings, activity: v } }))} options={ACTIVITIES.map((a) => ({ value: a.value, label: a.label }))} /></Field>
          <p className="muted small">{ACTIVITIES.find((a) => a.value === settings.activity)?.desc}</p>
        </div>
        <div className="card glass">
          <p className="small">Calcul : métabolisme de base ({tgt.bmr} kcal, d'après ton poids {state.profile.weight || '?'} kg, ta taille {state.profile.height || '?'} cm{state.profile.age ? ` et ton âge ${state.profile.age} ans` : ''}) × activité + dépense de tes séances du jour. Les besoins changent donc chaque jour selon ton planning.</p>
          <p className="muted small">Repères, pas un avis médical. Pour une sèche, vise −0,5 à −1 % du poids par semaine au maximum ; si tu te sens à plat aux séances, remonte un peu les glucides.</p>
        </div>
        <button className="btn primary big" onClick={() => { save(() => ({ settings })); setSetup(false); }}>OK</button>
      </Sheet>
    </>
  );
}
