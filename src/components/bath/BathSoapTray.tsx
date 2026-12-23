import { useRef, useState } from 'react';
import { BATHROOM_CONFIG, type SoapDef } from '../../config/bathroomConfig';
import type { ActiveSoapDragRef } from '../../hooks/useBathSession';

interface BathSoapTrayProps {
  activeSoap: SoapDef;
  soapDragRef: React.MutableRefObject<ActiveSoapDragRef | null>;
  onSelectSoap: (id: SoapDef['id']) => void;
}

function SoapBarArt({ soap, size = 'md' }: { soap: SoapDef; size?: 'md' | 'lg' }) {
  const cls = size === 'lg' ? 'h-[48px] w-[70px]' : 'h-[40px] w-[58px]';
  return (
    <div
      className={`relative overflow-hidden rounded-[17px] ${cls}`}
      style={{
        background: `linear-gradient(155deg, ${soap.highlight} 0%, ${soap.color} 44%, ${soap.shadow} 100%)`,
        border: '1.5px solid rgba(255,255,255,0.68)',
        boxShadow: 'inset 0 3px 5px rgba(255,255,255,0.58), inset 0 -5px 8px rgba(0,0,0,0.22), 0 8px 16px rgba(24,44,68,0.34)'
      }}
    >
      <div className="absolute left-[14%] right-[14%] top-[12%] h-[30%] rounded-full bg-white/45 blur-[1px]" />
      <div className="absolute inset-x-[20%] bottom-[22%] top-[44%] rounded-[10px] border border-white/30" />
    </div>
  );
}

/**
 * Pure background-free floating 4 colored soap bars positioned cleanly above bottom `ActionBar`,
 * matching the borderless floating look of `KitchenPantryGrid.tsx`.
 */
export function BathSoapTray({ activeSoap, soapDragRef, onSelectSoap }: BathSoapTrayProps) {
  const [dragSoap, setDragSoap] = useState<{ soap: SoapDef; x: number; y: number } | null>(null);
  const pointerIdRef = useRef<number | null>(null);

  const handleSoapDown = (soap: SoapDef) => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    onSelectSoap(soap.id);
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    soapDragRef.current = { active: true, clientX: e.clientX, clientY: e.clientY, soap };
    setDragSoap({ soap, x: e.clientX, y: e.clientY });
  };

  const handleSoapMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (pointerIdRef.current === null || e.pointerId !== pointerIdRef.current || !soapDragRef.current) return;
    e.preventDefault();
    soapDragRef.current.clientX = e.clientX;
    soapDragRef.current.clientY = e.clientY;
    setDragSoap({ soap: soapDragRef.current.soap, x: e.clientX, y: e.clientY });
  };

  const handleSoapUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (pointerIdRef.current === null || e.pointerId !== pointerIdRef.current) return;
    pointerIdRef.current = null;
    soapDragRef.current = null;
    setDragSoap(null);
  };

  return (
    <>
      <div
        className="pointer-events-none absolute inset-x-0 bottom-[calc(88px+env(safe-area-inset-bottom,0px))] z-20 px-3"
        aria-label="Soap bars"
      >
        <div className="pointer-events-auto mx-auto flex w-fit items-center justify-center gap-4 px-1 py-1">
          {BATHROOM_CONFIG.soaps.map((soap) => {
            const active = activeSoap.id === soap.id;
            const dragging = dragSoap?.soap.id === soap.id;
            return (
              <button
                key={soap.id}
                type="button"
                aria-label={soap.name}
                aria-pressed={active}
                onPointerDown={handleSoapDown(soap)}
                onPointerMove={handleSoapMove}
                onPointerUp={handleSoapUp}
                onPointerCancel={handleSoapUp}
                className={`touch-none select-none rounded-[20px] bg-transparent p-0 transition-transform ${
                  dragging
                    ? 'scale-90 opacity-35'
                    : active
                      ? '-translate-y-1 scale-110'
                      : 'hover:scale-105 active:scale-95'
                } cursor-grab active:cursor-grabbing`}
                style={active && !dragging ? { filter: `drop-shadow(0 0 8px ${soap.color})` } : undefined}
              >
                <SoapBarArt soap={soap} />
              </button>
            );
          })}
        </div>
      </div>

      {dragSoap && (
        <div
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 rotate-[-14deg]"
          style={{ left: dragSoap.x, top: dragSoap.y }}
        >
          <SoapBarArt soap={dragSoap.soap} size="lg" />
        </div>
      )}
    </>
  );
}

