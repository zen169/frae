import { THEME_CONFIG } from '../../config/themeConfig';

/**
 * Illustrated 2D cozy room backdrop designed to sit behind the transparent 3D Freya canvas.
 * All colors come from THEME_CONFIG.room for effortless restyling.
 */
export function RoomBackdrop() {
  const c = THEME_CONFIG.room;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <svg
        viewBox="0 0 430 932"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
      >
        <defs>
          <linearGradient id="wallGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={c.wallTop} />
            <stop offset="100%" stopColor={c.wallBottom} />
          </linearGradient>
          <linearGradient id="floorGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={c.floorTop} />
            <stop offset="55%" stopColor={c.floorMid} />
            <stop offset="100%" stopColor={c.floorBottom} />
          </linearGradient>
          <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={c.skyTop} />
            <stop offset="100%" stopColor={c.skyBottom} />
          </linearGradient>
          <clipPath id="winClip">
            <rect x="40" y="138" width="154" height="202" rx="77" />
          </clipPath>
        </defs>

        {/* Warm wall */}
        <rect x="0" y="0" width="430" height="585" fill="url(#wallGrad)" />

        {/* Subtle wall wainscoting */}
        <rect x="0" y="458" width="430" height="122" fill={c.wainscotBg} />
        <rect x="0" y="453" width="430" height="9" fill={c.wainscotTrim} />
        {[24, 118, 212, 306].map((x) => (
          <rect
            key={x}
            x={x}
            y="476"
            width="76"
            height="86"
            rx="6"
            fill="none"
            stroke={c.wainscotTrim}
            strokeWidth="2.5"
            opacity="0.7"
          />
        ))}
        <rect x="0" y="576" width="430" height="18" fill={c.baseboard} />

        {/* Arched daylight window */}
        <rect x="31" y="129" width="172" height="220" rx="86" fill={c.windowFrame} />
        <g clipPath="url(#winClip)">
          <rect x="40" y="138" width="154" height="202" fill="url(#skyGrad)" />
          <circle cx="146" cy="196" r="24" fill={c.sunColor} />
          <g fill={c.cloudColor} opacity="0.92">
            <ellipse cx="86" cy="236" rx="28" ry="12" />
            <ellipse cx="104" cy="228" rx="18" ry="11" />
            <ellipse cx="152" cy="274" rx="24" ry="10" />
          </g>
          <rect x="114" y="138" width="6" height="202" fill={c.windowFrame} />
          <rect x="40" y="246" width="154" height="6" fill={c.windowFrame} />
        </g>

        {/* Soft curtains */}
        <path d="M24 176 Q46 250 32 356 L62 356 Q56 260 66 176 Z" fill={c.curtainPrimary} />
        <path d="M36 182 Q48 250 42 354" stroke={c.curtainFold} strokeWidth="4" fill="none" />
        <path d="M210 176 Q188 250 202 356 L172 356 Q178 260 168 176 Z" fill={c.curtainPrimary} />
        <path d="M198 182 Q186 250 192 354" stroke={c.curtainFold} strokeWidth="4" fill="none" />
        <rect x="26" y="346" width="182" height="14" rx="7" fill={c.windowSill} />

        {/* Cozy framed heart picture on right wall */}
        <rect x="278" y="198" width="98" height="114" rx="12" fill={c.frameWood} />
        <rect x="288" y="208" width="78" height="94" rx="6" fill={c.frameArtBg} />
        <path
          d="M327 272 C327 272 303 255 303 240 C303 231 310 226 317 226 C322 226 325 229 327 232 C329 229 332 226 337 226 C344 226 351 231 351 240 C351 255 327 272 327 272 Z"
          fill={c.frameHeart}
        />

        {/* Mini wall shelf with succulent */}
        <rect x="264" y="366" width="128" height="10" rx="5" fill={c.windowSill} />
        <rect x="314" y="340" width="28" height="26" rx="6" fill={c.potColor} />
        <ellipse cx="328" cy="336" rx="11" ry="8" fill={c.plantLight} />
        <ellipse cx="319" cy="338" rx="8" ry="6" fill={c.plantDark} />
        <ellipse cx="337" cy="338" rx="8" ry="6" fill={c.plantDark} />

        {/* Wooden floor */}
        <rect x="0" y="594" width="430" height="338" fill="url(#floorGrad)" />
        {[640, 694, 756, 826].map((y) => (
          <line key={y} x1="0" y1={y} x2="430" y2={y} stroke={c.floorLine} strokeWidth="2" opacity="0.28" />
        ))}
        {[-30, 82, 215, 348, 460].map((bx, i) => (
          <line
            key={i}
            x1={215 + (bx - 215) * 0.65}
            y1="594"
            x2={bx + (bx - 215) * 0.8}
            y2="932"
            stroke={c.floorLine}
            strokeWidth="2"
            opacity="0.22"
          />
        ))}

        {/* Warm diagonal sunbeam */}
        <polygon points="48,176 186,176 372,718 110,742" fill={c.sunbeamColor} />

        {/* Cozy woven oval rug */}
        <ellipse cx="215" cy="702" rx="168" ry="64" fill={c.shadowColor} />
        <ellipse cx="215" cy="696" rx="164" ry="60" fill={c.rugOuter} />
        <ellipse cx="215" cy="696" rx="132" ry="47" fill={c.rugMid} />
        <ellipse cx="215" cy="696" rx="92" ry="32" fill={c.rugInner} opacity="0.88" />
        <ellipse cx="215" cy="696" rx="64" ry="21" fill={c.rugMid} opacity="0.92" />

        {/* Corner potted plant (left) */}
        <g transform="translate(10, 488)">
          <ellipse cx="42" cy="148" rx="34" ry="10" fill={c.shadowColor} />
          <path d="M40 94 C12 72 8 34 28 22 C44 12 52 54 44 94 Z" fill={c.plantDark} />
          <path d="M44 94 C72 68 78 28 60 18 C44 10 36 52 44 94 Z" fill={c.plantLight} />
          <path d="M42 94 C20 88 -4 62 4 46 C14 32 38 62 42 94 Z" fill={c.plantLight} />
          <path d="M44 94 C64 88 86 64 78 50 C68 38 48 64 44 94 Z" fill={c.plantDark} />
          <path d="M18 92 L66 92 L59 144 C59 148 53 150 42 150 C31 150 25 148 25 144 Z" fill={c.potColor} />
          <rect x="13" y="84" width="58" height="14" rx="7" fill={c.potRim} />
        </g>
      </svg>
    </div>
  );
}

