// Sauvegarde locale (Preferences sur iPhone, localStorage sur ordinateur)
import { Preferences } from '@capacitor/preferences';

const KEY = 'lumio-trail-state';

export async function loadState() {
  try {
    const { value } = await Preferences.get({ key: KEY });
    if (value) return JSON.parse(value);
  } catch { /* navigateur */ }
  try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; }
}

export async function saveState(state) {
  const v = JSON.stringify(state);
  try { await Preferences.set({ key: KEY, value: v }); } catch { /* navigateur */ }
  try { localStorage.setItem(KEY, v); } catch { /* plein */ }
}
