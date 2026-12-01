import { useEffect } from 'react';

const P = {
  home: 'M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10',
  cal: 'M4 6.5h16v13.5H4zM4 10.5h16M8.5 3.5v5M15.5 3.5v5',
  team: 'M8.5 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM15.5 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 19.5c.6-3.3 2.8-5 5.5-5s4.9 1.7 5.5 5M13.5 15c.6-.4 1.3-.5 2-.5 2.7 0 4.9 1.7 5.5 5',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c.8-4 3.8-6 7.5-6s6.7 2 7.5 6',
  run: 'M14 4.5a1.8 1.8 0 1 0 0-.1zM9 21l2.5-5.5 2.5 2V21M7 12.5l2.5-3.5 4 .5 2 3 3 .5M11.5 15.5 10 9',
  dumbbell: 'M3 9.5v5M6 7.5v9M18 7.5v9M21 9.5v5M6 12h12',
  bike: 'M6 17.5a3.5 3.5 0 1 0 0-.1zM18 17.5a3.5 3.5 0 1 0 0-.1zM6 17.5l4-7h5l3 7M10 10.5 8.5 7H6.5M15 10.5l-1.5-3.5h2.5',
  flag: 'M5 21V4M5 4.5h11l-2 3.5 2 3.5H5',
  heart: 'M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z',
  bolt: 'M13 3 5 13.5h6l-1 7.5 8-10.5h-6z',
  plus: 'M12 5v14M5 12h14',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  close: 'M6 6l12 12M18 6 6 18',
  back: 'M15 5 8 12l7 7',
  next: 'm9 5 7 7-7 7',
  down: 'm5 9 7 7 7-7',
  play: 'M8 5v14l11-7z',
  move: 'M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3',
  watch: 'M8.5 6.5h7v11h-7zM9.5 6.5 10 3h4l.5 3.5M9.5 17.5 10 21h4l.5-3.5',
  send: 'M4 12 20 4l-6 16-2.5-6.5z',
  food: 'M7 3v8a2 2 0 0 0 4 0V3M9 11v10M16 3c-1.7 1-2.5 3-2.5 6s1 3.5 2.5 3.5V21',
  book: 'M5 4.5h10a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h10',
  bandage: 'M5.5 18.5a3 3 0 0 1 0-4.2L14.3 5.5a3 3 0 0 1 4.2 4.2L9.7 18.5a3 3 0 0 1-4.2 0zM10 10l4 4',
  lock: 'M6.5 11h11v9h-11zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  more: 'M6 12h.01M12 12h.01M18 12h.01',
  mountain: 'M3 19 9.5 8l4 6 2.5-3.5L21 19z',
  grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  thumb: 'M7 11v9H4v-9zM7 11l4-7c1.5 0 2.5 1 2.2 2.6L12.6 10H19a2 2 0 0 1 2 2.3l-1.2 6A2 2 0 0 1 17.8 20H7',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5',
  list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
  sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  trash: 'M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13',
  logout: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
  stretch: 'M12 5.5a1.5 1.5 0 1 0 0-.1zM6 9.5l6 1 6-1M12 10.5v4l-3.5 5.5M12 14.5l3.5 5.5',
};

export function Icon({ name, size = 22, stroke = 2, className = '' }) {
  return (
    <svg className={`ico ${className}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      <path d={P[name] || P.more} />
    </svg>
  );
}

export function Sheet({ open, onClose, title, children, full = false }) {
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [open]);
  if (!open) return null;
  return (
    <div className="sheet-wrap" onClick={onClose}>
      <div className={`sheet ${full ? 'full' : ''}`} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <button className="round" onClick={onClose} aria-label="Fermer"><Icon name="close" size={20} /></button>
          <div className="sheet-title">{title}</div>
          <span style={{ width: 44 }} />
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, children, hint }) {
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </div>
  );
}

export function Seg({ value, onChange, options }) {
  return (
    <div className="seg">
      {options.map((o) => (
        <button key={o.value} className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)} type="button">{o.label}</button>
      ))}
    </div>
  );
}

export function Scale({ value, onChange, min = 0, max = 10, labels }) {
  return (
    <div className="scale">
      <div className="scale-row">
        {Array.from({ length: max - min + 1 }, (_, i) => i + min).map((n) => (
          <button type="button" key={n} className={Number(value) === n ? 'on' : ''} onClick={() => onChange(n)} style={{ '--h': `${120 - (n - min) * (120 / (max - min))}` }}>{n}</button>
        ))}
      </div>
      {labels && <div className="scale-labels"><span>{labels[0]}</span><span>{labels[1]}</span></div>}
    </div>
  );
}

export function Toast({ text }) {
  if (!text) return null;
  return <div className="toast">{text}</div>;
}
