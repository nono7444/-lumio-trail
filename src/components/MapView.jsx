import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fonds de carte : satellite (Esri) pour le détail, sombre (CARTO / OpenStreetMap) pour les vignettes
const TILES = {
  sat: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', 'Esri, Maxar'],
  dark: ['https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', '© OpenStreetMap © CARTO'],
};
export const ROUTE_COLOR = '#d7ff3a';

export default function MapView({ points, style = 'dark', interactive = false, className = '', padding = 18 }) {
  const el = useRef(null);
  useEffect(() => {
    if (!el.current || !points?.length) return undefined;
    const map = L.map(el.current, {
      zoomControl: false, attributionControl: interactive, dragging: interactive, touchZoom: interactive,
      scrollWheelZoom: interactive, doubleClickZoom: interactive, boxZoom: false, keyboard: false, tap: false,
    });
    const [url, attr] = TILES[style];
    L.tileLayer(url, { attribution: attr, maxZoom: 19, detectRetina: true }).addTo(map);
    const line = L.polyline(points, { color: '#000', weight: style === 'sat' ? 9 : 6, opacity: 0.35 }).addTo(map);
    L.polyline(points, { color: ROUTE_COLOR, weight: style === 'sat' ? 6 : 3.5, opacity: 1, lineJoin: 'round' }).addTo(map);
    const dot = (p, c) => L.circleMarker(p, { radius: style === 'sat' ? 7 : 4.5, color: '#fff', weight: 2, fillColor: c, fillOpacity: 1 }).addTo(map);
    dot(points[points.length - 1], '#ef4444');
    dot(points[0], '#22c55e');
    map.fitBounds(line.getBounds(), { padding: [padding, padding] });
    return () => map.remove();
  }, [points, style, interactive]);
  return <div ref={el} className={`map ${className}`} />;
}
