import type { ButtonColor } from '../game/types';

export function SuitcaseEmblem({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 86" className={className} aria-hidden="true">
      {/* Handle */}
      <path
        d="M32 28v-8c0-5 4-9 9-9h14c5 0 9 4 9 9v8"
        fill="none"
        stroke="#5A371C"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path
        d="M34 28v-7c0-3.5 3-6.5 6.5-6.5h15c3.5 0 6.5 3 6.5 6.5v7"
        fill="none"
        stroke="#A56E41"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Shadow */}
      <rect x="8" y="28" width="80" height="54" rx="14" fill="#5A371C" opacity="0.22" />
      {/* Body */}
      <rect x="8" y="24" width="80" height="52" rx="13" fill="#8C5A32" stroke="#5A371C" strokeWidth="3.5" />
      {/* Stitched leather flap */}
      <rect
        x="15"
        y="31"
        width="66"
        height="38"
        rx="8"
        fill="#A87043"
        stroke="#E9CFA4"
        strokeWidth="1.8"
        strokeDasharray="4 3"
      />
      {/* Brass rivets */}
      <circle cx="19" cy="35" r="2.6" fill="#D9A74A" stroke="#7A5618" strokeWidth="1" />
      <circle cx="77" cy="35" r="2.6" fill="#D9A74A" stroke="#7A5618" strokeWidth="1" />
      <circle cx="19" cy="65" r="2.6" fill="#D9A74A" stroke="#7A5618" strokeWidth="1" />
      <circle cx="77" cy="65" r="2.6" fill="#D9A74A" stroke="#7A5618" strokeWidth="1" />
      {/* Badge + red cross */}
      <circle cx="48" cy="50" r="15" fill="#FFF8EA" stroke="#5A371C" strokeWidth="2.5" />
      <rect x="44" y="40.5" width="8" height="19" rx="2.5" fill="#D14334" />
      <rect x="38.5" y="46" width="19" height="8" rx="2.5" fill="#D14334" />
    </svg>
  );
}

export function ClothespinToken({ className = 'w-6 h-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 38" className={className} aria-hidden="true">
      <path d="M9 2h10l2 17-3 17h-3V18h-2v18h-3L7 19z" fill="#D6A469" stroke="#6E4722" strokeWidth="2" strokeLinejoin="round" />
      <path d="M12 4v11M16 4v11" stroke="#F0CFA0" strokeWidth="1.4" strokeLinecap="round" />
      {/* Metal spring */}
      <circle cx="14" cy="18.5" r="3.4" fill="#9CA3AF" stroke="#4B5563" strokeWidth="1.4" />
      <path d="M8.5 18.5h11" stroke="#4B5563" strokeWidth="1.6" />
    </svg>
  );
}

const BUTTON_PALETTE: Record<
  ButtonColor,
  { face: string; rim: string; hole: string; highlight: string }
> = {
  green: { face: '#3F8E59', rim: '#225735', hole: '#173A24', highlight: '#76C18B' },
  blue: { face: '#2E7EB5', rim: '#1A4E75', hole: '#10344E', highlight: '#70B5E2' },
  yellow: { face: '#D9A129', rim: '#8C6210', hole: '#5E4109', highlight: '#F4CE6A' },
  red: { face: '#CE4538', rim: '#82241C', hole: '#571711', highlight: '#EC8378' },
};

export function SewingButtonFace({
  color,
  size = 56,
  children,
}: {
  color: ButtonColor;
  size?: number;
  children?: React.ReactNode;
}) {
  const pal = BUTTON_PALETTE[color];
  return (
    <div
      className="relative flex items-center justify-center rounded-full select-none"
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 32% 28%, ${pal.highlight} 0%, ${pal.face} 54%, ${pal.rim} 100%)`,
        boxShadow: `inset 0 2px 3px rgba(255,255,255,0.35), inset 0 -3px 5px rgba(0,0,0,0.28), 0 4px 0 ${pal.rim}, 0 7px 12px rgba(0,0,0,0.28)`,
        border: `2px solid ${pal.rim}`,
      }}
    >
      {/* Inner recessed ring */}
      <div
        className="absolute rounded-full pointer-events-none"
        style={{
          inset: 5,
          border: '1.5px solid rgba(255,248,234,0.28)',
          boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.25)',
        }}
      />
      {/* 4 classic thread holes in subtle corners */}
      <svg
        viewBox="0 0 40 40"
        className="absolute inset-0 w-full h-full opacity-55 pointer-events-none"
        aria-hidden="true"
      >
        <circle cx="15" cy="14" r="1.9" fill={pal.hole} />
        <circle cx="25" cy="14" r="1.9" fill={pal.hole} />
        <circle cx="15" cy="26" r="1.9" fill={pal.hole} />
        <circle cx="25" cy="26" r="1.9" fill={pal.hole} />
      </svg>
      <div className="relative z-10 flex flex-col items-center justify-center leading-none">
        {children}
      </div>
    </div>
  );
}
