import CorosLogo from './CorosLogo.jsx';
import { useState } from 'react';
import { DaysForm, GoalForm, goalFormat, goalValid } from './Onboarding.jsx';
import { Field, Icon, Seg, Sheet } from './ui.jsx';
import Avatar, { PhotoCropper, pickFile } from './Avatar.jsx';
import { STRENGTH_LEVELS } from '../data/exercises.js';
import { strengthOf } from '../lib/strength.js';
import { LEVELS, paceZones } from '../data/knowledge.js';
import { DAY_NAMES, FREE_FORMATS, freeFormatOf, today } from '../lib/plan.js';
import OtherSportsForm from './OtherSports.jsx';

const TESTS = [
  { id: 'vma6', label: 'Test 6 min (distance en m)', unit: 'm', help: 'VMA ≈ distance / 100' },
  { id: 'temor', label: 'Montée test (Temor) : chrono', unit: 'min', help: 'Même côte à chaque fois (4-8 km, 400-800 m D+)' },
  { id: 'tgrav', label: 'Boucle Tgrav : chrono', unit: 'min', help: 'Boucle de gazon 300-500 m, 5 ou 10 km' },
];

export default function Profile({ state, update, onReplan, onLogout, onDeletePlan, onSetGoal, onStrava, onStravaOff, onIntervals, links = {}, syncInfo }) {
  const { profile, goal, settings = {}, tests = [] } = state;
  const [edit, setEdit] = useState(null); // 'profil' | 'objectif' | 'jours' | 'connexion'
  const [p, setP] = useState(profile);
  const [g, setG] = useState(goal);
  const [ivl, setIvl] = useState({ key: '', athlete: '' });
  const [confirm, setConfirm] = useState(false);
  const [test, setTest] = useState({ type: 'vma6', value: '', date: today() });
  const [err, setErr] = useState('');
  const [crop, setCrop] = useState(null);
  const vma = (() => { const t = [...tests].reverse().find((x) => x.type === 'vma6'); return t ? Number(t.value) / 100 : Number(profile.vma) || null; })();
  const zones = paceZones(vma);

  const open = (k) => { setP(profile); setG(goal); setErr(''); setEdit(k); };

  return (
    <div className="page">
      {crop && <PhotoCropper url={crop} onCancel={() => setCrop(null)} onDone={(img) => { update({ profile: { ...profile, avatar: img } }); setCrop(null); }} />}
      <div className="profile-head">
        <Avatar src={profile.avatar} name={profile.name} size={96} onClick={async () => { const u = await pickFile(); if (u) setCrop(u); }} />
        <button className="cam" onClick={async () => { const u = await pickFile(); if (u) setCrop(u); }} aria-label="Changer la photo"><Icon name="camera" size={16} /></button>
        {profile.avatar && <button className="link small" onClick={() => setCrop(profile.avatar)}>Ajuster la photo</button>}
        <h1>{profile.name}</h1>
        <span className="muted small">{LEVELS.find((l) => l.id === profile.level)?.label} · muscu {STRENGTH_LEVELS[strengthOf(state).level]}</span>
      </div>

      <div className="pstats">
        {[
          ['run', '#34e2a6', 'Séances', (state.sessions || []).filter((x) => x.done).length],
          ['flag', '#f5b942', 'Courses', (state.sessions || []).filter((x) => x.done && x.code === 'C').length],
          ['cal', '#8fb8ff', 'Semaines', new Set((state.sessions || []).filter((x) => x.done).map((x) => x.week)).size],
          ['bolt', '#d7ff3a', 'VMA', vma ? vma.toFixed(1) : '—'],
          ['heart', '#ef5a6f', 'FC max', Number(profile.hrMax) || (profile.age ? Math.round(208 - 0.7 * Number(profile.age)) : '—')],
          ['sparkle', '#c79bff', 'VO2max', vma ? Math.round(vma * 3.5) : '—'],
        ].map(([ic, col, label, val]) => (
          <div key={label} className="pstat"><span style={{ color: col }}><Icon name={ic} size={22} /></span><small>{label}</small><b>{val}</b></div>
        ))}
      </div>
      {!vma && <p className="muted small pad">Fais le test de 6 min (plus bas) pour avoir ta VMA et ton VO2max estimé.</p>}

      <div className="card glass list">
        <button className="list-row" onClick={() => open('profil')}><span>Profil</span><span className="muted">{profile.weight} kg · {profile.height} cm · {LEVELS.find((l) => l.id === profile.level)?.label}</span></button>
        <button className="list-row" onClick={() => (goal ? open('objectif') : onSetGoal())}><span>Objectif</span><span className="muted">{goal ? `${goal.name} · ${goal.targetSec ? `${goal.distance} km en ${goal.target}` : `${goal.distance} km`}` : 'Entraînement libre'}</span></button>
        <button className="list-row" onClick={() => open('jours')}><span>Jours d'entraînement</span><span className="muted">{profile.days.length} jours</span></button>
        <button className="list-row" onClick={() => open('sports')}><span>Autres sports</span><span className="muted">{(profile.otherSports || []).length ? profile.otherSports.map((x) => `${x.name} (${DAY_NAMES[x.day].slice(0, 3).toLowerCase()}.)`).join(', ') : 'Ajouter (foot, vélo…)'}</span></button>
      </div>

      <div className="section-title">Apparence</div>
      <div className="card glass list">
        <button className="list-row" onClick={() => update({ theme: state.theme === 'noel' ? null : 'noel' })}>
          <span>🎄 Thème de Noël <span className="muted small">neige, guirlande, couleurs</span></span>
          <span className={`switch ${state.theme === 'noel' ? 'on' : ''}`}><i /></span>
        </button>
      </div>

      <div className="section-title">Connexions</div>
      <div className="card glass list">
        <button className="list-row" onClick={() => open('connexion')}><span>Serveur Lumio</span><span className="muted">✅ {settings.userName}</span></button>
        <button className="list-row" onClick={() => open('coros')}><span className="row-gap"><CorosLogo size={26} /> COROS <span className="muted small">via intervals.icu</span></span><span className="muted">{links.intervals ? '✅ Connecté' : 'À connecter'}</span></button>
        <button className="list-row" onClick={() => open('strava')}><span>Strava</span><span className="muted">{links.strava ? '✅ Connecté' : 'À connecter'}</span></button>
      </div>
      {syncInfo && <p className="muted small pad">{syncInfo}</p>}

      <div className="section-title">Tests et allures</div>
      <div className="card glass">
        <Field label="Nouveau test">
          <select value={test.type} onChange={(e) => setTest({ ...test, type: e.target.value })}>{TESTS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select>
        </Field>
        <div className="row2">
          <Field label={TESTS.find((t) => t.id === test.type).unit === 'm' ? 'Distance (m)' : 'Chrono (min)'} hint={TESTS.find((t) => t.id === test.type).help}><input inputMode="decimal" value={test.value} onChange={(e) => setTest({ ...test, value: e.target.value })} /></Field>
          <Field label="Date"><input type="date" value={test.date} onChange={(e) => setTest({ ...test, date: e.target.value })} /></Field>
        </div>
        <button className="btn" disabled={!test.value} onClick={() => { update({ tests: [...tests, test] }); setTest({ ...test, value: '' }); }}>Enregistrer</button>
        {tests.length > 0 && <ul className="small">{[...tests].reverse().slice(0, 6).map((t, i) => <li key={i}>{t.date} — {TESTS.find((x) => x.id === t.type)?.label.split(':')[0]} : <b>{t.value}</b></li>)}</ul>}
      </div>
      {zones && (
        <div className="card">
          <b>Tes allures (VMA {vma.toFixed(1)} km/h)</b>
          {zones.map((z) => <div key={z.label} className="row-between small"><span>{z.label}</span><span className="muted">{z.pace}</span></div>)}
          <p className="muted small">En côte, oublie l'allure : cours au ressenti (RE).</p>
        </div>
      )}

      <div className="section-title">Mon plan</div>
      <div className="card glass">
        {!confirm ? (
          <button className="btn danger wide" onClick={() => setConfirm(true)}><Icon name="trash" /> Supprimer mon plan</button>
        ) : (
          <>
            <p>Supprimer ton plan et ton objectif ? Ton profil est gardé, tu en recrées un tout de suite.</p>
            <div className="row-btns"><button className="btn" onClick={() => setConfirm(false)}>Annuler</button><button className="btn danger" onClick={onDeletePlan}>Supprimer</button></div>
          </>
        )}
      </div>

      <Sheet open={edit === 'profil'} onClose={() => setEdit(null)} title="Profil" full>
        <div className="card">
          <div className="row2">
            <Field label="Poids (kg)"><input inputMode="decimal" value={p.weight} onChange={(e) => setP({ ...p, weight: e.target.value })} /></Field>
            <Field label="Taille (cm)"><input inputMode="numeric" value={p.height} onChange={(e) => setP({ ...p, height: e.target.value })} /></Field>
          </div>
          <div className="row2">
            <Field label="Kettlebell (kg)"><input inputMode="numeric" value={p.kb} onChange={(e) => setP({ ...p, kb: e.target.value })} /></Field>
            <Field label="FC max"><input inputMode="numeric" value={p.hrMax || ''} placeholder="auto" onChange={(e) => setP({ ...p, hrMax: e.target.value })} /></Field>
          </div>
          <Field label="Niveau"><Seg value={p.level} onChange={(v) => setP({ ...p, level: v })} options={LEVELS.map((l) => ({ value: l.id, label: l.label }))} /></Field>
          <Field label="Entretien (sans course)" hint="Hors préparation, tu suis les semaines Développement / Régénération de ce plan du livre.">
            <Seg value={freeFormatOf(p)} onChange={(v) => setP({ ...p, freeFormat: v })} options={Object.entries(FREE_FORMATS).map(([value, label]) => ({ value, label }))} />
          </Field>
          <Field label="Priorité (sans course)" hint="Muscu kettlebell : la course suit le livre avec une seule séance intense par semaine, et 3 séances kettlebell complètes (2 en semaine de régénération).">
            <Seg value={p.freeFocus || ''} onChange={(v) => setP({ ...p, freeFocus: v || null, freeUntil: v ? p.freeUntil || '2027-01-04' : p.freeUntil })} options={[{ value: '', label: 'Entretien' }, { value: 'muscu', label: 'Muscu kettlebell' }]} />
          </Field>
          {p.freeFocus === 'muscu' && <Field label="Jusqu’au"><input type="date" value={p.freeUntil || ''} min={today()} onChange={(e) => setP({ ...p, freeUntil: e.target.value })} /></Field>}
        </div>
        <button className="btn primary big" onClick={() => { setEdit(null); onReplan(p, goal); }}>Enregistrer et recalculer le plan</button>
      </Sheet>

      <Sheet open={edit === 'objectif'} onClose={() => setEdit(null)} title="Objectif" full>
        <GoalForm goal={g || {}} setGoal={setG} vma={vma} />
        <p className="muted small pad">Les séances déjà faites sont gardées, le reste est recalculé.</p>
        <button className="btn primary big" disabled={!g || !goalValid(g)} onClick={() => { setEdit(null); onReplan(profile, { ...g, format: goalFormat(g) }); }}>Recalculer mon plan</button>
      </Sheet>

      <Sheet open={edit === 'jours'} onClose={() => setEdit(null)} title="Jours d'entraînement" full>
        <DaysForm p={p} set={setP} />
        <button className="btn primary big" disabled={p.days.length < 3 || !p.days.includes(p.longDay)} onClick={() => { setEdit(null); onReplan(p, goal); }}>Recalculer mon plan</button>
      </Sheet>

      <Sheet open={edit === 'sports'} onClose={() => setEdit(null)} title="Autres sports" full>
        <OtherSportsForm list={p.otherSports || []} setList={(l) => setP({ ...p, otherSports: l })} />
        <button className="btn primary big" onClick={() => { setEdit(null); onReplan(p, goal); }}>Enregistrer et recalculer le plan</button>
      </Sheet>

      <Sheet open={edit === 'connexion'} onClose={() => setEdit(null)} title="Serveur Lumio" full>
        <div className="card glass">
          <p>Connecté en tant que <b>{settings.userName}</b> sur {settings.serverUrl}.</p>
          <p className="muted small">Ton plan est sauvegardé sur le serveur Lumio et se recharge sur tous tes appareils.</p>
          <button className="btn" onClick={() => { setEdit(null); onLogout(); }}><Icon name="logout" /> Se déconnecter</button>
        </div>
      </Sheet>

      <Sheet open={edit === 'strava'} onClose={() => setEdit(null)} title="Strava" full>
        <div className="card glass">
          <p>Strava sert à voir tes sorties et celles de ton frère (avec le parcours) dans l'onglet Activités.</p>
          {links.strava ? (
            <button className="btn" onClick={() => { onStravaOff(); setEdit(null); }}>Déconnecter Strava</button>
          ) : links.stravaAvailable === false ? (
            <p className="warn">Strava n'est pas encore activé sur le serveur Lumio (clés STRAVA_CLIENT_ID et STRAVA_CLIENT_SECRET à ajouter).</p>
          ) : (
            <button className="btn primary big" onClick={() => { onStrava(); setEdit(null); }}>Connecter Strava</button>
          )}
          <p className="muted small">Après l'autorisation dans Safari, reviens dans l'appli : la connexion apparaît au retour.</p>
        </div>
      </Sheet>

      <Sheet open={edit === 'coros'} onClose={() => setEdit(null)} title="COROS" full>
        <div className="card">
          <ol className="small">
            <li>Crée un compte gratuit sur intervals.icu.</li>
            <li>Dans intervals.icu : Settings &gt; Connections &gt; COROS, et autorise l'envoi des séances.</li>
            <li>Settings &gt; Developer Settings : copie ta clé API et ton identifiant d'athlète (i12345).</li>
            <li>Colle-les ici. Les séances envoyées arrivent dans le calendrier COROS (environ 7 jours à l'avance), puis sur la montre à la synchro.</li>
          </ol>
          <Field label="Clé API intervals.icu"><input value={ivl.key} onChange={(e) => setIvl({ ...ivl, key: e.target.value })} autoCapitalize="none" placeholder={links.intervals ? '•••••• (déjà enregistrée)' : ''} /></Field>
          <Field label="Identifiant d'athlète"><input value={ivl.athlete} onChange={(e) => setIvl({ ...ivl, athlete: e.target.value })} autoCapitalize="none" placeholder="i12345" /></Field>
          {err && <div className="warn">{err}</div>}
          <p className="muted small">La clé est gardée sur ton serveur Lumio, jamais partagée avec ton frère. Elle sert aussi à récupérer tes activités COROS pour l'analyse.</p>
          <button className="btn primary big" disabled={!ivl.key} onClick={async () => { try { await onIntervals(ivl.key, ivl.athlete); setEdit(null); } catch (e) { setErr(e.message); } }}>Enregistrer</button>
          {links.intervals && <button className="btn ghost" onClick={async () => { await onIntervals('', ''); setEdit(null); }}>Retirer la clé</button>}
        </div>
      </Sheet>
    </div>
  );
}
