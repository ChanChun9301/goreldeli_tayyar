import React, { useState, useMemo } from 'react';
import {
  BookOpen,
  Search,
  Download,
  FileText,
  User,
  GraduationCap,
  Calendar,
  ExternalLink,
  ArrowRight,
  Settings,
} from 'lucide-react';
import { StudentWork } from '../types';
import { downloadStudentWorksPdfFile } from '../lib/pdfExport';
import { Modal, ModalCloseButton } from './Modal';

interface StudentWorksSectionProps {
  works: StudentWork[];
  focusedWork?: StudentWork | null;
  onClearFocusedWork?: () => void;
  onOpenAdminWorks?: () => void;
}

function isSafeDownloadUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
    return false;
  }
  return (
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('/assets/') ||
    trimmed.startsWith('/src/assets/') ||
    lower.startsWith('https://') ||
    lower.startsWith('http://')
  );
}

export const StudentWorksSection: React.FC<StudentWorksSectionProps> = ({
  works,
  focusedWork,
  onClearFocusedWork,
  onOpenAdminWorks,
}) => {
  const [typeFilter, setTypeFilter] = useState<'all' | 'diplom' | 'yyllyk'>('all');
  const [yearFilter, setYearFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedWork, setSelectedWork] = useState<StudentWork | null>(null);

  React.useEffect(() => {
    if (focusedWork) {
      setSelectedWork(focusedWork);
    }
  }, [focusedWork]);

  const yearOptions = useMemo(() => {
    const set = new Set<string>();
    works.forEach((w) => {
      if (w.academicYear?.trim()) set.add(w.academicYear.trim());
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [works]);

  const diplomCount = useMemo(
    () => works.filter((w) => w.workType === 'diplom').length,
    [works]
  );
  const yyllykCount = useMemo(
    () => works.filter((w) => w.workType === 'yyllyk').length,
    [works]
  );

  const filteredWorks = useMemo(() => {
    return works.filter((w) => {
      if (typeFilter !== 'all' && w.workType !== typeFilter) return false;
      if (yearFilter !== 'all' && w.academicYear !== yearFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = [
          w.topic,
          w.subject,
          w.studentName,
          w.studentGroup || '',
          w.faculty || '',
          w.supervisorName,
          w.academicYear,
          w.grade,
          w.summary,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [works, typeFilter, yearFilter, searchQuery]);

  const handleExportPdf = async () => {
    const parts: string[] = [];
    if (typeFilter === 'diplom') parts.push('Diňe diplom işleri');
    else if (typeFilter === 'yyllyk') parts.push('Diňe ýyllyk işleri');
    else parts.push('Ähli diplom we ýyllyk işleri');
    if (yearFilter !== 'all') parts.push(`${yearFilter} okuw ýyly`);
    if (searchQuery.trim()) parts.push(`Gözleg: «${searchQuery.trim()}»`);
    await downloadStudentWorksPdfFile(filteredWorks, parts.join(' · '));
  };

  return (
    <section id="diplom-yyllyk" className="space-y-6 scroll-mt-36">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            <BookOpen className="w-4 h-4" />
            <span>Akademiki Arhiw & Taslamalar</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-neutral-900 dark:text-neutral-100 font-display mt-1">
            Talyplaryň Diplom we Ýyllyk İşleri
          </h2>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1 max-w-3xl">
            Talyplaryň ýerine ýetiren diplom taslamalarynyň we ýyllyk işleriniň temalary, sapaklary, ylmy ýolbaşçylary, goralan ýyllary, bahalary hem-de gysgaça mazmuny
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors shadow-xs whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Sanawy PDF (TNR 14/16)</span>
          </button>

          {onOpenAdminWorks && (
            <button
              type="button"
              onClick={onOpenAdminWorks}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900 border border-emerald-200 dark:border-emerald-800 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Dolandyrmak</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
              Hasaba Alnan Jemi Işler
            </div>
            <div className="text-2xl font-extrabold text-neutral-900 dark:text-neutral-100 font-mono tabular-nums mt-0.5">
              {works.length}
            </div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
              Diplom we ýyllyk işler binýady
            </div>
          </div>
          <FileText className="w-7 h-7 text-emerald-600/80 shrink-0" />
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
              Diplom Işleri
            </div>
            <div className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 font-mono tabular-nums mt-0.5">
              {diplomCount}
            </div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
              Gutardyş kwalifikasion taslamalar
            </div>
          </div>
          <GraduationCap className="w-7 h-7 text-emerald-600/80 shrink-0" />
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
              Ýyllyk İşleri
            </div>
            <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 font-mono tabular-nums mt-0.5">
              {yyllykCount}
            </div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
              Dersler boýunça ýyllyk taslamalar
            </div>
          </div>
          <BookOpen className="w-7 h-7 text-amber-500 shrink-0" />
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 shadow-xs flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Temasy, sapagy, taýýarlan talyp ýa-da ylmy ýolbaşçysy boýunça gözleg..."
            aria-label="Diplom we ýyllyk işlerini gözlemek"
            className="w-full pl-9 pr-4 py-2 text-sm bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-neutral-100 dark:bg-neutral-800 rounded-lg">
            <button
              type="button"
              onClick={() => setTypeFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                typeFilter === 'all'
                  ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs font-semibold'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
              }`}
            >
              Ählisi ({works.length})
            </button>
            <button
              type="button"
              onClick={() => setTypeFilter('diplom')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                typeFilter === 'diplom'
                  ? 'bg-white dark:bg-neutral-900 text-emerald-700 dark:text-emerald-400 shadow-xs font-semibold'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
              }`}
            >
              Diplom işleri ({diplomCount})
            </button>
            <button
              type="button"
              onClick={() => setTypeFilter('yyllyk')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                typeFilter === 'yyllyk'
                  ? 'bg-white dark:bg-neutral-900 text-amber-700 dark:text-amber-400 shadow-xs font-semibold'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
              }`}
            >
              Ýyllyk işleri ({yyllykCount})
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <Calendar className="w-3.5 h-3.5 text-neutral-400" />
            <select
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              aria-label="Ýyly boýunça süzmek"
              className="px-2.5 py-1.5 text-xs bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-800 dark:text-neutral-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
            >
              <option value="all">Ähli ýyllar</option>
              {yearOptions.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Works Cards */}
      {filteredWorks.length === 0 ? (
        <div className="p-10 text-center bg-white dark:bg-neutral-900 border border-dashed border-neutral-300 dark:border-neutral-800 rounded-xl text-sm text-neutral-500">
          Saýlanan süzgüç boýunça diplom ýa-da ýyllyk işi tapylmady.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredWorks.map((work) => {
            const isDiplom = work.workType === 'diplom';
            const hasSafeFile = isSafeDownloadUrl(work.fileUrl);

            return (
              <article
                key={work.id}
                onClick={() => setSelectedWork(work)}
                className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-emerald-500/60 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  {/* Top unboxed metadata row */}
                  <div className="flex items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                    <span
                      className={`font-bold uppercase tracking-wider ${
                        isDiplom
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {isDiplom ? 'Diplom işi' : 'Ýyllyk işi'}
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-neutral-700 dark:text-neutral-300">
                      {work.academicYear} · Baha: {work.grade}
                    </span>
                  </div>

                  {/* Topic & Subject */}
                  <div>
                    <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100 leading-snug break-words">
                      {work.topic}
                    </h3>
                    <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 mt-1">
                      Sapagy: {work.subject}
                    </p>
                  </div>

                  {/* Author & Supervisor */}
                  <div className="pt-2.5 border-t border-neutral-100 dark:border-neutral-800 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-neutral-500 dark:text-neutral-400 block">
                        Taýýarlan talyp:
                      </span>
                      <span className="font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-1 mt-0.5">
                        <User className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="truncate">{work.studentName}</span>
                      </span>
                      {work.studentGroup && (
                        <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block">
                          {work.studentGroup}
                        </span>
                      )}
                    </div>

                    <div>
                      <span className="text-neutral-500 dark:text-neutral-400 block">
                        Ylmy ýolbaşçysy:
                      </span>
                      <span className="font-semibold text-neutral-900 dark:text-neutral-100 block mt-0.5 truncate">
                        {work.supervisorName}
                      </span>
                      {work.faculty && (
                        <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block truncate">
                          {work.faculty}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Short Summary */}
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed line-clamp-3">
                    {work.summary}
                  </p>
                </div>

                {/* Card Footer */}
                <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between gap-2 text-xs">
                  {hasSafeFile ? (
                    <a
                      href={work.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400 hover:underline truncate"
                    >
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{work.fileName || 'Işiň faýlyny açmak'}</span>
                    </a>
                  ) : (
                    <span className="text-neutral-400 dark:text-neutral-500">
                      Elektron faýl goşulmadyk
                    </span>
                  )}

                  <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 whitespace-nowrap shrink-0">
                    <span>Giňişleýin</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Detail Modal */}
      <Modal
        isOpen={Boolean(selectedWork)}
        onClose={() => {
          setSelectedWork(null);
          onClearFocusedWork?.();
        }}
        size="2xl"
        ariaLabel={selectedWork?.topic || 'Işiň jikme-jikligi'}
      >
        {selectedWork && (
          <>
            <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-neutral-100 dark:border-neutral-800 shrink-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider min-w-0">
                <span
                  className={
                    selectedWork.workType === 'diplom'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }
                >
                  {selectedWork.workType === 'diplom' ? 'Diplom işi' : 'Ýyllyk işi'}
                </span>
                <span className="text-neutral-300 dark:text-neutral-700">·</span>
                <span className="font-mono tabular-nums text-neutral-600 dark:text-neutral-300">
                  {selectedWork.academicYear}
                </span>
                <span className="text-neutral-300 dark:text-neutral-700">·</span>
                <span className="text-emerald-700 dark:text-emerald-400">
                  Bahasy: {selectedWork.grade}
                </span>
              </div>
              <ModalCloseButton
                onClose={() => {
                  setSelectedWork(null);
                  onClearFocusedWork?.();
                }}
              />
            </div>

            <div className="overflow-y-auto flex-1 p-6 space-y-5">
              <div className="space-y-1.5">
                <h3 className="text-xl font-extrabold text-neutral-900 dark:text-neutral-100 font-display leading-snug">
                  {selectedWork.topic}
                </h3>
                <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                  Sapagy: {selectedWork.subject}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-neutral-50 dark:bg-neutral-800/60 p-4 rounded-xl border border-neutral-200/70 dark:border-neutral-800 text-xs">
                <div>
                  <span className="text-neutral-500 dark:text-neutral-400 block">
                    Taýýarlan talyp
                  </span>
                  <span className="font-bold text-neutral-900 dark:text-neutral-100 text-sm block mt-0.5">
                    {selectedWork.studentName}
                  </span>
                  {selectedWork.studentGroup && (
                    <span className="text-neutral-600 dark:text-neutral-300 block">
                      {selectedWork.studentGroup}
                    </span>
                  )}
                  {selectedWork.faculty && (
                    <span className="text-neutral-500 dark:text-neutral-400 block mt-0.5">
                      {selectedWork.faculty}
                    </span>
                  )}
                </div>

                <div>
                  <span className="text-neutral-500 dark:text-neutral-400 block">
                    Ylmy ýolbaşçysy
                  </span>
                  <span className="font-bold text-neutral-900 dark:text-neutral-100 text-sm block mt-0.5">
                    {selectedWork.supervisorName}
                  </span>
                  <span className="text-neutral-500 dark:text-neutral-400 block mt-0.5 tabular-nums">
                    Ýyly: {selectedWork.academicYear}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  Işiň Gysgaça Mazmuny
                </h4>
                <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed whitespace-pre-line">
                  {selectedWork.summary}
                </p>
              </div>

              {isSafeDownloadUrl(selectedWork.fileUrl) && (
                <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between gap-3">
                  <div className="text-xs text-neutral-600 dark:text-neutral-300 truncate">
                    <span className="font-semibold">Berkidilen faýl:</span>{' '}
                    {selectedWork.fileName || selectedWork.fileUrl}
                  </div>
                  <a
                    href={selectedWork.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    download={selectedWork.fileName || true}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors shrink-0 whitespace-nowrap"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Faýly Açmak / Ýüklemek</span>
                  </a>
                </div>
              )}
            </div>
          </>
        )}
      </Modal>
    </section>
  );
};
