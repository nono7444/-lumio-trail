// Connexion au serveur Lumio (compte Jellyfin) : sauvegarde, frère, messages, Strava, COROS, analyse.
export const DEFAULT_SERVER = 'https://lumio.wawanono.lol';
const clean = (u) => String(u || '').trim().replace(/\/+$/, '');

async function json(r) {
  if (r.status === 204) return null;
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `Serveur : ${r.status}`);
  return j;
}

// Le serveur Lumio vérifie l'identifiant auprès de Jellyfin (pas besoin de l'adresse Jellyfin)
export async function login(serverUrl, username, password) {
  let r;
  try {
    r = await fetch(`${clean(serverUrl)}/trail/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
  } catch {
    throw new Error('Serveur Lumio injoignable. Vérifie l’adresse et ta connexion.');
  }
  if (r.status === 404) throw new Error('Le serveur Lumio n’est pas à jour (version 3.175 ou plus nécessaire).');
  return json(r);
}

export function api(conn) {
  const base = clean(conn?.serverUrl);
  const call = async (path, init = {}) => {
    if (!base || !conn?.token) throw new Error('Non connecté au serveur Lumio');
    let r;
    try {
      r = await fetch(`${base}${path}`, { ...init, headers: { 'Content-Type': 'application/json', 'X-Jellyfin-Token': conn.token, ...(init.headers || {}) } });
    } catch {
      throw new Error('Serveur Lumio injoignable');
    }
    if (r.status === 401) throw Object.assign(new Error('Session expirée, reconnecte-toi'), { expired: true });
    return json(r);
  };
  return {
    getState: () => call('/api/trail/state'),
    putState: (state) => call('/api/trail/state', { method: 'PUT', body: JSON.stringify({ state }) }),
    deleteState: () => call('/api/trail/state', { method: 'DELETE' }),
    friends: () => call('/api/trail/friends'),
    messages: (after) => call(`/api/trail/messages${after ? `?after=${encodeURIComponent(after)}` : ''}`),
    send: (text, ref) => call('/api/trail/messages', { method: 'POST', body: JSON.stringify({ text, ref }) }),
    setIntervals: (key, athlete) => call('/api/trail/intervals', { method: 'PUT', body: JSON.stringify({ key, athlete }) }),
    pushEvents: (events) => call('/api/trail/intervals/events', { method: 'POST', body: JSON.stringify({ events }) }),
    activities: (days = 21) => call(`/api/trail/activities?days=${days}`),
    analyze: (session, activity, feedback, targets) => call('/api/trail/analyze', { method: 'POST', body: JSON.stringify({ session, activity, feedback, targets }) }),
    community: (days = 30) => call(`/api/trail/community?days=${days}`),
    feed: (days = 14) => call(`/api/trail/feed?days=${days}`),
    activity: (key, user) => call(`/api/trail/activity?key=${encodeURIComponent(key)}${user ? `&user=${encodeURIComponent(user)}` : ''}`),
    kudos: (key) => call('/api/trail/kudos', { method: 'POST', body: JSON.stringify({ key }) }),
    wellness: (days = 84) => call(`/api/trail/wellness?days=${days}`),
    stravaUrl: () => `${base}/trail/strava/start?token=${encodeURIComponent(conn.token)}`,
    stravaDisconnect: () => call('/api/trail/strava', { method: 'DELETE' }),
  };
}
