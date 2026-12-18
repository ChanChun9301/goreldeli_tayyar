import React from 'react';

/**
 * Subtle, print-safe Turkmen cultural background layer featuring
 * traditional "Sekizburçluk" (Oguz han 8-pointed star) and
 * "Türkmen Haly Göli" (stepped octagonal carpet medallion & goçak latticework).
 */
export const TurkmenBackdrop: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden no-print"
    >
      {/* Subtle architectural gradient wash */}
      <div
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(16,185,129,0.06),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(217,119,6,0.05),transparent_55%)] dark:bg-[radial-gradient(ellipse_at_top_right,rgba(16,185,129,0.08),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(245,158,11,0.06),transparent_55%)]"
      />

      {/* Repeating Turkmen Haly Göli & Sekizburçluk geometric SVG lattice */}
      <svg
        className="w-full h-full opacity-[0.055] dark:opacity-[0.075] text-emerald-800 dark:text-emerald-400"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="turkmen-gol-lattice"
            width="160"
            height="160"
            patternUnits="userSpaceOnUse"
          >
            {/* Outer diamond carpet lattice (Haly gözenegi) */}
            <path
              d="M80 4 L156 80 L80 156 L4 80 Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
            />
            <path
              d="M80 18 L142 80 L80 142 L18 80 Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.7"
              strokeDasharray="3 3"
            />

            {/* Traditional stepped Turkmen Göli octagon */}
            <polygon
              points="64,42 96,42 118,64 118,96 96,118 64,118 42,96 42,64"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
            />

            {/* Goçak / Ram's-horn stepped corner accents around göl */}
            <path
              d="M68 42 V32 H76 M92 42 V32 H84 M118 68 H128 V76 M118 92 H128 V84 M92 118 V128 H84 M68 118 V128 H76 M42 92 H32 V84 M42 68 H32 V76"
              fill="none"
              stroke="#b45309"
              strokeWidth="1.1"
            />

            {/* Central Oguz han 8-pointed star (Sekizburçluk) */}
            <rect
              x="65"
              y="65"
              width="30"
              height="30"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
            />
            <rect
              x="65"
              y="65"
              width="30"
              height="30"
              transform="rotate(45 80 80)"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
            />
            <circle
              cx="80"
              cy="80"
              r="5"
              fill="none"
              stroke="#b45309"
              strokeWidth="1"
            />

            {/* Corner small stars connecting neighboring göl medallions */}
            <path
              d="M0 10 L10 0 M150 0 L160 10 M0 150 L10 160 M150 160 L160 150"
              stroke="#b45309"
              strokeWidth="0.9"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#turkmen-gol-lattice)" />
      </svg>
    </div>
  );
};

/**
 * Clean horizontal Turkmen "haly nagşy / alaja" geometric border frieze
 * for subtle institutional section framing.
 */
export const TurkmenOrnamentStrip: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div
      aria-hidden="true"
      className={`w-full h-3 overflow-hidden select-none pointer-events-none no-print ${className}`}
    >
      <svg
        className="w-full h-full text-emerald-700/45 dark:text-emerald-400/40"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="turkmen-border-frieze"
            width="48"
            height="12"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M0 6 L6 1 L12 6 L6 11 Z M12 6 L18 1 L24 6 L18 11 Z M24 6 L30 1 L36 6 L30 11 Z M36 6 L42 1 L48 6 L42 11 Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
            />
            <circle cx="6" cy="6" r="1.4" fill="#d97706" />
            <circle cx="18" cy="6" r="1.4" fill="currentColor" />
            <circle cx="30" cy="6" r="1.4" fill="#d97706" />
            <circle cx="42" cy="6" r="1.4" fill="currentColor" />
          </pattern>
        </defs>
        <rect width="100%" height="12" fill="url(#turkmen-border-frieze)" />
      </svg>
    </div>
  );
};
