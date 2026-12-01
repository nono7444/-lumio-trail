// Décode un tracé encodé (format Google / Strava) en liste [lat, lng]
export function decodePolyline(str) {
  if (!str) return [];
  let i = 0, lat = 0, lng = 0;
  const out = [];
  while (i < str.length) {
    for (const k of [0, 1]) {
      let shift = 0, result = 0, b;
      do { b = str.charCodeAt(i++) - 63; result |= (b & 31) << shift; shift += 5; } while (b >= 32 && i < str.length);
      const d = result & 1 ? ~(result >> 1) : result >> 1;
      if (k === 0) lat += d; else lng += d;
    }
    out.push([lat / 1e5, lng / 1e5]);
  }
  return out;
}

// Projette un tracé dans une boîte SVG (w × h) en gardant les proportions
export function routePath(points, w = 320, h = 160, pad = 10) {
  if (points.length < 2) return null;
  const lats = points.map((p) => p[0]);
  const lngs = points.map((p) => p[1]);
  const k = Math.cos(((Math.min(...lats) + Math.max(...lats)) / 2) * Math.PI / 180);
  const xs = lngs.map((x) => x * k);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...lats), Math.max(...lats)];
  const s = Math.min((w - 2 * pad) / (x1 - x0 || 1e-6), (h - 2 * pad) / (y1 - y0 || 1e-6));
  const ox = (w - (x1 - x0) * s) / 2;
  const oy = (h - (y1 - y0) * s) / 2;
  const pts = points.map((p, i) => [ox + (xs[i] - x0) * s, h - (oy + (p[0] - y0) * s)]);
  return { d: `M${pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L')}`, start: pts[0], end: pts[pts.length - 1] };
}
