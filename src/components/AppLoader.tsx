import React from 'react';
import { TurkmenLogo } from './TurkmenLogo';

interface AppLoaderProps {
  message?: string;
  subMessage?: string;
}

export const AppLoader: React.FC<AppLoaderProps> = ({
  message = 'Maglumat binýady ýüklenýär...',
  subMessage = 'Göreldeli zehinli ýaşlaryň we mugallymlaryň sanawy',
}) => {
  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 flex flex-col items-center justify-center p-6 select-none transition-colors duration-300">
      <div className="relative flex flex-col items-center max-w-sm text-center space-y-6">
        {/* Large 8-Pointed Turkmen Star Logo with Animated Radial Pulse */}
        <div className="relative flex items-center justify-center">
          {/* Subtle spinning glow halo */}
          <div className="absolute w-72 h-72 rounded-full bg-emerald-500/15 dark:bg-emerald-400/10 blur-2xl animate-pulse"></div>

          {/* Large Turkmen 8-pointed star */}
          <div className="relative transition-transform duration-700 hover:scale-105">
            <TurkmenLogo size={224} showText={false} />
          </div>
        </div>

        {/* Title & Brand */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-wider text-emerald-900 dark:text-emerald-400 font-display">
              GÖRELDELI
            </h1>
            <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-widest px-1.5 py-0.5 rounded border border-amber-500/30 bg-amber-500/10">
              TKM
            </span>
          </div>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
            {subMessage}
          </p>
        </div>

        {/* Animated Emerald Progress Bar */}
        <div className="w-48 space-y-2">
          <div className="h-1.5 w-full bg-neutral-200 dark:bg-neutral-800 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-emerald-600 via-teal-400 to-emerald-500 rounded-full animate-[progress_1.5s_ease-in-out_infinite]"
                 style={{ width: '60%' }}></div>
          </div>
          <p className="text-[11px] text-neutral-400 dark:text-neutral-500 font-mono">
            {message}
          </p>
        </div>
      </div>
    </div>
  );
};
