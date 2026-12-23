import { THEME_CONFIG } from '../../config/themeConfig';
import type { ActiveRoom, EquippedRoom } from '../../types/game';

interface RoomBackdropProps {
  isSleeping?: boolean;
  activeRoom?: ActiveRoom;
  equippedRoom?: EquippedRoom;
}

/**
 * Illustrated 2D cozy room backdrop with sleep-mode dimming & equipped 2D room upgrades.
 */
export function RoomBackdrop({ isSleeping = false, activeRoom = 'house', equippedRoom }: RoomBackdropProps) {
  const c = THEME_CONFIG.room;
  const winTheme = isSleeping ? 'window_starry' : equippedRoom?.windowTheme;
  const skyTop = winTheme === 'window_starry' ? c.nightSkyTop : winTheme === 'window_sunset' ? '#FF9A76' : c.skyTop;
  const skyBot = winTheme === 'window_starry' ? c.nightSkyBottom : winTheme === 'window_sunset' ? '#FFE2B3' : c.skyBottom;

  const rugOuter = equippedRoom?.rug === 'rug_heart' ? '#F4A9B8' : equippedRoom?.rug === 'rug_mint' ? '#76AF83' : c.rugOuter;
  const rugMid = equippedRoom?.rug === 'rug_heart' ? '#FFF2F5' : equippedRoom?.rug === 'rug_mint' ? '#EAF7EE' : c.rugMid;
  const rugInner = equippedRoom?.rug === 'rug_heart' ? '#E8738E' : equippedRoom?.rug === 'rug_mint' ? '#4F8B62' : c.rugInner;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <svg viewBox="0 0 430 932" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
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
            <stop offset="0%" stopColor={skyTop} />
            <stop offset="100%" stopColor={skyBot} />
          </linearGradient>
          <clipPath id="winClip">
            <rect x="40" y="138" width="154" height="202" rx="77" />
          </clipPath>
        </defs>

        <rect x="0" y="0" width="430" height="585" fill="url(#wallGrad)" />
        <rect x="0" y="458" width="430" height="122" fill={c.wainscotBg} />
        <rect x="0" y="453" width="430" height="9" fill={c.wainscotTrim} />
        {[24, 118, 212, 306].map((x) => (
          <rect key={x} x={x} y="476" width="76" height="86" rx="6" fill="none" stroke={c.wainscotTrim} strokeWidth="2.5" opacity="0.7" />
        ))}
        <rect x="0" y="576" width="430" height="18" fill={c.baseboard} />

        {/* Arched window */}
        <rect x="31" y="129" width="172" height="220" rx="86" fill={c.windowFrame} />
        <g clipPath="url(#winClip)">
          <rect x="40" y="138" width="154" height="202" fill="url(#skyGrad)" />
          {winTheme === 'window_starry' ? (
            <>
              <circle cx="144" cy="192" r="20" fill={c.moonColor} />
              <circle cx="152" cy="186" r="17" fill={skyTop} />
              {[[76, 178], [108, 206], [84, 232], [160, 238], [128, 272]].map(([sx, sy], i) => (
                <circle key={i} cx={sx} cy={sy} r="3" fill={c.moonColor} opacity="0.95" />
              ))}
            </>
          ) : (
            <>
              <circle cx="146" cy={winTheme === 'window_sunset' ? 236 : 196} r="24" fill={c.sunColor} />
              <g fill={c.cloudColor} opacity="0.92">
                <ellipse cx="86" cy="236" rx="28" ry="12" />
                <ellipse cx="104" cy="228" rx="18" ry="11" />
                <ellipse cx="152" cy="274" rx="24" ry="10" />
              </g>
            </>
          )}
          <rect x="114" y="138" width="6" height="202" fill={c.windowFrame} />
          <rect x="40" y="246" width="154" height="6" fill={c.windowFrame} />
        </g>

        <path d="M24 176 Q46 250 32 356 L62 356 Q56 260 66 176 Z" fill={c.curtainPrimary} />
        <path d="M36 182 Q48 250 42 354" stroke={c.curtainFold} strokeWidth="4" fill="none" />
        <path d="M210 176 Q188 250 202 356 L172 356 Q178 260 168 176 Z" fill={c.curtainPrimary} />
        <path d="M198 182 Q186 250 192 354" stroke={c.curtainFold} strokeWidth="4" fill="none" />
        <rect x="26" y="346" width="182" height="14" rx="7" fill={c.windowSill} />

        {/* Framed heart picture */}
        <rect x="278" y="198" width="98" height="114" rx="12" fill={c.frameWood} />
        <rect x="288" y="208" width="78" height="94" rx="6" fill={c.frameArtBg} />
        <path
          d="M327 272 C327 272 303 255 303 240 C303 231 310 226 317 226 C322 226 325 229 327 232 C329 229 332 226 337 226 C344 226 351 231 351 240 C351 255 327 272 327 272 Z"
          fill={c.frameHeart}
        />

        {/* Mini wall shelf */}
        <rect x="264" y="366" width="128" height="10" rx="5" fill={c.windowSill} />
        <rect x="314" y="340" width="28" height="26" rx="6" fill={c.potColor} />
        <ellipse cx="328" cy="336" rx="11" ry="8" fill={c.plantLight} />
        <ellipse cx="319" cy="338" rx="8" ry="6" fill={c.plantDark} />
        <ellipse cx="337" cy="338" rx="8" ry="6" fill={c.plantDark} />

        {/* Equipped Fairy String Lights */}
        {equippedRoom?.lights === 'lights_fairy' && (
          <g>
            <path d="M0 112 Q215 178 430 112" stroke="#8C6A4A" strokeWidth="2.5" fill="none" />
            {[42, 102, 162, 215, 268, 328, 388].map((lx, i) => (
              <g key={i}>
                <circle cx={lx} cy={112 + Math.sin(((lx / 430) * Math.PI)) * 33} r="13" fill="#FFE599" opacity="0.34" />
                <circle cx={lx} cy={112 + Math.sin(((lx / 430) * Math.PI)) * 33} r="5.5" fill="#FFF3BF" />
              </g>
            ))}
          </g>
        )}

        {/* Wooden floor */}
        <rect x="0" y="594" width="430" height="338" fill="url(#floorGrad)" />
        {[640, 694, 756, 826].map((y) => (
          <line key={y} x1="0" y1={y} x2="430" y2={y} stroke={c.floorLine} strokeWidth="2" opacity="0.28" />
        ))}
        {!isSleeping && <polygon points="48,176 186,176 372,718 110,742" fill={c.sunbeamColor} />}

        {/* Cozy woven oval rug */}
        <ellipse cx="215" cy="702" rx="168" ry="64" fill={c.shadowColor} />
        <ellipse cx="215" cy="696" rx="164" ry="60" fill={rugOuter} />
        <ellipse cx="215" cy="696" rx="132" ry="47" fill={rugMid} />
        <ellipse cx="215" cy="696" rx="92" ry="32" fill={rugInner} opacity="0.88" />
        <ellipse cx="215" cy="696" rx="64" ry="21" fill={rugMid} opacity="0.92" />

        {/* Corner plant OR equipped Cozy Pet Bed */}
        {equippedRoom?.plant === 'plant_bed' ? (
          <g transform="translate(278, 560)">
            <ellipse cx="64" cy="62" rx="62" ry="24" fill={c.shadowColor} />
            <ellipse cx="64" cy="54" rx="60" ry="26" fill="#E7A894" />
            <ellipse cx="64" cy="50" rx="44" ry="18" fill="#FFF5EB" />
          </g>
        ) : (
          <g transform="translate(10, 488)">
            <ellipse cx="42" cy="148" rx="34" ry="10" fill={c.shadowColor} />
            <path d="M40 94 C12 72 8 34 28 22 C44 12 52 54 44 94 Z" fill={c.plantDark} />
            <path d="M44 94 C72 68 78 28 60 18 C44 10 36 52 44 94 Z" fill={c.plantLight} />
            <path d="M42 94 C20 88 -4 62 4 46 C14 32 38 62 42 94 Z" fill={c.plantLight} />
            <path d="M44 94 C64 88 86 64 78 50 C68 38 48 64 44 94 Z" fill={c.plantDark} />
            <path d="M18 92 L66 92 L59 144 C59 148 53 150 42 150 C31 150 25 148 25 144 Z" fill={c.potColor} />
            <rect x="13" y="84" width="58" height="14" rx="7" fill={c.potRim} />
          </g>
        )}
      </svg>

      {/* Subtle room ambiance tints (kitchen warmth, toilet mist) */}
      {!isSleeping && activeRoom === 'kitchen' && (
        <div
          className="absolute inset-0 transition-opacity duration-300"
          style={{ backgroundColor: THEME_CONFIG.gameHud.kitchenTint }}
        />
      )}
      {!isSleeping && activeRoom === 'toilet' && (
        <div
          className="absolute inset-0 transition-opacity duration-300"
          style={{ backgroundColor: THEME_CONFIG.gameHud.toiletTint }}
        />
      )}

      {/* Cozy starry night dimming overlay for Sleep Mode */}
      {isSleeping && (
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            background: `radial-gradient(circle at 50% 62%, ${c.lampGlow}, ${c.nightOverlay} 68%)`
          }}
        />
      )}
    </div>
  );
}
