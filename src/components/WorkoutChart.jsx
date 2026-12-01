import { workoutBars } from '../lib/explain.js';

// Profil visuel de la séance : hauteur = intensité, largeur = durée
export default function WorkoutChart({ s, color = '#34e2a6', height = 44, className = '' }) {
  const bars = workoutBars(s);
  const total = bars.reduce((n, b) => n + b.min, 0) || 1;
  let x = 0;
  return (
    <svg className={`wchart ${className}`} viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" height={height}>
      {bars.map((b, i) => {
        const w = (b.min / total) * 100;
        const h = Math.max(3, b.h * (height - 2));
        const r = <rect key={i} x={x + 0.3} y={height - h} width={Math.max(0.6, w - 0.6)} height={h} rx="1.2" fill={b.h > 0.6 ? color : 'rgba(255,255,255,.28)'} opacity={b.h > 0.6 ? 1 : 0.9} />;
        x += w;
        return r;
      })}
    </svg>
  );
}
