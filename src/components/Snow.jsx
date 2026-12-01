import { useEffect, useRef } from 'react';

// Neige légère pour le thème de Noël (canvas, ~45 flocons, s'arrête si « réduire les animations »)
export default function Snow() {
  const ref = useRef(null);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const c = ref.current;
    const g = c.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let w = 0, h = 0;
    const size = () => { w = window.innerWidth; h = window.innerHeight; c.width = w * dpr; c.height = h * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size();
    window.addEventListener('resize', size);
    const flakes = Array.from({ length: 45 }, () => ({ x: Math.random() * w, y: Math.random() * h, r: 0.8 + Math.random() * 2.4, v: 0.25 + Math.random() * 0.7, d: Math.random() * Math.PI * 2 }));
    let raf, last = 0;
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 33 || document.hidden) return;
      last = now;
      g.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.v; f.d += 0.012; f.x += Math.sin(f.d) * 0.35;
        if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
        g.globalAlpha = 0.35 + f.r / 5;
        g.beginPath(); g.arc(f.x, f.y, f.r, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
      }
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', size); };
  }, []);
  return <canvas ref={ref} className="snow" aria-hidden="true" />;
}

// Guirlande lumineuse en haut de l'écran
export function Garland() {
  const colors = ['#ff4d5e', '#ffd23f', '#34e2a6', '#5aa9ff'];
  return (
    <div className="garland" aria-hidden="true">
      <svg viewBox="0 0 400 30" preserveAspectRatio="none"><path d="M0 4 Q25 22 50 6 T100 6 T150 6 T200 6 T250 6 T300 6 T350 6 T400 6" fill="none" stroke="rgba(255,255,255,.25)" strokeWidth="1.2" /></svg>
      {Array.from({ length: 16 }, (_, i) => <i key={i} style={{ left: `${3 + i * 6.2}%`, top: i % 2 ? 15 : 10, background: colors[i % 4], animationDelay: `${(i % 4) * 0.45}s` }} />)}
    </div>
  );
}
