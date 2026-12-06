// Voix (synthèse vocale française), bips et écran toujours allumé pendant les séances guidées.
import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { KeepAwake } from '@capacitor-community/keep-awake';

const native = Capacitor.isNativePlatform();
let ctx = null;
let muted = false;

export const setMuted = (m) => { muted = !!m; if (m) stop(); };
export const isMuted = () => muted;

// À appeler sur un appui (iOS n'active le son qu'après un geste)
export function unlockAudio() {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    // 'ambient' : se mélange à ta musique
    if (navigator.audioSession) navigator.audioSession.type = 'ambient';
  } catch { /* rien */ }
}

export function beep(freq = 880, ms = 120, vol = 0.2) {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = freq;
    g.gain.value = vol;
    o.connect(g); g.connect(ctx.destination);
    o.start();
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + ms / 1000);
    o.stop(ctx.currentTime + ms / 1000 + 0.02);
  } catch { /* pas de son */ }
}

let frVoice = null;
const webVoice = () => {
  if (frVoice || !window.speechSynthesis) return frVoice;
  const v = window.speechSynthesis.getVoices();
  frVoice = v.find((x) => x.lang === 'fr-FR') || v.find((x) => x.lang?.startsWith('fr')) || null;
  return frVoice;
};

export async function say(text) {
  if (!text || muted) return;
  if (native) {
    try {
      await TextToSpeech.stop().catch(() => {});
      await TextToSpeech.speak({ text, lang: 'fr-FR', rate: 1.0, pitch: 1.0, volume: 1.0, category: 'ambient' });
      return;
    } catch { /* on tente la voix du navigateur */ }
  }
  try {
    const s = window.speechSynthesis;
    if (!s) return;
    s.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'fr-FR';
    const v = webVoice();
    if (v) u.voice = v;
    s.speak(u);
  } catch { /* rien */ }
}

export function stop() {
  if (native) TextToSpeech.stop().catch(() => {});
  try { window.speechSynthesis?.cancel(); } catch { /* rien */ }
}

let lock = null;
export async function keepAwake(on) {
  if (native) {
    try { if (on) await KeepAwake.keepAwake(); else await KeepAwake.allowSleep(); } catch { /* rien */ }
    return;
  }
  try {
    if (on && navigator.wakeLock) lock = await navigator.wakeLock.request('screen');
    if (!on && lock) { await lock.release(); lock = null; }
  } catch { /* rien */ }
}

// « 3'40 » → « 3 minutes 40 » (plus naturel à l'oral)
export const spokenPace = (p) => {
  const m = String(p || '').match(/(\d+)'(\d+)/);
  if (!m) return p || '';
  return `${Number(m[1])} minutes ${Number(m[2]) ? Number(m[2]) : ''}`.trim();
};

// 90 → « 1 minute 30 », 30 → « 30 secondes »
export const spokenDur = (sec) => {
  const s = Math.round(sec);
  if (s < 60) return `${s} secondes`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m} minute${m > 1 ? 's' : ''}${r ? ` ${r}` : ''}`;
};
