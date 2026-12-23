/**
 * Cute stylized wire shopping cart illustration inspired by Talking Tom's grocery store,
 * colored in our warm cream, soft chrome, and cozy coral-terracotta handle palette.
 */
export function FoodStoreCart({ bouncing }: { bouncing: boolean }) {
  return (
    <div
      className={`pointer-events-none relative mx-auto flex h-[112px] w-[200px] items-end justify-center transition-transform ${
        bouncing ? 'cart-bounce' : ''
      }`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 220 132" className="h-full w-full drop-shadow-[0_10px_12px_rgba(74,40,4,0.34)]">
        {/* Soft floor shadow */}
        <ellipse cx="106" cy="120" rx="76" ry="8" fill="rgba(82, 42, 2, 0.34)" />

        {/* Back & bottom frame rails */}
        <path
          d="M36 42 L156 42 L144 98 L48 98 Z"
          fill="rgba(255, 249, 238, 0.14)"
          stroke="#EFE4D2"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />

        {/* Diagonal perspective rear chrome strut */}
        <path d="M144 98 L166 28 L174 28 L151 100 Z" fill="#F2E7D5" stroke="#B79D7E" strokeWidth="1.2" />

        {/* Wire mesh horizontal bars */}
        <line x1="39" y1="56" x2="153" y2="56" stroke="#E8DAC4" strokeWidth="2" />
        <line x1="42" y1="70" x2="150" y2="70" stroke="#E8DAC4" strokeWidth="2" />
        <line x1="45" y1="84" x2="147" y2="84" stroke="#E8DAC4" strokeWidth="2" />

        {/* Wire mesh vertical ribs */}
        {[52, 68, 84, 100, 116, 132].map((x, idx) => (
          <line
            key={x}
            x1={x}
            y1="42"
            x2={x + (idx < 3 ? 6 - idx * 2 : -(idx - 2) * 2)}
            y2="98"
            stroke="#F5ECDC"
            strokeWidth="2.1"
          />
        ))}

        {/* Top rim lip highlight */}
        <path
          d="M32 41 H159"
          stroke="#FFFDF7"
          strokeWidth="5.2"
          strokeLinecap="round"
        />

        {/* Right cozy rounded handle + coral-terracotta grip */}
        <path
          d="M156 41 L167 22 Q171 14 181 18 L184 20"
          fill="none"
          stroke="#FFFDF7"
          strokeWidth="7.5"
          strokeLinecap="round"
        />
        <path
          d="M167 22 Q172 13 183 18"
          fill="none"
          stroke="#DF7A68"
          strokeWidth="8.5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

