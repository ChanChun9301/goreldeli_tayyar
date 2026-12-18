import React, { useState } from 'react';
import { MemorialVideo } from '../types';
import {
  Play,
  X,
  Video,
  Film,
  Calendar,
  Sparkles,
  ExternalLink,
  Clock,
  AlertCircle,
  Plus,
} from 'lucide-react';
import { ModalPortal, useModalBehavior } from './Modal';
import { validateVideoSource } from '../lib/mediaValidation';

const FALLBACK_THUMB = '/assets/images/hero_students_award_1791991763853.jpg';

interface VideoGalleryProps {
  videos: MemorialVideo[];
  title?: string;
  subtitle?: string;
  isCompact?: boolean;
  onOpenAdminMedia?: () => void;
}

export const VideoGallery: React.FC<VideoGalleryProps> = ({
  videos,
  title = 'Dabara Wideo Ýazgylary',
  subtitle = 'Ýeňijileri sylaglandyryş we bäsleşik pursatlaryndan wideo ýazgylar',
  isCompact = false,
  onOpenAdminMedia,
}) => {
  const [activeVideo, setActiveVideo] = useState<MemorialVideo | null>(null);
  useModalBehavior(Boolean(activeVideo), () => setActiveVideo(null));

  if (!videos || videos.length === 0) {
    return (
      <div className="p-8 text-center bg-white dark:bg-neutral-900 rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-800 text-neutral-500 text-xs space-y-2.5">
        <Video className="w-8 h-8 text-neutral-400 mx-auto opacity-60" />
        <p className="font-semibold text-neutral-700 dark:text-neutral-300">
          {isCompact
            ? 'Bu bäsleşik üçin wideo ýazgy heniz ýüklenmedi.'
            : 'Dabaraly wideo ýazgylar heniz goşulmady.'}
        </p>
        <p className="text-[11px] text-neutral-400">
          Admin panelinden YouTube, Vimeo ýa-da MP4/WebM wideo faýlyny ýükläp bilersiňiz.
        </p>
        {onOpenAdminMedia && (
          <button
            type="button"
            onClick={onOpenAdminMedia}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 mt-1 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-xl text-xs transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Wideo Ýazgy Goşmak</span>
          </button>
        )}
      </div>
    );
  }

  const activeValidation = activeVideo ? validateVideoSource(activeVideo.url) : null;

  return (
    <div className="space-y-4">
      {/* Header (only when not compact) */}
      {!isCompact && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-100 dark:border-neutral-800 pb-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
              <Film className="w-4 h-4" />
              <span>Wideo Galereýa</span>
            </div>
            <h3 className="text-xl font-extrabold text-neutral-900 dark:text-neutral-100 font-display mt-0.5">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">{subtitle}</p>
            )}
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-900/50 rounded-lg self-start sm:self-auto">
            {videos.length} sany wideo ýazgy
          </span>
        </div>
      )}

      {/* Videos Grid */}
      <div
        className={
          isCompact
            ? 'grid grid-cols-1 sm:grid-cols-2 gap-3.5'
            : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5'
        }
      >
        {videos.map((vid, idx) => {
          const check = validateVideoSource(vid.url);
          const defaultThumb = vid.thumbnailUrl || check.autoThumbnailUrl || FALLBACK_THUMB;

          return (
            <div
              key={vid.id || idx}
              onClick={() => setActiveVideo(vid)}
              className="group bg-white dark:bg-neutral-900 border border-neutral-200/90 dark:border-neutral-800 hover:border-rose-500/60 dark:hover:border-rose-500/60 rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-all duration-300 flex flex-col cursor-pointer"
            >
              {/* Thumbnail Container */}
              <div className="relative aspect-video w-full bg-neutral-950 overflow-hidden">
                <img
                  src={defaultThumb}
                  alt={vid.title}
                  onError={(e) => {
                    if (e.currentTarget.src !== FALLBACK_THUMB) {
                      e.currentTarget.src = FALLBACK_THUMB;
                    }
                  }}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-85 group-hover:opacity-100"
                  referrerPolicy="no-referrer"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />

                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-12 h-12 rounded-full bg-rose-600/90 group-hover:bg-rose-600 text-white flex items-center justify-center shadow-lg transform group-hover:scale-110 transition-all duration-300">
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                  </div>
                </div>

                {/* Duration Badge */}
                <div className="absolute bottom-2.5 right-2.5 px-2 py-0.5 bg-black/80 backdrop-blur-xs text-white text-[10px] font-mono font-semibold rounded-md flex items-center gap-1">
                  <Clock className="w-3 h-3 text-rose-400" />
                  <span>{vid.duration || '04:15'}</span>
                </div>

                {/* Source Badge */}
                <div className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-rose-600/90 text-white text-[10px] font-bold uppercase tracking-wider rounded-md flex items-center gap-1">
                  <Film className="w-3 h-3" />
                  <span>
                    {check.kind === 'youtube'
                      ? 'YouTube'
                      : check.kind === 'vimeo'
                      ? 'Vimeo'
                      : check.isValid
                      ? 'HD Wideo'
                      : 'Barlanmaly'}
                  </span>
                </div>
              </div>

              {/* Video Info */}
              <div className="p-3.5 flex-1 flex flex-col justify-between space-y-2">
                <div>
                  <h4 className="font-bold text-xs sm:text-sm text-neutral-900 dark:text-neutral-100 group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors line-clamp-2">
                    {vid.title}
                  </h4>
                  {vid.description && (
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 line-clamp-2">
                      {vid.description}
                    </p>
                  )}
                </div>

                <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-[11px] text-neutral-400">
                  <span className="flex items-center gap-1 truncate">
                    <Calendar className="w-3 h-3 text-rose-500 shrink-0" />
                    <span className="truncate">{vid.competitionTitle || vid.date || 'Sylaglandyryş dabarasy'}</span>
                  </span>
                  <span className="font-semibold text-rose-600 dark:text-rose-400 group-hover:underline flex items-center gap-1 shrink-0">
                    <span>Tomşa et</span>
                    <Play className="w-2.5 h-2.5 fill-current" />
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Video Player Modal */}
      {activeVideo && activeValidation && (
        <ModalPortal>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeVideo.title}
            className="fixed inset-0 flex items-center justify-center p-3 sm:p-6 bg-black/90 backdrop-blur-md animate-fade-in"
            style={{ zIndex: 1000001 }}
            onClick={() => setActiveVideo(null)}
          >
            <div
              className="relative max-w-4xl w-full bg-neutral-950 border border-neutral-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]"
              style={{ zIndex: 1000002 }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Player Header */}
              <div className="flex items-center justify-between px-5 py-3.5 bg-neutral-900 border-b border-neutral-800 text-white">
                <div className="flex items-center gap-2.5 min-w-0 pr-4">
                  <div className="w-8 h-8 rounded-lg bg-rose-600 flex items-center justify-center shrink-0">
                    <Film className="w-4 h-4 text-white" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-sm text-neutral-100 truncate">
                      {activeVideo.title}
                    </h3>
                    <p className="text-[11px] text-rose-400 truncate">
                      {activeValidation.label} · {activeVideo.competitionTitle || '«Göreldeli» arhiw wideo ýazgysy'}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setActiveVideo(null)}
                  className="p-1.5 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-lg transition-colors cursor-pointer"
                  title="Ýapmak (ESC)"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Video Screen Area */}
              <div className="relative aspect-video w-full bg-black flex items-center justify-center">
                {activeValidation.isValid && activeValidation.embedUrl ? (
                  <iframe
                    src={activeValidation.embedUrl}
                    title={activeVideo.title}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : activeValidation.isValid && activeValidation.kind === 'direct-video' ? (
                  <video
                    src={activeValidation.normalizedUrl}
                    controls
                    autoPlay
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="relative w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-neutral-900 to-black">
                    <div className="relative z-10 max-w-md space-y-3">
                      <div className="w-14 h-14 rounded-full bg-rose-600/20 border border-rose-500/40 text-rose-400 flex items-center justify-center mx-auto">
                        <AlertCircle className="w-7 h-7" />
                      </div>
                      <h4 className="text-base font-bold text-white font-display">
                        {activeVideo.title}
                      </h4>
                      <p className="text-xs text-rose-300 font-medium">
                        {activeValidation.error || 'Bu wideo salgysy nädogry ýa-da goldanylmaýar.'}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Player Footer Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3 bg-neutral-900 border-t border-neutral-800 text-xs text-neutral-400">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex items-center gap-1 text-emerald-400 font-semibold shrink-0">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{activeValidation.label}</span>
                  </span>
                  <span>·</span>
                  <span className="font-mono text-[11px] text-neutral-500 truncate max-w-xs">
                    {activeVideo.url}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {activeValidation.isValid && (
                    <a
                      href={activeValidation.normalizedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
                    >
                      <span>Çeşmä geç</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  <button
                    onClick={() => setActiveVideo(null)}
                    className="px-3 py-1 bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Ýapmak
                  </button>
                </div>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
};
