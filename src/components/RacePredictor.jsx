import { useEffect, useMemo, useState } from 'react';
import { Field, Icon, Seg } from './ui.jsx';
import { climbOf, parseGpx, synthProfile } from '../lib/gpx.js';
import { buildStrategy, defaultStopMin, fmtClock, fmtDur, fmtPace, predictHours } from '../lib/strategy.js';
import { raceHours } from '../data/knowledge.js';
import { vmaOf } from '../lib/explain.js';
import { parse, daysBetween, today } from '../lib/plan.js';

const toHM = (min) => `${Math.floor(min / 60)}:${String(Math.round(min % 60)).padStart(2, '0')}`;
const fromHM = (s) => { const [h, m] = String(s).split(/[:h]/).map(Number); return (h || 0) * 60 + (m || 0); };

function pickGpx() {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.onchange = () => {
      const f = input.files?.[0];
      if (!f) return resolve(null);
      const r = new FileReader();
      r.onload = () => { try { resolve(parseGpx(String(r.result))); } catch (e) { reject(e); } };
      r.onerror = () => reject(new Error('Lecture du fichier impossible'));
      r.readAsText(f);
    };
    input.click();
  });
}

// Barres façon « stratégie » : au-dessus = plus rapide que l'allure moyenne, en dessous = plus lent (montées)
function PaceBars({ st }) {
  const rows = st.kmRows;
  const W = 340, H = 92, mid = 40;
  const bw = W / rows.length;
  return (
    <svg className="pace-bars" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
      <line x1="0" x2={W} y1={mid} y2={mid} stroke="rgba(255,255,255,.12)" />
      {rows.map((r, i) => {
        const v = Math.max(-1, Math.min(0.6, (st.avgPace - r.pace) / st.avgPace));
        const h = v >= 0 ? v * (mid - 4) / 0.6 : -v * (H - mid - 4);
        const col = r.pace <= st.avgPace * 0.95 ? '#34e2a6' : r.pace <= st.avgPace * 1.25 ? '#f5b942' : '#ef5a6f';
        return <rect key={i} x={i * bw + bw * 0.12} width={Math.max(0.8, bw * 0.76)} y={v >= 0 ? mid - Math.max(2, h) : mid} height={Math.max(2, h)} rx={Math.min(2, bw / 3)} fill={col} />;
      })}
    </svg>
  );
}

function Profile({ prof, st }) {
  const W = 340, H = 110;
  const e = prof.ele;
  const lo = Math.min(...e), hi = Math.max(...e);
  const y = (v) => H - 14 - ((v - lo) / Math.max(1, hi - lo)) * (H - 30);
  const x = (i) => (i / (e.length - 1)) * W;
  const stepPts = Math.max(1, Math.floor(e.length / 400));
  let d = `M0 ${H}`;
  for (let i = 0; i < e.length; i += stepPts) d += ` L${x(i).toFixed(1)} ${y(e[i]).toFixed(1)}`;
  d += ` L${W} ${y(e[e.length - 1])} L${W} ${H} Z`;
  return (
    <svg className="race-profile" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
      <defs><linearGradient id="rpg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#34e2a6" stopOpacity=".55" /><stop offset="1" stopColor="#34e2a6" stopOpacity="0" /></linearGradient></defs>
      <path d={d} fill="url(#rpg)" stroke="#34e2a6" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
      {st.segs.slice(1, -1).map((s) => <line key={s.km} x1={x(s.idx)} x2={x(s.idx)} y1="8" y2={H} stroke="rgba(255,255,255,.35)" strokeDasharray="2 3" vectorEffect="non-scaling-stroke" />)}
      <text x="2" y="10" fontSize="9" fill="rgba(255,255,255,.55)">{hi} m</text>
      <text x="2" y={H - 2} fontSize="9" fill="rgba(255,255,255,.55)">{lo} m</text>
    </svg>
  );
}

export default function RacePredictor({ state, update }) {
  const { profile, goal } = state;
  const saved = state.race || {};
  const base = {
    name: goal?.name || '', km: goal?.distance || '', dplus: goal?.dplus || '', date: goal?.date || '',
    targetMin: null, start: '07:00', temp: 15, descent: 'moyen', stopMin: null, checkpoints: [], gpx: null,
  };
  const [r, setR] = useState({ ...base, ...saved });
  const [err, setErr] = useState('');
  const [showKm, setShowKm] = useState(false);
  const [cp, setCp] = useState({ km: '', name: '' });
  const [weather, setWeather] = useState(null);
  const set = (patch) => setR((x) => ({ ...x, ...patch }));

  // Sauvegarde (debounce) dans l'état → serveur Lumio
  useEffect(() => {
    if (JSON.stringify(r) === JSON.stringify(saved)) return undefined;
    const t = setTimeout(() => update({ race: r }), 800);
    return () => clearTimeout(t);
  }, [r]);

  const prof = useMemo(() => (r.gpx?.ele?.length > 2 ? r.gpx : (Number(r.km) > 0 ? synthProfile(r.km, r.dplus) : null)), [r.gpx, r.km, r.dplus]);
  const vma = vmaOf(state);
  const climbUp = useMemo(() => (prof ? (r.gpx ? climbOf(prof.ele).up : Number(r.dplus) || 0) : 0), [prof]);
  const predH = prof ? predictHours({ km: prof.km, dplus: climbUp, vma, level: profile.level, fallback: raceHours({ distance: prof.km, dplus: climbUp }, profile.level) }) : null;
  const target = r.targetMin || (predH ? Math.round((predH * 60) / 15) * 15 : null);
  const stops = r.stopMin ?? (predH ? defaultStopMin(target / 60, r.checkpoints.length) : 0);

  const st = useMemo(() => (prof && target ? buildStrategy({ prof, targetMin: target, start: r.start, checkpoints: r.checkpoints, stopMin: stops, descent: r.descent, level: profile.level, temp: r.temp, weight: profile.weight }) : null),
    [prof, target, r.start, r.checkpoints, stops, r.descent, r.temp, profile.level, profile.weight]);

  // Météo du jour J (si la course est dans moins de 15 jours et que le GPX donne la position)
  useEffect(() => {
    if (!r.gpx?.start || !r.date) return;
    const days = daysBetween(today(), r.date);
    if (days < 0 || days > 15) return;
    const [lat, lon] = r.gpx.start;
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&start_date=${r.date}&end_date=${r.date}`)
      .then((x) => x.json()).then((j) => {
        const d = j.daily;
        if (d?.temperature_2m_max?.length) setWeather({ max: Math.round(d.temperature_2m_max[0]), min: Math.round(d.temperature_2m_min[0]), rain: d.precipitation_probability_max?.[0] });
      }).catch(() => {});
  }, [r.gpx?.start, r.date]);

  const importGpx = async () => {
    setErr('');
    try {
      const g = await pickGpx();
      if (!g) return;
      set({ gpx: g, km: String(g.km), name: r.name || g.name || '', checkpoints: g.waypoints.length ? g.waypoints : r.checkpoints });
    } catch (e) { setErr(e.message); }
  };
  const addCp = () => {
    const km = Number(String(cp.km).replace(',', '.'));
    if (!km || !cp.name.trim()) return;
    set({ checkpoints: [...r.checkpoints.filter((c) => Math.abs(c.km - km) > 0.05), { km, name: cp.name.trim() }].sort((a, b) => a.km - b.km) });
    setCp({ km: '', name: '' });
  };

  const verdict = predH && target ? (target < predH * 60 * 0.92 ? ['ambitieux', 'Objectif ambitieux : il faudra une très bonne journée.'] : target > predH * 60 * 1.1 ? ['confort', 'Objectif confortable : tu as de la marge.'] : ['ok', 'Objectif réaliste par rapport à ton niveau actuel.']) : null;

  return (
    <div className="page race-page">
      <div className="rp-hero">
        <div className="rp-tabs"><span>TRAIL</span><i /><span>ULTRA-TRAIL</span><i /><span>STRATÉGIE</span></div>
        <h1 className="rp-title">Prends le contrôle de ta course</h1>
        <p className="muted">Ta stratégie kilomètre par kilomètre : allures, nutrition et hydratation, adaptées à ton profil, au parcours et à la météo du jour J.</p>
      </div>

      <div className="card glass">
        <Field label="Course"><input value={r.name} placeholder="MaXi-Race" onChange={(e) => set({ name: e.target.value })} /></Field>
        <div className="row2">
          <Field label="Distance (km)"><input inputMode="decimal" value={r.km} disabled={!!r.gpx} onChange={(e) => set({ km: e.target.value })} /></Field>
          <Field label="D+ (m)"><input inputMode="numeric" value={r.gpx ? climbUp : r.dplus} disabled={!!r.gpx} onChange={(e) => set({ dplus: e.target.value })} /></Field>
        </div>
        <Field label="Date"><input type="date" value={r.date} onChange={(e) => set({ date: e.target.value })} /></Field>
        <div className="rp-gpx">
          {r.gpx ? (
            <><span className="tag soft"><Icon name="mountain" size={14} /> GPX · {r.gpx.km} km · {r.gpx.waypoints?.length || 0} points</span><button className="link" onClick={() => set({ gpx: null })}>Retirer</button></>
          ) : (
            <p className="muted small">Sans GPX, le profil est approximatif. Télécharge la trace sur le site de la course puis importe-la ici pour une stratégie précise (montées, descentes, ravitos).</p>
          )}
          <button className="btn glass-btn wide" onClick={importGpx}><Icon name="plus" /> {r.gpx ? 'Remplacer le GPX' : 'Importer le GPX de la course'}</button>
        </div>
        {err && <div className="warn">{err}</div>}
      </div>

      {prof && (
        <div className="card glass">
          <div className="row-between"><b>Objectif de temps</b>{predH && <span className="muted small">Ton estimation : <b>{fmtDur(predH * 3600)}</b></span>}</div>
          <div className="rp-time">
            <button className="icon-btn" onClick={() => set({ targetMin: Math.max(30, target - 15) })} aria-label="Moins 15 minutes">−</button>
            <input className="rp-time-in" value={toHM(target)} onChange={(e) => { const v = fromHM(e.target.value); if (v > 0) set({ targetMin: v }); }} inputMode="numeric" />
            <button className="icon-btn" onClick={() => set({ targetMin: target + 15 })} aria-label="Plus 15 minutes">+</button>
          </div>
          {verdict && <p className={`small rp-verdict ${verdict[0]}`}>{verdict[1]}{!vma ? ' (fais le test VMA pour une estimation plus fine)' : ''}</p>}
          {r.targetMin && predH ? <button className="link small" onClick={() => set({ targetMin: null })}>Revenir à mon estimation</button> : null}
          <div className="row2">
            <Field label="Départ"><input type="time" value={r.start} onChange={(e) => set({ start: e.target.value })} /></Field>
            <Field label={`Ravitos (arrêts) : ${stops} min`}><input type="range" min="0" max={Math.max(60, stops * 2)} step="1" value={stops} onChange={(e) => set({ stopMin: Number(e.target.value) })} /></Field>
          </div>
          <Field label={`Température prévue : ${r.temp} °C`}><input type="range" min="-5" max="38" value={r.temp} onChange={(e) => set({ temp: Number(e.target.value) })} /></Field>
          {weather && <p className="small">☁️ Prévision le jour J : {weather.min}° / {weather.max}°{weather.rain != null ? ` · pluie ${weather.rain} %` : ''} <button className="link small" onClick={() => set({ temp: Math.round((weather.min + weather.max) / 2) })}>Utiliser</button></p>}
          <Field label="En descente, tu es…"><Seg value={r.descent} onChange={(v) => set({ descent: v })} options={[{ value: 'alaise', label: 'À l’aise' }, { value: 'moyen', label: 'Moyen' }, { value: 'prudent', label: 'Prudent' }]} /></Field>
        </div>
      )}

      {st && (
        <>
          <div className="rp-card">
            <div className="row-between">
              <span className="rp-eyebrow">{st.hours > 6 ? 'Ultra-trail' : 'Trail'}{r.date ? ` · ${parse(r.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}` : ''}</span>
              <span className="rp-goal">Objectif {fmtDur(target * 60, true)}</span>
            </div>
            <h2>{r.name || 'Ma course'}</h2>
            <p className="muted small">{st.km.toFixed(1)} km · {st.up} m D+ · {st.down} m D-{prof.synthetic ? ' · profil approximatif' : ''}</p>
            <PaceBars st={st} />
            <div className="rp-rows">
              {st.segs.slice(1).map((s) => (
                <div key={`${s.km}-${s.name}`} className={`rp-row ${s.name === 'Arrivée' ? 'end' : ''}`}>
                  <span className="rp-km">{s.km.toFixed(1)}</span>
                  <span className="rp-name">{s.name}<small>{fmtDur(s.arrive)} de course</small></span>
                  <b className="rp-clock">{fmtClock(s.clock)}</b>
                </div>
              ))}
            </div>
          </div>

          <div className="rp-section"><h3>Ton allure, kilomètre par kilomètre</h3></div>
          <div className="card glass">
            <Profile prof={prof} st={st} />
            <div className="rp-key">
              <div><b>{fmtPace(st.flatPace)}</b><span>allure plat (début)</span></div>
              <div><b>{fmtPace(st.avgPace)}</b><span>allure moyenne</span></div>
              <div><b>+{Math.round(st.fade * 100)} %</b><span>baisse prévue en fin</span></div>
            </div>
            <table className="rp-bands">
              <tbody>{st.bands.map((b) => <tr key={b.label}><td>{b.label}</td><td><b>{fmtPace(b.pace)}</b>/km</td><td className="muted">{b.vert ? `${b.vert} m/h` : b.pace > 720 ? 'marche' : ''}</td></tr>)}</tbody>
            </table>
            <p className="muted small">Allures au milieu de course. Au-delà de ~15 % de pente, marche active (mains sur les cuisses, bâtons) : l’allure ne veut plus rien dire, suis la vitesse ascensionnelle. Pars au plus lent de la fourchette sur le premier quart.</p>
            <button className="btn ghost wide" onClick={() => setShowKm(!showKm)}><Icon name="list" /> {showKm ? 'Masquer' : 'Voir'} le détail km par km</button>
            {showKm && (
              <table className="reps rp-km-table">
                <thead><tr><th>km</th><th>D+/D-</th><th>Allure</th><th>Passage</th></tr></thead>
                <tbody>{st.kmRows.map((k) => (
                  <tr key={k.km}><td>{k.km.toFixed(k.dist < 1 ? 1 : 0)}</td><td className="muted">{k.up ? `+${k.up}` : ''}{k.down ? ` -${k.down}` : ''}</td>
                    <td className={k.pace > st.avgPace * 1.25 ? 'warn' : k.pace < st.avgPace * 0.95 ? 'good' : ''}>{fmtPace(k.pace)}</td><td>{fmtClock(fromHM(r.start) * 60 + k.cum)}</td></tr>
                ))}</tbody>
              </table>
            )}
          </div>

          <div className="rp-section"><h3>Ta nutrition et ton hydratation</h3></div>
          <div className="card glass">
            <div className="rp-key">
              <div><b>{st.needs.carbs} g</b><span>glucides / h</span></div>
              <div><b>{st.needs.water} ml</b><span>eau / h</span></div>
              <div><b>{st.needs.sodium} mg</b><span>sodium / h</span></div>
            </div>
            <p className="small">Sur toute la course : <b>{st.totals.carbs} g</b> de glucides, <b>{st.totals.water} L</b> d’eau, <b>{st.totals.sodium} mg</b> de sodium.</p>
            <p className="muted small">Mange et bois toutes les 20 min dès le départ. Au-delà de 60 g/h, mélange glucose + fructose (boisson + gels). {st.hours > 6 ? 'Alterne sucré et salé, prends du vrai repas aux gros ravitos (soupe, pâtes, pain, fromage).' : ''}</p>
          </div>
          {st.segs.slice(1).map((s, i) => (
            <div key={`leg-${s.km}`} className="card glass rp-leg">
              <div className="row-between"><b>{st.segs[i].name} → {s.name}</b><span className="muted small">{fmtDur(s.leg.sec)}</span></div>
              <p className="muted small">{s.leg.km} km · +{s.leg.up} m / -{s.leg.down} m</p>
              <div className="rp-need">
                <span>🍯 <b>{s.leg.carbs} g</b> glucides ≈ {s.leg.gels} gels / barres</span>
                <span>💧 <b>{(s.leg.water / 1000).toFixed(1)} L</b> · {s.leg.flasks} flasque{s.leg.flasks > 1 ? 's' : ''} de 500 ml</span>
                <span>🧂 <b>{s.leg.sodium} mg</b> sodium</span>
              </div>
              {s.leg.flasks > 3 && <p className="small warn-txt">Plus de 1,5 L sur ce tronçon : repère les points d’eau ou prends une poche à eau.</p>}
            </div>
          ))}

          <div className="rp-section"><h3>Tes ravitos et points de passage</h3></div>
          <div className="card glass">
            {r.checkpoints.map((c) => (
              <div key={`${c.km}-${c.name}`} className="row-between cp-row"><span><b>{c.km} km</b> · {c.name}</span><button className="link" onClick={() => set({ checkpoints: r.checkpoints.filter((x) => x !== c) })} aria-label="Retirer"><Icon name="close" size={18} /></button></div>
            ))}
            {!r.checkpoints.length && <p className="muted small">Ajoute les ravitos (km et nom) pour avoir tes temps de passage et la nutrition par tronçon.</p>}
            <div className="cp-add">
              <input inputMode="decimal" placeholder="km" value={cp.km} onChange={(e) => setCp({ ...cp, km: e.target.value })} />
              <input placeholder="Nom du ravito" value={cp.name} onChange={(e) => setCp({ ...cp, name: e.target.value })} />
              <button className="icon-btn" onClick={addCp} aria-label="Ajouter"><Icon name="plus" /></button>
            </div>
          </div>
          <p className="muted small pad">Estimation : allure calculée selon la pente (coût énergétique de la course en côte), ta façon de descendre, la fatigue sur la durée et les arrêts. Vérifie les barrières horaires sur le site de la course.</p>
        </>
      )}
    </div>
  );
}
