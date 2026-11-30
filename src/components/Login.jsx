import { useState } from 'react';
import { Field } from './ui.jsx';
import { DEFAULT_SERVER, login } from '../lib/server.js';

export default function Login({ onLogged }) {
  const [serverUrl, setServerUrl] = useState(DEFAULT_SERVER);
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [adv, setAdv] = useState(false);

  const go = async (e) => {
    e?.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const r = await login(serverUrl, user.trim(), pass);
      await onLogged({ serverUrl: serverUrl.trim().replace(/\/+$/, ''), token: r.token, userName: r.name, userId: r.userId });
    } catch (e2) {
      setErr(e2.message);
    }
    setBusy(false);
  };

  return (
    <form className="login" onSubmit={go}>
      <div className="login-logo">
        <svg viewBox="0 0 120 80" width="120" height="80"><path d="M6 70 40 26l20 22 22-30 32 52z" fill="rgba(255,255,255,.12)" /><path d="M14 66c18-14 30-8 44-20s30-20 48-34" fill="none" stroke="#34e2a6" strokeWidth="6" strokeLinecap="round" /><circle cx="106" cy="12" r="6" fill="#34e2a6" /></svg>
        <div className="brand big">LUMIO <span>TRAIL</span></div>
        <p className="muted">Ton plan trail, toujours avec toi.</p>
      </div>
      <div className="card glass">
        <p className="muted small">Connecte-toi avec ton compte Lumio / Jellyfin. Ton plan est sauvegardé sur le serveur et te suit sur tous tes appareils.</p>
        <Field label="Utilisateur"><input value={user} onChange={(e) => setUser(e.target.value)} autoCapitalize="none" autoCorrect="off" autoComplete="username" /></Field>
        <Field label="Mot de passe"><input type="password" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="current-password" /></Field>
        {adv ? (
          <Field label="Adresse du serveur Lumio"><input value={serverUrl} onChange={(e) => setServerUrl(e.target.value)} autoCapitalize="none" autoCorrect="off" /></Field>
        ) : (
          <button type="button" className="link" onClick={() => setAdv(true)}>Changer de serveur</button>
        )}
        {err && <div className="warn">{err}</div>}
      </div>
      <button className="btn primary big" disabled={busy || !user}>{busy ? 'Connexion…' : 'Se connecter'}</button>
    </form>
  );
}
