// VMA courante, partagée avec les cartes de séance (mise à jour par App à chaque rendu)
import { target } from './explain.js';

let currentVma = null;
let currentFcMax = null;
export const setPaceVma = (v, fcMax) => { currentVma = v || null; currentFcMax = fcMax || null; };

// Séance en nature / avec dénivelé : l'allure au km ne veut plus rien dire (montées marchées, descentes techniques)
export const isHilly = (s) => !s.paces && /nature|d[ée]nivel|d\+|côte|cote|montée|trail|sentier|chemin|colline|montagne|vallon/i.test(`${s.title} ${s.contenu} ${s.detail || ''}`);
export function hillyTarget(s) {
  const t = target(s.re || '5-6', currentVma, currentFcMax);
  return { hr: t?.hr || null, flat: t?.pace ? t.pace.replace(' à ', '-').replace(' /km', '') : null };
}

// Allure courte à afficher à côté du RE (« 5'50-6'20 /km »), seulement si un test VMA est saisi
export function paceLabel(s) {
  if (s.paces?.label) return s.paces.label;
  if ((!currentVma && !(currentFcMax && isHilly(s))) || !s.re || ['M', 'R', 'C', 'O'].includes(s.code)) return null;
  if (s.code === 'X' && /vélo|natation|bike/i.test(`${s.title} ${s.contenu}`)) return null;
  if (isHilly(s)) {
    const h = hillyTarget(s);
    return h.hr ? `FC ${h.hr.replace(' bpm', '')} bpm` : 'au ressenti';
  }
  const t = target(s.re, currentVma);
  return t?.pace ? t.pace.replace(' à ', '-').replace(' /km', '/km') : null;
}
