import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Competition, Person } from '../types';
import {
  Calendar,
  MapPin,
  Users,
  Award,
  UserCheck,
  Image,
  Video,
  ZoomIn,
  Film,
  Printer,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Trophy,
} from 'lucide-react';
import { VideoGallery } from './VideoGallery';
import { printCompetitionParticipantsPdf } from '../lib/pdfExport';
import { Modal, ModalCloseButton } from './Modal';

interface CompetitionDetailModalProps {
  competition: Competition | null;
  people: Person[];
  onClose: () => void;
  onSelectPersonById: (id: string) => void;
  onViewLargePhoto?: (photoUrl: string, title: string, subtitle?: string) => void;
  onExportParticipantsPdf?: (comp: Competition) => void;
}

interface GallerySlide {
  url: string;
  label: string;
  caption: string;
  kind: 'ceremony' | 'award' | 'cover';
}

export const CompetitionDetailModal: React.FC<CompetitionDetailModalProps> = ({
  competition,
  people,
  onClose,
  onSelectPersonById,
  onViewLargePhoto,
  onExportParticipantsPdf,
}) => {
  const [activeMediaTab, setActiveMediaTab] = useState<'info' | 'photos' | 'videos'>('info');
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);
  const [isCarouselHovered, setIsCarouselHovered] = useState<boolean>(false);
  const touchStartXRef = useRef<number | null>(null);

  const gallerySlides = useMemo<GallerySlide[]>(() => {
    if (!competition) return [];
    const seen = new Set<string>();
    const slides: GallerySlide[] = [];

    const addSlide = (url: string | undefined, kind: GallerySlide['kind'], indexLabel: number) => {
      const trimmed = (url || '').trim();
      if (!trimmed || seen.has(trimmed)) return;
      seen.add(trimmed);
      const isAwardCover = kind === 'cover';
      slides.push({
        url: trimmed,
        kind,
        label: isAwardCover
          ? 'Bäsleşigiň esasy baýrak görnüşi'
          : `Sylaglandyryş pursaty #${indexLabel}`,
        caption: isAwardCover
          ? `${competition.title} — ${competition.mainAward}`
          : `${competition.title} — Dabara we baýrak gowşurylyşy (${indexLabel})`,
      });
    };

    (competition.mediaPhotos || []).forEach((photo, idx) => {
      addSlide(photo, idx === 0 ? 'award' : 'ceremony', idx + 1);
    });

    if (competition.imageUrl) {
      addSlide(competition.imageUrl, 'cover', slides.length + 1);
    }

    return slides;
  }, [competition]);

  useEffect(() => {
    setActiveMediaTab('info');
    setActiveSlideIndex(0);
    setIsAutoPlaying(false);
  }, [competition?.id]);

  // Clamp slide index if gallerySlides changes
  useEffect(() => {
    if (activeSlideIndex >= gallerySlides.length && gallerySlides.length > 0) {
      setActiveSlideIndex(0);
    }
  }, [gallerySlides.length, activeSlideIndex]);

  const goToPrevSlide = useCallback(() => {
    if (gallerySlides.length <= 1) return;
    setActiveSlideIndex((prev) => (prev - 1 + gallerySlides.length) % gallerySlides.length);
  }, [gallerySlides.length]);

  const goToNextSlide = useCallback(() => {
    if (gallerySlides.length <= 1) return;
    setActiveSlideIndex((prev) => (prev + 1) % gallerySlides.length);
  }, [gallerySlides.length]);

  // Auto-advance slideshow when playing and not paused by hover
  useEffect(() => {
    if (!isAutoPlaying || isCarouselHovered || activeMediaTab !== 'photos' || gallerySlides.length <= 1) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveSlideIndex((prev) => (prev + 1) % gallerySlides.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [isAutoPlaying, isCarouselHovered, activeMediaTab, gallerySlides.length]);

  // Keyboard navigation when viewing the interactive carousel
  useEffect(() => {
    if (!competition || activeMediaTab !== 'photos' || gallerySlides.length <= 1) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToPrevSlide();
        setIsAutoPlaying(false);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToNextSlide();
        setIsAutoPlaying(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [competition, activeMediaTab, gallerySlides.length, goToPrevSlide, goToNextSlide]);

  if (!competition) return null;

  const hasPhotos = gallerySlides.length > 0;
  const hasVideos = Boolean(competition.mediaVideos && competition.mediaVideos.length > 0);
  const hasMedia = hasPhotos || hasVideos;
  const currentSlide = gallerySlides[activeSlideIndex] || gallerySlides[0];

  const isNoOverallAward =
    competition.hasOverallAward === false ||
    competition.mainAward === 'Umumy orun ýok (Diňe şahsy baýraklar)';

  // Calculate days remaining
  const daysRemaining = (() => {
    try {
      if (!competition.date) return 999;
      const target = new Date(competition.date);
      target.setHours(0, 0, 0, 0);
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    } catch {
      return 999;
    }
  })();

  const handleOpenSlideLightbox = (slide: GallerySlide, index: number) => {
    if (onViewLargePhoto) {
      onViewLargePhoto(
        slide.url,
        `${competition.title} — Surat ${index + 1}/${gallerySlides.length}`,
        slide.label
      );
    }
  };

  return (
    <Modal isOpen={Boolean(competition)} onClose={onClose} size="3xl" ariaLabel={competition.title}>
      {/* Fixed Header Bar */}
      <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-3 border-b border-neutral-100 dark:border-neutral-800 shrink-0">
        <div className="flex flex-wrap items-center gap-2 text-xs min-w-0">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-bold text-xs border ${
              competition.level === 'Döwlet'
                ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                : competition.level === 'Halkara'
                ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                : 'bg-neutral-100 text-neutral-800 dark:bg-neutral-800 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>{competition.level}</span>
          </span>

          {competition.format === 'Toparlaýyn' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
              <Users className="w-3.5 h-3.5 text-blue-500" />
              <span>Toparlaýyn</span>
            </span>
          )}

          <span className="text-neutral-300 dark:text-neutral-700">|</span>
          <span className="text-neutral-600 dark:text-neutral-300 font-semibold truncate">
            {competition.category}
          </span>
        </div>

        <ModalCloseButton onClose={onClose} />
      </div>

      {/* Internally Scrollable Modal Content */}
      <div className="overflow-y-auto flex-1 p-6">
        <div className="space-y-6">
          {/* Header */}
          <div className="space-y-2">
            <h2 className="text-2xl font-extrabold text-neutral-900 dark:text-neutral-100 font-display">
              {competition.title}
            </h2>

            {/* 3-day Alert Banner */}
            {daysRemaining >= 0 && daysRemaining <= 3 && (
              <div className="p-3 bg-gradient-to-r from-amber-500/15 via-rose-500/15 to-amber-500/15 border border-amber-500/40 rounded-xl flex items-center justify-between gap-3 animate-fade-in text-xs">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 animate-bounce" />
                  <span className="font-bold text-neutral-900 dark:text-neutral-100">
                    HOWLY DUÝDURYŞ: Başlamagyna {daysRemaining === 0 ? 'Şugün!' : `${daysRemaining} gün galdy!`}
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-600 text-white animate-pulse">
                  GATNAŞYJY WE TAÝÝARLYK BARLANÝAR
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-500 dark:text-neutral-400 pt-1">
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                {competition.date}
              </span>
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                {competition.location}
              </span>
              {competition.certificateNumber && (
                <span className="font-mono">Şahadatnama: {competition.certificateNumber}</span>
              )}
            </div>
          </div>

          {/* Navigation Sub-Tabs: Maglumat / Ýadygärlik suratlary / Wideolar */}
          {hasMedia && (
            <div className="flex flex-wrap items-center gap-2 border-b border-neutral-200 dark:border-neutral-800 pb-2.5 text-xs">
              <button
                type="button"
                onClick={() => setActiveMediaTab('info')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                  activeMediaTab === 'info'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                }`}
              >
                Esasy Maglumat & Gatnaşanlar
              </button>

              {hasPhotos && (
                <button
                  type="button"
                  onClick={() => setActiveMediaTab('photos')}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
                    activeMediaTab === 'photos'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                  }`}
                >
                  <Image className="w-3.5 h-3.5" />
                  <span>Dabara & Baýrak Galereýasy ({gallerySlides.length})</span>
                </button>
              )}

              {hasVideos && (
                <button
                  type="button"
                  onClick={() => setActiveMediaTab('videos')}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
                    activeMediaTab === 'videos'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                  }`}
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>Dabara Wideolary ({competition.mediaVideos?.length})</span>
                </button>
              )}
            </div>
          )}

          {/* Main Info Tab */}
          {activeMediaTab === 'info' && (
            <div className="space-y-5">
              {/* Featured Ceremony Highlight Strip when photos exist */}
              {hasPhotos && currentSlide && (
                <div className="relative rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-neutral-900 group">
                  <div className="aspect-[21/9] w-full overflow-hidden">
                    <img
                      src={currentSlide.url}
                      alt={currentSlide.label}
                      className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent flex items-end justify-between p-4 gap-3">
                    <div className="text-white space-y-0.5 min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300 uppercase tracking-wider">
                        <Trophy className="w-3.5 h-3.5" />
                        <span>Sylaglandyryş pursatlary · {gallerySlides.length} surat</span>
                      </div>
                      <p className="text-xs sm:text-sm font-semibold text-white/95 truncate">
                        {currentSlide.caption}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveMediaTab('photos')}
                      className="px-3 py-1.5 rounded-xl bg-white/95 hover:bg-white text-neutral-900 text-xs font-bold shadow-md transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <Image className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Galereýany aç ({gallerySlides.length})</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Description */}
              <div className="p-4 bg-neutral-50 dark:bg-neutral-800/60 rounded-xl border border-neutral-100 dark:border-neutral-800 text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                {competition.description}
              </div>

              {/* Overall Award vs Individual Only Notice */}
              {isNoOverallAward ? (
                <div className="p-3.5 bg-neutral-100 dark:bg-neutral-800 rounded-xl text-xs text-neutral-700 dark:text-neutral-300 flex items-center justify-between border border-neutral-200 dark:border-neutral-700">
                  <span className="font-medium">
                    Bäsleşigiň umumy toparyna aýratyn orun berilmedi.
                  </span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-400">
                    Diňe gatnaşan talyplara şahsy baýraklar berildi
                  </span>
                </div>
              ) : (
                <div className="flex items-center justify-between p-3.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-xl text-xs">
                  <span className="text-amber-900 dark:text-amber-200 font-medium">
                    Bu bäsleşikde gazanylan esasy dereje:
                  </span>
                  <span className="font-mono font-bold text-amber-700 dark:text-amber-400 text-sm">
                    {competition.mainAward}
                  </span>
                </div>
              )}

              {/* Supervisor Card */}
              <div className="flex items-center justify-between p-4 bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800/60 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs text-emerald-800 dark:text-emerald-300 font-medium">
                      Ýolbaşçy Mugallym
                    </div>
                    <div className="font-bold text-sm text-neutral-900 dark:text-neutral-100">
                      {competition.supervisorName}
                    </div>
                  </div>
                </div>

                {people.some((item) => item.id === competition.supervisorId) && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectPersonById(competition.supervisorId);
                    }}
                    className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    Mugallymy gör →
                  </button>
                )}
              </div>

              {/* Participants & Winners Table with PDF Export Button */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                    <Users className="w-4 h-4 text-emerald-600" />
                    <span>
                      Gatnaşan Talyplar we Gazanan Orunlary ({competition.participants.length})
                    </span>
                  </h4>

                  <button
                    type="button"
                    onClick={() => {
                      if (onExportParticipantsPdf) {
                        onExportParticipantsPdf(competition);
                      } else {
                        printCompetitionParticipantsPdf({ competition, people });
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-200 bg-emerald-100/80 hover:bg-emerald-200 dark:bg-emerald-950/80 dark:hover:bg-emerald-900 border border-emerald-300 dark:border-emerald-700 rounded-xl transition-all shadow-xs cursor-pointer self-start sm:self-auto"
                    title="Gatnaşyjylary resmi PDF formatynda eksport etmek"
                  >
                    <Printer className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-300" />
                    <span>Gatnaşyjylary PDF Eksport</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {competition.participants.map((p, idx) => {
                    const student = people.find((item) => item.id === p.studentId);

                    return (
                      <div
                        key={idx}
                        className="p-3 bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700/60 rounded-xl flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {student && (
                            <img
                              src={student.photoUrl}
                              alt={p.studentName}
                              className="w-10 h-10 rounded-lg object-cover shrink-0 cursor-pointer hover:opacity-80"
                              onClick={() => {
                                if (onViewLargePhoto) {
                                  onViewLargePhoto(
                                    student.photoUrl,
                                    student.firstName + ' ' + student.lastName
                                  );
                                }
                              }}
                              referrerPolicy="no-referrer"
                            />
                          )}
                          <div className="min-w-0">
                            {student ? (
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onSelectPersonById(p.studentId);
                                }}
                                className="font-bold text-xs text-neutral-900 dark:text-neutral-100 hover:text-emerald-600 dark:hover:text-emerald-400 text-left truncate block cursor-pointer"
                              >
                                {p.studentName}
                              </button>
                            ) : (
                              <span className="font-bold text-xs text-neutral-900 dark:text-neutral-100 text-left truncate block">
                                {p.studentName}
                              </span>
                            )}
                            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                              {p.roleInTeam ? `${p.roleInTeam} · ` : ''}
                              {p.placeDescription || p.award}
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="font-mono font-bold text-xs text-emerald-700 dark:text-emerald-400">
                            {p.award}
                          </span>
                          {p.score && (
                            <div className="text-[11px] font-mono text-neutral-400">{p.score} bal</div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Photos Tab — Interactive Photo Gallery Carousel */}
          {activeMediaTab === 'photos' && currentSlide && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                    <Image className="w-4 h-4 text-emerald-600" />
                    <span>Sylaglandyryş dabarasy we baýrak suratlary</span>
                  </h4>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                    Klawiatura oklary (← / →) ýa-da aşaky kiçi suratlar arkaly pursatlary synlaň
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {gallerySlides.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setIsAutoPlaying((prev) => !prev)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        isAutoPlaying
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                      }`}
                    >
                      {isAutoPlaying ? (
                        <>
                          <Pause className="w-3.5 h-3.5" />
                          <span>Slaýd-şou sakla</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          <span>Slaýd-şou başlat</span>
                        </>
                      )}
                    </button>
                  )}

                  <span className="px-2.5 py-1.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-xs font-mono font-bold text-neutral-700 dark:text-neutral-200 tabular-nums">
                    {activeSlideIndex + 1} / {gallerySlides.length}
                  </span>
                </div>
              </div>

              {/* Main Carousel Stage */}
              <div
                onMouseEnter={() => setIsCarouselHovered(true)}
                onMouseLeave={() => setIsCarouselHovered(false)}
                onTouchStart={(e) => {
                  touchStartXRef.current = e.touches[0]?.clientX ?? null;
                }}
                onTouchEnd={(e) => {
                  if (touchStartXRef.current === null || gallerySlides.length <= 1) return;
                  const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
                  const delta = endX - touchStartXRef.current;
                  touchStartXRef.current = null;
                  if (Math.abs(delta) > 45) {
                    setIsAutoPlaying(false);
                    if (delta > 0) goToPrevSlide();
                    else goToNextSlide();
                  }
                }}
                className="relative rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-neutral-950 select-none group"
              >
                <div className="aspect-video w-full flex items-center justify-center bg-neutral-950 overflow-hidden">
                  <img
                    key={currentSlide.url}
                    src={currentSlide.url}
                    alt={currentSlide.caption}
                    onClick={() => handleOpenSlideLightbox(currentSlide, activeSlideIndex)}
                    className="w-full h-full object-cover cursor-zoom-in transition-transform duration-300 group-hover:scale-[1.01]"
                    referrerPolicy="no-referrer"
                  />
                </div>

                {/* Left / Right Carousel Controls */}
                {gallerySlides.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setIsAutoPlaying(false);
                        goToPrevSlide();
                      }}
                      aria-label="Öňki surat"
                      className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/55 hover:bg-black/80 text-white backdrop-blur-xs border border-white/15 shadow-lg transition-all cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsAutoPlaying(false);
                        goToNextSlide();
                      }}
                      aria-label="Indiki surat"
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/55 hover:bg-black/80 text-white backdrop-blur-xs border border-white/15 shadow-lg transition-all cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}

                {/* Top Right Lightbox Zoom Trigger */}
                {onViewLargePhoto && (
                  <button
                    type="button"
                    onClick={() => handleOpenSlideLightbox(currentSlide, activeSlideIndex)}
                    className="absolute top-3 right-3 px-2.5 py-1.5 rounded-lg bg-black/60 hover:bg-black/80 text-white text-xs font-semibold backdrop-blur-xs border border-white/15 flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Doly ekranda ulaldyp görmek"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                    <span>Ulalt</span>
                  </button>
                )}

                {/* Bottom Caption Overlay */}
                <div className="bg-gradient-to-t from-black/85 via-black/45 to-transparent px-4 pt-8 pb-3.5 flex flex-col sm:flex-row sm:items-end justify-between gap-2 text-white">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                      <Trophy className="w-3.5 h-3.5 shrink-0" />
                      <span>{currentSlide.label}</span>
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-white/95 truncate mt-0.5">
                      {currentSlide.caption}
                    </p>
                  </div>

                  {!isNoOverallAward && (
                    <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-md bg-emerald-600/85 border border-emerald-400/40 shrink-0 self-start sm:self-auto">
                      {competition.mainAward}
                    </span>
                  )}
                </div>
              </div>

              {/* Dot Indicators & Scrollable Thumbnail Strip */}
              {gallerySlides.length > 1 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-center gap-1.5">
                    {gallerySlides.map((slide, idx) => (
                      <button
                        key={slide.url}
                        type="button"
                        onClick={() => {
                          setIsAutoPlaying(false);
                          setActiveSlideIndex(idx);
                        }}
                        aria-label={`Surat ${idx + 1}`}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          idx === activeSlideIndex
                            ? 'w-7 bg-emerald-600'
                            : 'w-2 bg-neutral-300 dark:bg-neutral-700 hover:bg-emerald-400'
                        }`}
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                    {gallerySlides.map((slide, idx) => {
                      const isActive = idx === activeSlideIndex;
                      return (
                        <button
                          key={slide.url}
                          type="button"
                          onClick={() => {
                            setIsAutoPlaying(false);
                            setActiveSlideIndex(idx);
                          }}
                          className={`relative shrink-0 w-24 sm:w-28 aspect-video rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                            isActive
                              ? 'border-emerald-500 ring-2 ring-emerald-500/30 opacity-100 scale-[1.02]'
                              : 'border-neutral-200 dark:border-neutral-800 opacity-65 hover:opacity-95'
                          }`}
                        >
                          <img
                            src={slide.url}
                            alt={slide.label}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                          <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/70 text-white text-[10px] font-mono font-bold">
                            {idx + 1}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Videos Tab - Powered by Wideo Galereýa Component */}
          {activeMediaTab === 'videos' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                  <Film className="w-4 h-4 text-rose-600" />
                  <span>Sylaglandyryşyň ýadygärlik wideolary</span>
                </h4>
                <span className="text-xs text-neutral-400">
                  {competition.mediaVideos?.length || 0} wideo
                </span>
              </div>
              <VideoGallery
                videos={competition.mediaVideos || []}
                isCompact={true}
                title={competition.title}
              />
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
