import React, { useState } from 'react';
import { Competition } from '../types';
import {
  Calendar,
  Clock,
  MapPin,
  Trophy,
  Users,
  ChevronRight,
  X,
  ArrowRight,
} from 'lucide-react';

interface UpcomingOlympiadAlertProps {
  competitions: Competition[];
  onSelectCompetition: (comp: Competition) => void;
  onNavigateToCompetitions?: () => void;
}

export function getRemainingDays(dateStr: string): number {
  try {
    const target = new Date(dateStr);
    target.setHours(0, 0, 0, 0);
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const diffTime = target.getTime() - now.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  } catch {
    return 999;
  }
}

export const UpcomingOlympiadAlert: React.FC<UpcomingOlympiadAlertProps> = ({
  competitions,
  onSelectCompetition,
  onNavigateToCompetitions,
}) => {
  const [isDismissed, setIsDismissed] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);

  // Filter competitions starting in 0 to 3 days
  const upcomingComps = competitions.filter((comp) => {
    const days = getRemainingDays(comp.date);
    return days >= 0 && days <= 3;
  });

  if (upcomingComps.length === 0 || isDismissed) {
    return null;
  }

  const primaryComp = upcomingComps[0];
  const remainingDays = getRemainingDays(primaryComp.date);

  const getDaysLabel = (days: number) => {
    if (days === 0) return 'Şugün başlaýar!';
    if (days === 1) return 'Ertir başlaýar (1 gün galdy)!';
    if (days === 2) return 'Başlamagyna 2 gün galdy!';
    return 'Başlamagyna 3 gün galdy!';
  };

  // Minimized Floating Pill
  if (isMinimized) {
    return (
      <div className="mb-6 animate-fade-in">
        <div className="flex items-center justify-between p-3 bg-gradient-to-r from-sky-500/10 via-blue-500/10 to-emerald-500/10 border border-sky-300 dark:border-sky-800/80 rounded-xl shadow-xs">
          <button
            onClick={() => setIsMinimized(false)}
            className="flex items-center gap-2 text-xs font-semibold text-sky-900 dark:text-sky-200 hover:underline cursor-pointer"
          >
            <Calendar className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <span>
              Ýatlatma: «{primaryComp.title}» ({getDaysLabel(remainingDays)})
            </span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsMinimized(false)}
              className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              Giňişleýin açmak
            </button>
            <button
              onClick={() => setIsDismissed(true)}
              className="p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
              title="Ýapmak"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mb-8 animate-fade-in">
      <div className="relative overflow-hidden rounded-2xl border border-sky-200 dark:border-sky-800/60 bg-gradient-to-r from-sky-50/90 via-slate-50 to-emerald-50/40 dark:from-sky-950/40 dark:via-neutral-900 dark:to-emerald-950/20 p-5 sm:p-6 shadow-sm backdrop-blur-md">
        {/* Soft Background Glow Elements */}
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-sky-400/15 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-44 h-44 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          {/* Left Content Column */}
          <div className="space-y-3 flex-1">
            {/* Header pill badges */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-sky-700 dark:bg-sky-600 text-white shadow-xs">
                <Calendar className="w-3.5 h-3.5" />
                <span>Ýatlatma: Golaýlaşýan bäsleşik</span>
              </span>

              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-100 text-sky-800 dark:bg-sky-950/80 dark:text-sky-300 border border-sky-200 dark:border-sky-800/50">
                <Clock className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                <span>{getDaysLabel(remainingDays)}</span>
              </span>

              <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-neutral-200/80 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                {primaryComp.level} derejeli
              </span>
            </div>

            {/* Title */}
            <div>
              <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-neutral-900 dark:text-neutral-50 font-display leading-tight">
                {primaryComp.title}
              </h2>
              <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-1 line-clamp-2">
                {primaryComp.description ||
                  'Bäsleşigiň başlamagyna 3 gün galdy. Zehinli talyplaryň we toparlaryň taýýarlyk derejesi jemlenýär.'}
              </p>
            </div>

            {/* Quick Metadata Info */}
            <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-700 dark:text-neutral-300 pt-1">
              <div className="flex items-center gap-1.5 font-semibold text-sky-700 dark:text-sky-400">
                <Calendar className="w-4 h-4 shrink-0" />
                <span>Geçirilýän senesi: {primaryComp.date}</span>
              </div>

              {primaryComp.location && (
                <div className="flex items-center gap-1.5 font-medium">
                  <MapPin className="w-4 h-4 text-neutral-400 shrink-0" />
                  <span>{primaryComp.location}</span>
                </div>
              )}

              {primaryComp.supervisorName && (
                <div className="flex items-center gap-1.5 font-medium">
                  <Users className="w-4 h-4 text-neutral-400 shrink-0" />
                  <span>Ýolbaşçy: {primaryComp.supervisorName}</span>
                </div>
              )}
            </div>
          </div>

          {/* Right Action Buttons Column */}
          <div className="flex flex-row sm:flex-col lg:flex-row items-center gap-2.5 shrink-0 pt-2 lg:pt-0">
            <button
              onClick={() => onSelectCompetition(primaryComp)}
              className="flex-1 sm:flex-none px-4 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Trophy className="w-4 h-4" />
              <span>Gatnaşyjylary Gör</span>
              <ChevronRight className="w-4 h-4" />
            </button>

            {onNavigateToCompetitions && (
              <button
                onClick={onNavigateToCompetitions}
                className="flex-1 sm:flex-none px-4 py-2.5 text-xs font-semibold text-neutral-800 dark:text-neutral-200 bg-white dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 border border-neutral-300 dark:border-neutral-700 rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Ähli Bäsleşikler</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              onClick={() => setIsMinimized(true)}
              className="p-2 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
              title="Kiçeltmek"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* If there are more upcoming competitions starting within 3 days */}
        {upcomingComps.length > 1 && (
          <div className="mt-4 pt-3 border-t border-sky-200 dark:border-sky-800/60 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-sky-800 dark:text-sky-300">
              Şeýle hem ýene {upcomingComps.length - 1} sany bäsleşigiň başlamagyna 3 gün galdy:
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {upcomingComps.slice(1).map((c) => (
                <button
                  key={c.id}
                  onClick={() => onSelectCompetition(c)}
                  className="px-2.5 py-1 rounded-lg bg-white/90 dark:bg-neutral-800/80 hover:bg-white text-[11px] font-semibold text-neutral-800 dark:text-neutral-200 border border-sky-200 dark:border-neutral-700 transition-colors cursor-pointer"
                >
                  {c.title} ({getDaysLabel(getRemainingDays(c.date))})
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
