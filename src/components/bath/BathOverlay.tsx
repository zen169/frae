import { ArrowLeft } from 'lucide-react';
import type { SoapDef } from '../../config/bathroomConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { ActiveSoapDragRef } from '../../hooks/useBathSession';
import { BathSoapTray } from './BathSoapTray';

interface BathOverlayProps {
  activeSoap: SoapDef;
  soapDragRef: React.MutableRefObject<ActiveSoapDragRef | null>;
  onSelectSoap: (id: SoapDef['id']) => void;
  onClose: () => void;
}

/**
 * Minimal Bathtub Mode HUD (TopHud & bottom ActionBar remain visible):
 * clean floating Exit/Done pill tucked below TopHud + background-free floating soap bars.
 */
export function BathOverlay({ activeSoap, soapDragRef, onSelectSoap, onClose }: BathOverlayProps) {
  const g = THEME_CONFIG.gameHud;
  const cozy = THEME_CONFIG.cozyPalette;
  const hud = THEME_CONFIG.hud;

  return (
    <>
      <button
        type="button"
        onClick={onClose}
        aria-label="Exit bath"
        className="pointer-events-auto absolute left-3 top-[calc(90px+env(safe-area-inset-top,0px))] z-20 flex h-[38px] items-center gap-1 rounded-full border px-3 text-xs font-bold shadow-md transition active:scale-95"
        style={{ background: g.noteBg, borderColor: hud.border, color: cozy.cocoa }}
      >
        <ArrowLeft className="h-[16px] w-[16px]" strokeWidth={2.6} />
        <span>Done</span>
      </button>

      <BathSoapTray
        activeSoap={activeSoap}
        soapDragRef={soapDragRef}
        onSelectSoap={onSelectSoap}
      />
    </>
  );
}
