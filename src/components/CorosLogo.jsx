// Logo COROS (fourni par Norman) pour tout ce qui part vers / vient de la montre
export default function CorosLogo({ size = 20, className = '' }) {
  return <img src="./coros.png" alt="COROS" width={size} height={size} className={`coros-logo ${className}`} draggable={false} />;
}
