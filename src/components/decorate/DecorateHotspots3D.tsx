import { Html } from '@react-three/drei';
import { DECORATE_CONFIG } from '../../config/decorateConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { ActiveRoom } from '../../types/game';
import { AnyGameIcon } from '../shared/AnyGameIcon';

interface DecorateHotspots3DProps {
  activeRoom: ActiveRoom;
  selectedSlot: string | null;
  onSelectSlot: (slot: string) => void;
}

/**
 * 3D-pinned glossy circular furniture pointer buttons rendered ONLY in Decorate Mode.
 * Uses `<Html center zIndexRange={[15, 0]}>` so pins stay crisply below top/bottom UI chrome (`z-30`).
 */
export function DecorateHotspots3D({ activeRoom, selectedSlot, onSelectSlot }: DecorateHotspots3DProps) {
  const hotspots = DECORATE_CONFIG.rooms[activeRoom].hotspots;
  const g = THEME_CONFIG.gameHud;
  const cozy = THEME_CONFIG.cozyPalette;

  return (
    <group name="DecorateHotspots3D">
      {hotspots.map((spot) => {
        const isSelected = selectedSlot === spot.slot;
        return (
          <Html
            key={`${activeRoom}-${spot.slot}`}
            position={spot.position}
            center
            zIndexRange={[15, 0]}
          >
            <button
              type="button"
              aria-label={`Customize ${spot.label}`}
              aria-pressed={isSelected}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onSelectSlot(spot.slot);
              }}
              className="group flex -translate-y-4 flex-col items-center select-none focus:outline-none"
            >
              <span
                className="mb-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[9px] font-extrabold leading-none shadow-sm transition-all"
                style={{
                  backgroundColor: isSelected ? cozy.cocoa : 'rgba(255, 249, 238, 0.94)',
                  color: isSelected ? cozy.cream : cozy.cocoa,
                  border: `1px solid ${isSelected ? cozy.cream : 'rgba(196, 154, 112, 0.6)'}`
                }}
              >
                {spot.label}
              </span>

              <span className="relative flex items-center justify-center">
                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="absolute h-[50px] w-[50px] animate-ping rounded-full opacity-45"
                    style={{ backgroundColor: cozy.honeyLight }}
                  />
                )}
                <span
                  className="glossy-circle flex h-[40px] w-[40px] items-center justify-center transition-transform duration-150 group-hover:scale-105 group-active:scale-95"
                  style={{
                    background: isSelected
                      ? g.shopBg
                      : 'linear-gradient(180deg, #FFFDF5 0%, #F5E5CE 100%)',
                    boxShadow: isSelected ? g.activeGlow : undefined,
                    transform: isSelected ? 'scale(1.12)' : 'scale(1)'
                  }}
                >
                  <span className="glossy-sheen" />
                  <AnyGameIcon
                    icon={spot.iconPath}
                    size={21}
                    color={isSelected ? cozy.cream : cozy.cocoa}
                    className="game-icon-shadow relative z-10"
                  />
                </span>
              </span>

              {/* Subtle downward pointer stem & anchor ring pointing at the 3D furniture */}
              <span
                aria-hidden="true"
                className="h-[10px] w-[2.5px] rounded-full"
                style={{
                  backgroundColor: isSelected ? cozy.honey : 'rgba(255, 246, 229, 0.92)',
                  boxShadow: '0 1px 2px rgba(51, 34, 25, 0.4)'
                }}
              />
              <span
                aria-hidden="true"
                className="h-[9px] w-[9px] rounded-full border-2 shadow-sm"
                style={{
                  borderColor: isSelected ? cozy.cream : cozy.cocoa,
                  backgroundColor: isSelected ? cozy.honey : 'rgba(255, 249, 238, 0.9)'
                }}
              />
            </button>
          </Html>
        );
      })}
    </group>
  );
}

