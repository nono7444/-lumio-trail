// Connexion au serveur Lumio (compte Jellyfin) : sauvegarde, frère, messages.
const DEVICE_ID = (() => {
  try {
    let id = localStorage.getItem('lt-device');
    if (!id) { id = `lt-${Math.random().toString(36).slice(2)}`; localStorage.setItem('lt-device', id); }
    return id;
  } catch { return 'lumio-trail'; }
})();

const clean = (u) => String(u || '').trim().replace(/\/+$/, '');

export async function jellyfinLogin(jfUrl, username, password) {
  const r = await fetch(`${clean(jfUrl)}/Users/AuthenticateByName`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Emby-Authorization': `MediaBrowser Client="Lumio Trail", Device="iPhone", DeviceId="${DEVICE_ID}", Version="1.0"`,
    },
    body: JSON.stringify({ Username: username, Pw: password }),
  });
  if (!r.ok) throw new Error(r.status === 401 ? 'Identifiant ou mot de passe incorrect' : `Jellyfin a répondu ${r.status}`);
  const j = await r.json();
  return { token: j.AccessToken, userId: j.User?.Id, name: j.User?.Name };
}

export function api(conn) {
  const base = clean(conn?.serverUrl);
  const call = async (path, init = {}) => {
    if (!base || !conn?.token) throw new Error('Non connecté au serveur Lumio');
    const r = await fetch(`${base}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', 'X-Jellyfin-Token': conn.token, 'X-Jellyfin-Url': clean(conn.jfUrl), ...(init.headers || {}) },
    });
    if (r.status === 204) return null;
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `Serveur : ${r.status}`);
    return j;
  };
  return {
    getState: () => call('/api/trail/state'),
    putState: (state) => call('/api/trail/state', { method: 'PUT', body: JSON.stringify({ state }) }),
    friends: () => call('/api/trail/friends'),
    messages: (after) => call(`/api/trail/messages${after ? `?after=${encodeURIComponent(after)}` : ''}`),
    send: (text, ref) => call('/api/trail/messages', { method: 'POST', body: JSON.stringify({ text, ref }) }),
  };
}
