export type BarmaleyMood = 'sleeping' | 'frowning' | 'grinning' | 'laughing' | 'peeking';

export function BarmaleyPortrait({
  mood,
  className = 'w-12 h-12',
}: {
  mood: BarmaleyMood;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      aria-hidden="true"
    >
      {/* Warm face */}
      <circle cx="50" cy="54" r="34" fill="#F2BE8D" stroke="#4D2E14" strokeWidth="3.5" />

      {/* Gold pirate earring */}
      <circle cx="15" cy="59" r="5.5" fill="none" stroke="#FBBF24" strokeWidth="3" />

      {/* Red polka-dot pirate bandana */}
      <path
        d="M17 44 C19 20, 81 20, 83 44 C66 37, 34 37, 17 44 Z"
        fill="#C93F32"
        stroke="#6B1B14"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Bandana knot on right */}
      <path
        d="M81 36 L94 28 L91 40 Z"
        fill="#C93F32"
        stroke="#6B1B14"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <circle cx="34" cy="30" r="2.6" fill="#FFF8EA" opacity="0.88" />
      <circle cx="52" cy="26" r="2.8" fill="#FFF8EA" opacity="0.88" />
      <circle cx="69" cy="31" r="2.5" fill="#FFF8EA" opacity="0.88" />

      {/* Rosy cheeks */}
      <circle cx="28" cy="58" r="5" fill="#E0735B" opacity="0.45" />
      <circle cx="72" cy="58" r="5" fill="#E0735B" opacity="0.45" />

      {/* Bushy dark beard */}
      <path
        d="M18 58 C18 82, 34 92, 50 92 C66 92, 82 82, 82 58 C73 66, 63 68, 50 67 C37 68, 27 66, 18 58 Z"
        fill="#3B2518"
        stroke="#22140B"
        strokeWidth="3"
        strokeLinejoin="round"
      />

      {/* Eyes & Brows per mood */}
      {mood === 'sleeping' && (
        <>
          <path d="M31 46 Q38 44 43 47" fill="none" stroke="#2B1A0E" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M57 47 Q62 44 69 46" fill="none" stroke="#2B1A0E" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M32 52 Q38 56 44 52" fill="none" stroke="#2B1A0E" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M56 52 Q62 56 68 52" fill="none" stroke="#2B1A0E" strokeWidth="2.8" strokeLinecap="round" />
        </>
      )}

      {mood === 'frowning' && (
        <>
          <path d="M30 43 L44 48" fill="none" stroke="#2B1A0E" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M70 43 L56 48" fill="none" stroke="#2B1A0E" strokeWidth="3.4" strokeLinecap="round" />
          <circle cx="38" cy="52" r="4.2" fill="#FFF8EA" stroke="#2B1A0E" strokeWidth="1.6" />
          <circle cx="39" cy="52" r="2" fill="#1F130B" />
          <circle cx="62" cy="52" r="4.2" fill="#FFF8EA" stroke="#2B1A0E" strokeWidth="1.6" />
          <circle cx="61" cy="52" r="2" fill="#1F130B" />
        </>
      )}

      {mood === 'peeking' && (
        <>
          <path d="M30 46 Q37 43 44 47" fill="none" stroke="#2B1A0E" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M32 52 Q38 55 44 52" fill="none" stroke="#2B1A0E" strokeWidth="2.8" strokeLinecap="round" />
          {/* One wide suspicious peeking eye */}
          <path d="M56 44 Q64 39 71 44" fill="none" stroke="#2B1A0E" strokeWidth="3.4" strokeLinecap="round" />
          <circle cx="63" cy="51" r="5.5" fill="#FFF8EA" stroke="#2B1A0E" strokeWidth="2" />
          <circle cx="62" cy="51" r="2.5" fill="#1F130B" />
        </>
      )}

      {mood === 'grinning' && (
        <>
          <path d="M30 45 L44 48" fill="none" stroke="#2B1A0E" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M56 47 Q63 40 71 45" fill="none" stroke="#2B1A0E" strokeWidth="3.4" strokeLinecap="round" />
          <circle cx="38" cy="52" r="4.4" fill="#FFF8EA" stroke="#2B1A0E" strokeWidth="1.6" />
          <circle cx="39" cy="52" r="2.1" fill="#1F130B" />
          <circle cx="62" cy="52" r="4.4" fill="#FFF8EA" stroke="#2B1A0E" strokeWidth="1.6" />
          <circle cx="63" cy="52" r="2.1" fill="#1F130B" />
        </>
      )}

      {mood === 'laughing' && (
        <>
          <path d="M29 44 Q37 38 44 44" fill="none" stroke="#2B1A0E" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M56 44 Q63 38 71 44" fill="none" stroke="#2B1A0E" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M32 52 Q38 46 44 52" fill="none" stroke="#2B1A0E" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M56 52 Q62 46 68 52" fill="none" stroke="#2B1A0E" strokeWidth="3.2" strokeLinecap="round" />
        </>
      )}

      {/* Big bulbous nose */}
      <ellipse cx="50" cy="58" rx="6.2" ry="4.8" fill="#E3976B" stroke="#783D1D" strokeWidth="2" />

      {/* Curled mustache */}
      <path
        d="M50 63 C41 61, 30 70, 23 63 C28 73, 41 72, 50 67 C59 72, 72 73, 77 63 C70 70, 59 61, 50 63 Z"
        fill="#2B1A0E"
      />

      {/* Mouth per mood */}
      {mood === 'sleeping' && (
        <circle cx="50" cy="74" r="3.4" fill="#7D2219" stroke="#2B1A0E" strokeWidth="1.5" />
      )}
      {mood === 'frowning' && (
        <path d="M40 77 Q50 72 60 77" fill="none" stroke="#F5ECD7" strokeWidth="2.6" strokeLinecap="round" />
      )}
      {mood === 'peeking' && (
        <path d="M42 75 Q50 74 58 76" fill="none" stroke="#F5ECD7" strokeWidth="2.6" strokeLinecap="round" />
      )}
      {mood === 'grinning' && (
        <path
          d="M39 71 Q50 81 62 71 Z"
          fill="#FFF8EA"
          stroke="#2B1A0E"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      )}
      {mood === 'laughing' && (
        <>
          <path
            d="M36 70 Q50 88 64 70 Z"
            fill="#8F1D14"
            stroke="#22140B"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M40 71 H60 L58 75 H42 Z" fill="#FFF8EA" />
        </>
      )}
    </svg>
  );
}

export function BarmaleySleepingScene({ awake }: { awake: boolean }) {
  return (
    <div className="relative mx-auto w-full max-w-[300px] rounded-2xl bg-[#FFFDF8] border-2 border-[#C9AE83] p-3 overflow-hidden shadow-inner">
      <svg viewBox="0 0 260 118" className="w-full h-auto block" aria-hidden="true">
        {/* Striped Felt Pillow */}
        <g transform="translate(24, 52)">
          <rect x="0" y="14" width="186" height="44" rx="18" fill="#FFF5DF" stroke="#8C5A32" strokeWidth="2.8" />
          <path d="M22 15 V57 M52 15 V57 M82 15 V57 M112 15 V57 M142 15 V57 M166 15 V57" stroke="#D95647" strokeWidth="7" opacity="0.45" />
          <rect x="0" y="14" width="186" height="44" rx="18" fill="none" stroke="#8C5A32" strokeWidth="2.8" />
        </g>

        {/* Golden Key peeking under right side of pillow */}
        <g transform="translate(184, 72) rotate(-8)">
          <rect x="0" y="8" width="38" height="7" rx="3" fill="#FBBF24" stroke="#78350F" strokeWidth="2" />
          <rect x="28" y="14" width="5" height="9" rx="1.5" fill="#FBBF24" stroke="#78350F" strokeWidth="1.6" />
          <rect x="19" y="14" width="4" height="6" rx="1" fill="#FBBF24" stroke="#78350F" strokeWidth="1.6" />
          <circle cx="0" cy="11.5" r="10.5" fill="#FBBF24" stroke="#78350F" strokeWidth="2.2" />
          <circle cx="0" cy="11.5" r="4" fill="#FFFDF8" stroke="#78350F" strokeWidth="1.5" />
        </g>

        {/* Barmaley head resting on pillow */}
        <g transform="translate(68, 6)">
          <BarmaleyPortraitIcon mood={awake ? 'peeking' : 'sleeping'} />
        </g>

        {/* Animated Zzz when sleeping vs Alert exclamation when stirring */}
        {!awake ? (
          <g className="animate-zzz">
            <text x="166" y="34" fontSize="15" fontWeight="900" fill="#2F7A49">Z</text>
            <text x="182" y="24" fontSize="12" fontWeight="900" fill="#3C8D5B" opacity="0.85">z</text>
            <text x="194" y="16" fontSize="10" fontWeight="900" fill="#3C8D5B" opacity="0.7">z</text>
          </g>
        ) : (
          <g>
            <rect x="160" y="8" width="76" height="24" rx="10" fill="#FCEAE8" stroke="#C93F32" strokeWidth="2" />
            <text x="198" y="24" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#7D2219">
              Ш-ш! Глаз!
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

/** Nested SVG-safe wrapper for BarmaleyPortrait inside another SVG */
function BarmaleyPortraitIcon({ mood }: { mood: BarmaleyMood }) {
  return (
    <svg x="0" y="0" width="94" height="94" viewBox="0 0 100 100">
      <circle cx="50" cy="54" r="34" fill="#F2BE8D" stroke="#4D2E14" strokeWidth="3.5" />
      <circle cx="15" cy="59" r="5.5" fill="none" stroke="#FBBF24" strokeWidth="3" />
      <path
        d="M17 44 C19 20, 81 20, 83 44 C66 37, 34 37, 17 44 Z"
        fill="#C93F32"
        stroke="#6B1B14"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M81 36 L94 28 L91 40 Z" fill="#C93F32" stroke="#6B1B14" strokeWidth="2.4" strokeLinejoin="round" />
      <circle cx="34" cy="30" r="2.6" fill="#FFF8EA" opacity="0.88" />
      <circle cx="52" cy="26" r="2.8" fill="#FFF8EA" opacity="0.88" />
      <circle cx="69" cy="31" r="2.5" fill="#FFF8EA" opacity="0.88" />
      <path
        d="M18 58 C18 82, 34 92, 50 92 C66 92, 82 82, 82 58 C73 66, 63 68, 50 67 C37 68, 27 66, 18 58 Z"
        fill="#3B2518"
        stroke="#22140B"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {mood === 'peeking' ? (
        <>
          <path d="M32 52 Q38 55 44 52" fill="none" stroke="#2B1A0E" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M56 44 Q64 39 71 44" fill="none" stroke="#2B1A0E" strokeWidth="3.4" strokeLinecap="round" />
          <circle cx="63" cy="51" r="5.5" fill="#FFF8EA" stroke="#2B1A0E" strokeWidth="2" />
          <circle cx="62" cy="51" r="2.5" fill="#1F130B" />
        </>
      ) : (
        <>
          <path d="M32 52 Q38 56 44 52" fill="none" stroke="#2B1A0E" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M56 52 Q62 56 68 52" fill="none" stroke="#2B1A0E" strokeWidth="2.8" strokeLinecap="round" />
        </>
      )}
      <ellipse cx="50" cy="58" rx="6.2" ry="4.8" fill="#E3976B" stroke="#783D1D" strokeWidth="2" />
      <path
        d="M50 63 C41 61, 30 70, 23 63 C28 73, 41 72, 50 67 C59 72, 72 73, 77 63 C70 70, 59 61, 50 63 Z"
        fill="#2B1A0E"
      />
      {mood === 'peeking' ? (
        <path d="M42 75 Q50 74 58 76" fill="none" stroke="#F5ECD7" strokeWidth="2.6" strokeLinecap="round" />
      ) : (
        <circle cx="50" cy="74" r="3.4" fill="#7D2219" stroke="#2B1A0E" strokeWidth="1.5" />
      )}
    </svg>
  );
}

export function TyanitolkayPortrait({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 90" className={className} aria-hidden="true">
      {/* Legs */}
      <rect x="33" y="60" width="9" height="22" rx="4" fill="#C4874B" stroke="#5E3A1B" strokeWidth="2.2" />
      <rect x="46" y="62" width="9" height="20" rx="4" fill="#B0743D" stroke="#5E3A1B" strokeWidth="2.2" />
      <rect x="65" y="62" width="9" height="20" rx="4" fill="#B0743D" stroke="#5E3A1B" strokeWidth="2.2" />
      <rect x="78" y="60" width="9" height="22" rx="4" fill="#C4874B" stroke="#5E3A1B" strokeWidth="2.2" />
      {/* Body */}
      <rect x="28" y="38" width="64" height="30" rx="15" fill="#D99B58" stroke="#5E3A1B" strokeWidth="2.6" />
      <ellipse cx="60" cy="56" rx="18" ry="8" fill="#F8E7C8" stroke="#A67442" strokeWidth="1.4" strokeDasharray="3 2" />

      {/* Left neck & head */}
      <path d="M32 48 Q22 36 22 24" fill="none" stroke="#D99B58" strokeWidth="14" strokeLinecap="round" />
      <path d="M32 48 Q22 36 22 24" fill="none" stroke="#5E3A1B" strokeWidth="2.5" strokeLinecap="round" opacity="0.25" />
      <ellipse cx="19" cy="24" rx="13" ry="10.5" fill="#E3AA68" stroke="#5E3A1B" strokeWidth="2.4" />
      {/* Left horns & ear */}
      <path d="M22 14 Q26 4 32 7" fill="none" stroke="#6E4A27" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M16 14 Q18 5 23 6" fill="none" stroke="#6E4A27" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="27" cy="18" rx="4.5" ry="2.6" fill="#C4874B" stroke="#5E3A1B" strokeWidth="1.4" />
      <circle cx="15" cy="22" r="2.5" fill="#FFF8EA" />
      <circle cx="14.5" cy="22" r="1.3" fill="#22140B" />
      <circle cx="9" cy="26" r="2" fill="#4D2E14" />
      <path d="M11 29 Q15 32 19 29" fill="none" stroke="#5E3A1B" strokeWidth="1.5" strokeLinecap="round" />

      {/* Right neck & head */}
      <path d="M88 48 Q98 36 98 24" fill="none" stroke="#D99B58" strokeWidth="14" strokeLinecap="round" />
      <ellipse cx="101" cy="24" rx="13" ry="10.5" fill="#E3AA68" stroke="#5E3A1B" strokeWidth="2.4" />
      {/* Right horns & ear */}
      <path d="M98 14 Q94 4 88 7" fill="none" stroke="#6E4A27" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M104 14 Q102 5 97 6" fill="none" stroke="#6E4A27" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="93" cy="18" rx="4.5" ry="2.6" fill="#C4874B" stroke="#5E3A1B" strokeWidth="1.4" />
      <circle cx="105" cy="22" r="2.5" fill="#FFF8EA" />
      <circle cx="105.5" cy="22" r="1.3" fill="#22140B" />
      <circle cx="111" cy="26" r="2" fill="#4D2E14" />
      <path d="M101 29 Q105 32 109 29" fill="none" stroke="#5E3A1B" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
