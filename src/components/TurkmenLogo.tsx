import React, { useState, useEffect } from 'react';
import { DEFAULT_SYSTEM_LOGO_URL, getSystemLogo } from '../lib/sqlite';

interface TurkmenLogoProps {
  className?: string;
  size?: number;
  showText?: boolean;
  logoUrl?: string;
}

export const TurkmenLogo: React.FC<TurkmenLogoProps> = ({
  className = '',
  size = 40,
  showText = true,
  logoUrl,
}) => {
  const [storedLogoUrl, setStoredLogoUrl] = useState<string>(DEFAULT_SYSTEM_LOGO_URL);
  const [imgError, setImgError] = useState<boolean>(false);

  useEffect(() => {
    if (logoUrl !== undefined) {
      setImgError(false);
      return;
    }
    let active = true;

    const loadLogo = async () => {
      const url = await getSystemLogo();
      if (active) {
        setStoredLogoUrl(url || DEFAULT_SYSTEM_LOGO_URL);
        setImgError(false);
      }
    };

    void loadLogo();

    const handleSettingsUpdate = (e: Event) => {
      const detail = (e as CustomEvent<{ key?: string; value?: string }>).detail;
      if (!detail || detail.key === 'system_logo_url') {
        if (detail && typeof detail.value === 'string') {
          setStoredLogoUrl(detail.value.trim() || DEFAULT_SYSTEM_LOGO_URL);
          setImgError(false);
        } else {
          void loadLogo();
        }
      }
    };

    window.addEventListener('goreldeli-settings-updated', handleSettingsUpdate);
    return () => {
      active = false;
      window.removeEventListener('goreldeli-settings-updated', handleSettingsUpdate);
    };
  }, [logoUrl]);

  const candidateUrl =
    logoUrl !== undefined
      ? logoUrl.trim() || DEFAULT_SYSTEM_LOGO_URL
      : storedLogoUrl.trim() || DEFAULT_SYSTEM_LOGO_URL;

  const activeSrc = imgError ? DEFAULT_SYSTEM_LOGO_URL : candidateUrl;

  return (
    <div className={`flex items-center gap-3 select-none ${className}`}>
      {/* Official System PNG Logo */}
      <div
        className="relative flex items-center justify-center shrink-0 transition-transform duration-300 hover:scale-105"
        style={{ width: size, height: size }}
      >
        <img
          src={activeSrc}
          alt="Göreldeli ulgamynyň resmi PNG logosy"
          referrerPolicy="no-referrer"
          onError={() => {
            if (activeSrc !== DEFAULT_SYSTEM_LOGO_URL) {
              setImgError(true);
            }
          }}
          className="w-full h-full object-contain drop-shadow-md"
        />
      </div>

      {showText && (
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5 leading-none">
            <span className="text-xl font-extrabold tracking-wider text-emerald-900 dark:text-emerald-400 font-display">
              GÖRELDELI
            </span>
            <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-widest px-1 py-0.5 rounded border border-amber-500/20 bg-amber-500/5">
              TKM
            </span>
          </div>
          <span className="hidden sm:inline-block text-[11px] text-neutral-500 dark:text-neutral-400 font-medium tracking-tight mt-0.5 whitespace-nowrap">
            Zehinli Ýaşlar we Bäsleşikler Binýady
          </span>
        </div>
      )}
    </div>
  );
};
