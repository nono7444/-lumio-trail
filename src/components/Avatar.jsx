import { useEffect, useRef, useState } from 'react';
// Photo de profil (ou initiale) ; la photo est réduite à 256 px et sauvegardée avec le plan
export default function Avatar({ src, name, size = 44, onClick, className = '' }) {
  const style = { width: size, height: size, fontSize: size * 0.42 };
  const Tag = onClick ? 'button' : 'span';
  return (
    <Tag className={`avatar ${className}`} style={style} onClick={onClick}>
      {src ? <img src={src} alt="" /> : <span>{(name || '?').trim().charAt(0).toUpperCase()}</span>}
    </Tag>
  );
}

// Choix d'un fichier image → URL temporaire (le recadrage se fait ensuite dans PhotoCropper)
export function pickFile() {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = () => {
      const f = input.files?.[0];
      resolve(f ? URL.createObjectURL(f) : null);
    };
    input.click();
  });
}

// Recadrage : on fait glisser la photo dans le cercle et on zoome (pincer ou curseur), export en 256 px
export function PhotoCropper({ url, onCancel, onDone }) {
  const VIEW = 280;
  const [img, setImg] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const drag = useRef(null);
  const pointers = useRef(new Map());

  useEffect(() => {
    const i = new Image();
    i.onload = () => setImg(i);
    i.src = url;
    return () => { if (url.startsWith('blob:')) URL.revokeObjectURL(url); };
  }, [url]);

  const base = img ? Math.max(VIEW / img.width, VIEW / img.height) : 1;
  const w = img ? img.width * base * zoom : 0;
  const h = img ? img.height * base * zoom : 0;
  const clamp = (p, z = zoom) => {
    const ww = img.width * base * z, hh = img.height * base * z;
    const mx = Math.max(0, (ww - VIEW) / 2), my = Math.max(0, (hh - VIEW) / 2);
    return { x: Math.max(-mx, Math.min(mx, p.x)), y: Math.max(-my, Math.min(my, p.y)) };
  };
  const setZ = (z) => { const nz = Math.max(1, Math.min(4, z)); setZoom(nz); setPos((p) => clamp(p, nz)); };

  const down = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) drag.current = { x: e.clientX, y: e.clientY, p: pos };
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      drag.current = { pinch: Math.hypot(a.x - b.x, a.y - b.y), z: zoom };
    }
  };
  const move = (e) => {
    if (!pointers.current.has(e.pointerId) || !drag.current || !img) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (drag.current.pinch && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      setZ(drag.current.z * (Math.hypot(a.x - b.x, a.y - b.y) / drag.current.pinch));
    } else if (!drag.current.pinch) {
      setPos(clamp({ x: drag.current.p.x + e.clientX - drag.current.x, y: drag.current.p.y + e.clientY - drag.current.y }));
    }
  };
  const up = (e) => {
    pointers.current.delete(e.pointerId);
    drag.current = pointers.current.size === 1 ? { ...[...pointers.current.values()][0], p: pos } : null;
  };

  const save = () => {
    const n = 256;
    const c = document.createElement('canvas');
    c.width = n; c.height = n;
    const k = n / VIEW;
    c.getContext('2d').drawImage(img, ((VIEW - w) / 2 + pos.x) * k, ((VIEW - h) / 2 + pos.y) * k, w * k, h * k);
    onDone(c.toDataURL('image/jpeg', 0.82));
  };

  return (
    <div className="cropper" role="dialog" aria-label="Ajuster la photo">
      <div className="crop-top"><button className="link" onClick={onCancel}>Annuler</button><b>Ajuster la photo</b><button className="link strong" disabled={!img} onClick={save}>OK</button></div>
      <div className="crop-area" style={{ width: VIEW, height: VIEW }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        onWheel={(e) => setZ(zoom * (e.deltaY < 0 ? 1.08 : 0.93))}>
        {img && <img src={url} alt="" draggable={false} style={{ width: w, height: h, transform: `translate(${(VIEW - w) / 2 + pos.x}px, ${(VIEW - h) / 2 + pos.y}px)` }} />}
        <div className="crop-mask" />
      </div>
      <input className="crop-zoom" type="range" min="1" max="4" step="0.01" value={zoom} onChange={(e) => setZ(Number(e.target.value))} aria-label="Zoom" />
      <p className="muted small">Fais glisser la photo pour la centrer, pince ou utilise le curseur pour zoomer.</p>
    </div>
  );
}
