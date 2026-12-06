// VMA courante, partagée avec les cartes de séance (mise à jour par App à chaque rendu)
import { target } from './explain.js';

let currentVma = null;
export const setPaceVma = (v) => { currentVma = v || null; };

// Allure courte à afficher à côté du RE (« 5'50-6'20 /km »), seulement si un test VMA est saisi
export function paceLabel(s) {
  if (s.paces?.label) return s.paces.label;
  if (!currentVma || !s.re || ['M', 'R', 'C', 'O'].includes(s.code)) return null;
  if (s.code === 'X' && /vélo|natation|bike/i.test(`${s.title} ${s.contenu}`)) return null;
  const t = target(s.re, currentVma);
  return t?.pace ? t.pace.replace(' à ', '-').replace(' /km', '/km') : null;
}
