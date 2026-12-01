// Lecture d'un fichier GPX (trace de la course) → profil compact tous les 100 m + points de passage (ravitos)
const R = 6371000;
const rad = (d) => (d * Math.PI) / 180;
function hav(a, b) {
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const attr = (tag, name) => { const m = tag.match(new RegExp(`${name}\\s*=\\s*["']([-\\d.eE+]+)["']`)); return m ? Number(m[1]) : NaN; };
const decode = (s) => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&apos;|&#39;/g, "'").replace(/&quot;/g, '"').trim();

export function parseGpx(text) {
  const pts = [];
  const re = /<(trkpt|rtept)\b([^>]*)>([\s\S]*?)<\/\1>|<(trkpt|rtept)\b([^>]*)\/>/g;
  let m;
  while ((m = re.exec(text))) {
    const tag = m[2] || m[5] || '';
    const body = m[3] || '';
    const lat = attr(tag, 'lat');
    const lon = attr(tag, 'lon');
    const ele = Number((body.match(/<ele>([^<]+)<\/ele>/) || [])[1]);
    if (Number.isFinite(lat) && Number.isFinite(lon)) pts.push({ lat, lon, ele: Number.isFinite(ele) ? ele : null });
  }
  if (pts.length < 2) throw new Error('Pas de trace dans ce fichier GPX');
  // Distance cumulée
  let d = 0;
  pts[0].d = 0;
  for (let i = 1; i < pts.length; i++) { d += hav(pts[i - 1], pts[i]); pts[i].d = d; }
  // Altitude manquante : on recopie la précédente
  let last = pts.find((p) => p.ele != null)?.ele ?? 0;
  for (const p of pts) { if (p.ele == null) p.ele = last; else last = p.ele; }

  // Profil tous les 100 m, altitude lissée (les GPX de montre sont bruités)
  const step = 100;
  const n = Math.max(2, Math.floor(d / step) + 1);
  const raw = [];
  let j = 0;
  for (let k = 0; k < n; k++) {
    const x = Math.min(d, k * step);
    while (j < pts.length - 2 && pts[j + 1].d < x) j++;
    const a = pts[j], b = pts[j + 1];
    const t = b.d > a.d ? (x - a.d) / (b.d - a.d) : 0;
    raw.push(a.ele + (b.ele - a.ele) * Math.max(0, Math.min(1, t)));
  }
  const ele = raw.map((_, i) => { let s = 0, c = 0; for (let k = Math.max(0, i - 2); k <= Math.min(raw.length - 1, i + 2); k++) { s += raw[k]; c++; } return Math.round(s / c); });

  // Points de passage nommés (souvent les ravitos), placés sur la trace
  const waypoints = [];
  const wre = /<wpt\b([^>]*)>([\s\S]*?)<\/wpt>/g;
  while ((m = wre.exec(text))) {
    const lat = attr(m[1], 'lat');
    const lon = attr(m[1], 'lon');
    const name = decode((m[2].match(/<name>([\s\S]*?)<\/name>/) || [])[1] || '');
    if (!Number.isFinite(lat) || !name) continue;
    let best = Infinity, at = 0;
    for (let i = 0; i < pts.length; i += Math.max(1, Math.floor(pts.length / 4000))) {
      const dd = hav({ lat, lon }, pts[i]);
      if (dd < best) { best = dd; at = pts[i].d; }
    }
    if (best < 500) waypoints.push({ km: Math.round(at / 100) / 10, name: name.slice(0, 40) });
  }
  waypoints.sort((a, b) => a.km - b.km);
  const name = decode((text.match(/<trk>[\s\S]*?<name>([\s\S]*?)<\/name>/) || text.match(/<metadata>[\s\S]*?<name>([\s\S]*?)<\/name>/) || [])[1] || '');
  return { name, step, ele, km: Math.round(d / 100) / 10, waypoints: dedupe(waypoints), start: [Math.round(pts[0].lat * 1e4) / 1e4, Math.round(pts[0].lon * 1e4) / 1e4] };
}

function dedupe(list) {
  const out = [];
  for (const w of list) if (!out.some((x) => Math.abs(x.km - w.km) < 0.3)) out.push(w);
  return out;
}

// Sans GPX : profil approximatif construit à partir de la distance et du D+ (montées et descentes régulières)
export function synthProfile(km, dplus) {
  const step = 100;
  const L = Math.max(1, Number(km) || 10) * 1000;
  const D = Math.max(0, Number(dplus) || 0);
  const n = Math.max(1, Math.round(D / 700));
  const A = D / (2 * n);
  const ele = [];
  for (let x = 0; x <= L; x += step) ele.push(Math.round(500 + A * (1 - Math.cos((2 * Math.PI * n * x) / L))));
  return { name: '', step, ele, km: Math.round(L / 100) / 10, waypoints: [], synthetic: true };
}

// D+ / D- d'un profil (seuil de 2 m pour ignorer le bruit)
export function climbOf(ele, from = 0, to = ele.length - 1) {
  let up = 0, down = 0, ref = ele[from];
  for (let i = from + 1; i <= to; i++) {
    const dz = ele[i] - ref;
    if (Math.abs(dz) >= 2) { if (dz > 0) up += dz; else down -= dz; ref = ele[i]; }
  }
  return { up: Math.round(up), down: Math.round(down) };
}
