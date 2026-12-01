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

export function pickPhoto() {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = () => {
      const f = input.files?.[0];
      if (!f) return resolve(null);
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        const n = 256;
        c.width = n; c.height = n;
        const k = Math.max(n / img.width, n / img.height);
        const w = img.width * k, h = img.height * k;
        c.getContext('2d').drawImage(img, (n - w) / 2, (n - h) / 2, w, h);
        resolve(c.toDataURL('image/jpeg', 0.82));
        URL.revokeObjectURL(img.src);
      };
      img.src = URL.createObjectURL(f);
    };
    input.click();
  });
}
