import { useState } from 'react';
import { DaysForm, GoalForm } from './Onboarding.jsx';
import { Field, Seg, Sheet } from './ui.jsx';
import { LEVELS, paceZones } from '../data/knowledge.js';
import { today } from '../lib/plan.js';

const TESTS = [
  { id: 'vma6', label: 'Test 6 min (distance en m)', unit: 'm', help: 'VMA ≈ distance / 100' },
  { id: 'temor', label: 'Montée test (Temor) : chrono', unit: 'min', help: 'Même côte à chaque fois (4-8 km, 400-800 m D+)' },
  { id: 'tgrav', label: 'Boucle Tgrav : chrono', unit: 'min', help: 'Boucle de gazon 300-500 m, 5 ou 10 km' },
];

export default function Profile({ state, update, onReplan, onLogin, onLogout, syncInfo }) {
  const { profile, goal, settings = {}, tests = [] } = state;
  const [edit, setEdit] = useState(null); // 'profil' | 'objectif' | 'jours' | 'connexion'
  const [p, setP] = useState(profile);
  const [g, setG] = useState(goal);
  const [conn, setConn] = useState({ serverUrl: settings.serverUrl || 'https://lumio.wawanono.lol', jfUrl: settings.jfUrl || 'https://jellyfin.wawanono.lol', user: '', pass: '' });
  const [ivl, setIvl] = useState({ intervalsKey: settings.intervalsKey || '', intervalsAthlete: settings.intervalsAthlete || '0' });
  const [test, setTest] = useState({ type: 'vma6', value: '', date: today() });
  const [err, setErr] = useState('');
  const vma = (() => { const t = [...tests].reverse().find((x) => x.type === 'vma6'); return t ? Number(t.value) / 100 : Number(profile.vma) || null; })();
  const zones = paceZones(vma);

  const open = (k) => { setP(profile); setG(goal); setErr(''); setEdit(k); };

  return (
    <div className="page">
      <h1 className="page-title">{profile.name}</h1>

      <div className="card list">
        <button className="list-row" onClick={() => open('profil')}><span>Profil</span><span className="muted">{profile.weight} kg · {profile.height} cm · {LEVELS.find((l) => l.id === profile.level)?.label}</span></button>
        <button className="list-row" onClick={() => open('objectif')}><span>Objectif</span><span className="muted">{goal.name} · {goal.distance} km</span></button>
        <button className="list-row" onClick={() => open('jours')}><span>Jours d'entraînement</span><span className="muted">{profile.days.length} jours</span></button>
      </div>

      <div className="section-title">Connexions</div>
      <div className="card list">
        <button className="list-row" onClick={() => open('connexion')}><span>Serveur Lumio</span><span className="muted">{settings.token ? `✅ ${settings.userName}` : 'Non connecté'}</span></button>
        <button className="list-row" onClick={() => open('coros')}><span>COROS (via intervals.icu)</span><span className="muted">{settings.intervalsKey ? '✅ Configuré' : 'À configurer'}</span></button>
      </div>
      {syncInfo && <p className="muted small pad">{syncInfo}</p>}

      <div className="section-title">Tests et allures</div>
      <div className="card">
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

      <Sheet open={edit === 'profil'} onClose={() => setEdit(null)} title="Profil" full>
        <div className="card">
          <div className="row2">
            <Field label="Poids (kg)"><input inputMode="decimal" value={p.weight} onChange={(e) => setP({ ...p, weight: e.target.value })} /></Field>
            <Field label="Taille (cm)"><input inputMode="numeric" value={p.height} onChange={(e) => setP({ ...p, height: e.target.value })} /></Field>
          </div>
          <Field label="Kettlebell (kg)"><input inputMode="numeric" value={p.kb} onChange={(e) => setP({ ...p, kb: e.target.value })} /></Field>
          <Field label="Niveau"><Seg value={p.level} onChange={(v) => setP({ ...p, level: v })} options={LEVELS.map((l) => ({ value: l.id, label: l.label }))} /></Field>
        </div>
        <button className="btn primary big" onClick={() => { setEdit(null); onReplan(p, goal); }}>Enregistrer et recalculer le plan</button>
      </Sheet>

      <Sheet open={edit === 'objectif'} onClose={() => setEdit(null)} title="Objectif" full>
        <GoalForm goal={g} setGoal={setG} />
        <p className="muted small pad">Les séances déjà faites sont gardées, le reste est recalculé.</p>
        <button className="btn primary big" onClick={() => { setEdit(null); onReplan(profile, g); }}>Recalculer mon plan</button>
      </Sheet>

      <Sheet open={edit === 'jours'} onClose={() => setEdit(null)} title="Jours d'entraînement" full>
        <DaysForm p={p} set={setP} />
        <button className="btn primary big" disabled={p.days.length < 3 || !p.days.includes(p.longDay)} onClick={() => { setEdit(null); onReplan(p, goal); }}>Recalculer mon plan</button>
      </Sheet>

      <Sheet open={edit === 'connexion'} onClose={() => setEdit(null)} title="Serveur Lumio" full>
        {settings.token ? (
          <div className="card">
            <p>Connecté en tant que <b>{settings.userName}</b>. Ton plan est sauvegardé sur le serveur Lumio et se recharge sur tous tes appareils.</p>
            <button className="btn" onClick={() => { onLogout(); setEdit(null); }}>Se déconnecter</button>
          </div>
        ) : (
          <div className="card">
            <p className="muted small">Même compte que Jellyfin / Lumio.</p>
            <Field label="Adresse du serveur Lumio"><input value={conn.serverUrl} onChange={(e) => setConn({ ...conn, serverUrl: e.target.value })} autoCapitalize="none" /></Field>
            <Field label="Adresse Jellyfin"><input value={conn.jfUrl} onChange={(e) => setConn({ ...conn, jfUrl: e.target.value })} autoCapitalize="none" /></Field>
            <Field label="Utilisateur"><input value={conn.user} onChange={(e) => setConn({ ...conn, user: e.target.value })} autoCapitalize="none" /></Field>
            <Field label="Mot de passe"><input type="password" value={conn.pass} onChange={(e) => setConn({ ...conn, pass: e.target.value })} /></Field>
            {err && <div className="warn">{err}</div>}
            <button className="btn primary big" onClick={async () => { try { await onLogin(conn); setEdit(null); } catch (e) { setErr(e.message); } }}>Se connecter</button>
          </div>
        )}
      </Sheet>

      <Sheet open={edit === 'coros'} onClose={() => setEdit(null)} title="COROS" full>
        <div className="card">
          <ol className="small">
            <li>Crée un compte gratuit sur intervals.icu.</li>
            <li>Dans intervals.icu : Settings &gt; Connections &gt; COROS, et autorise l'envoi des séances.</li>
            <li>Settings &gt; Developer Settings : copie ta clé API et ton identifiant d'athlète (i12345).</li>
            <li>Colle-les ici. Les séances envoyées arrivent dans le calendrier COROS (environ 7 jours à l'avance), puis sur la montre à la synchro.</li>
          </ol>
          <Field label="Clé API intervals.icu"><input value={ivl.intervalsKey} onChange={(e) => setIvl({ ...ivl, intervalsKey: e.target.value })} autoCapitalize="none" /></Field>
          <Field label="Identifiant d'athlète"><input value={ivl.intervalsAthlete} onChange={(e) => setIvl({ ...ivl, intervalsAthlete: e.target.value })} autoCapitalize="none" /></Field>
          <button className="btn primary big" onClick={() => { update({ settings: { ...settings, ...ivl } }); setEdit(null); }}>Enregistrer</button>
        </div>
      </Sheet>
    </div>
  );
}
