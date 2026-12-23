/** Crisp inline SVG silhouettes for bottom navigation buttons. */
export function HappyFaceIcon({ faceColor, strokeColor }: { faceColor: string; strokeColor: string }) {
  return (
    <svg viewBox="0 0 28 28" className="h-[29px] w-[29px]" aria-hidden="true">
      <circle cx="14" cy="14" r="11.5" fill={faceColor} />
      <circle cx="10.1" cy="11.4" r="1.75" fill={strokeColor} />
      <circle cx="17.9" cy="11.4" r="1.75" fill={strokeColor} />
      <path d="M9.4 16.2 Q14 20.6 18.6 16.2" fill="none" stroke={strokeColor} strokeWidth="2.3" strokeLinecap="round" />
    </svg>
  );
}

export function ForkSpoonIcon({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 28 28" className="h-[28px] w-[28px]" fill={color} aria-hidden="true">
      <rect x="6.5" y="4" width="1.8" height="7" rx="0.9" />
      <rect x="9.6" y="4" width="1.8" height="7" rx="0.9" />
      <rect x="12.7" y="4" width="1.8" height="7" rx="0.9" />
      <path d="M6.5 9.5 H14.5 V11.4 A3.5 3.5 0 0 1 11.7 14.8 V23 A1.2 1.2 0 0 1 9.3 23 V14.8 A3.5 3.5 0 0 1 6.5 11.4 Z" />
      <ellipse cx="19.5" cy="9.2" rx="3.4" ry="5.1" />
      <rect x="18.3" y="13.5" width="2.4" height="10.6" rx="1.2" />
    </svg>
  );
}

export function ToiletIcon({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 28 28" className="h-[28px] w-[28px]" fill={color} aria-hidden="true">
      <rect x="6.5" y="4.5" width="6.2" height="10.2" rx="1.8" />
      <rect x="12.4" y="12.6" width="10.1" height="2.4" rx="1.2" />
      <path d="M12.2 15.6 H21.6 C21.2 19.6 18.6 21.3 15.4 21.3 H12.2 Z" />
      <path d="M10.4 20.6 H16.8 L17.8 24 H8.8 Z" />
    </svg>
  );
}

export function ArmchairIcon({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 28 28" className="h-[27px] w-[27px]" fill={color} aria-hidden="true">
      <path d="M7 9.2 A4 4 0 0 1 11 5.2 H17 A4 4 0 0 1 21 9.2 V13.4 H19.2 A3.2 3.2 0 0 0 16.5 16 H11.5 A3.2 3.2 0 0 0 8.8 13.4 H7 Z" />
      <rect x="4" y="12.2" width="4.4" height="7.6" rx="2.1" />
      <rect x="19.6" y="12.2" width="4.4" height="7.6" rx="2.1" />
      <rect x="7.6" y="15.2" width="12.8" height="4.8" rx="1.8" />
      <rect x="7" y="19.4" width="2.4" height="3.8" rx="1" />
      <rect x="18.6" y="19.4" width="2.4" height="3.8" rx="1" />
    </svg>
  );
}

