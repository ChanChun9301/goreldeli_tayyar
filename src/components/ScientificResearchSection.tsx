import React, { useState, useMemo } from 'react';
import {
  FlaskConical,
  Search,
  BookOpen,
  FileCheck,
  Download,
  ArrowRight,
  GraduationCap,
} from 'lucide-react';
import { Person } from '../types';
import { downloadResearchersPdfFile } from '../lib/pdfExport';

interface ScientificResearchSectionProps {
  people: Person[];
  onSelectPerson: (person: Person) => void;
}

export const ScientificResearchSection: React.FC<ScientificResearchSectionProps> = ({
  people,
  onSelectPerson,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | 'dowam_edyar' | 'tamamlan'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const allResearchers = useMemo(() => {
    return people
      .filter(
        (p) =>
          p.type === 'isgar' ||
          (p.type !== 'talyp' &&
            (p.isResearcher ||
              Boolean(p.scientificDegree?.trim()) ||
              Boolean(p.researchTopic?.trim()) ||
              Boolean(p.researchResults?.trim())))
      )
      .sort(
        (a, b) =>
          (b.publicationsCount ?? 0) +
          (b.patentsCount ?? 0) * 3 -
          ((a.publicationsCount ?? 0) + (a.patentsCount ?? 0) * 3)
      );
  }, [people]);

  const filteredResearchers = useMemo(() => {
    return allResearchers.filter((r) => {
      const normalizedStatus =
        r.researchStatus === 'tamamlan' ? 'tamamlan' : 'dowam_edyar';
      if (statusFilter !== 'all' && normalizedStatus !== statusFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = [
          r.firstName,
          r.lastName,
          r.fatherName || '',
          r.faculty,
          r.scientificDegree || '',
          r.academicTitle || '',
          r.researchTopic || '',
          r.researchResults || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allResearchers, statusFilter, searchQuery]);

  const totalPublications = useMemo(
    () => allResearchers.reduce((acc, r) => acc + (r.publicationsCount ?? 0), 0),
    [allResearchers]
  );

  const totalPatents = useMemo(
    () => allResearchers.reduce((acc, r) => acc + (r.patentsCount ?? 0), 0),
    [allResearchers]
  );

  const activeCount = useMemo(
    () => allResearchers.filter((r) => r.researchStatus !== 'tamamlan').length,
    [allResearchers]
  );

  const pastCount = useMemo(
    () => allResearchers.filter((r) => r.researchStatus === 'tamamlan').length,
    [allResearchers]
  );

  const handleExportPdf = async () => {
    const label =
      statusFilter === 'dowam_edyar'
        ? 'Häzir ylmy iş alyp barýanlar'
        : statusFilter === 'tamamlan'
        ? 'Öň ylmy iş alyp baranlar'
        : 'Ähli ylmy işgärler we alymlar';
    await downloadResearchersPdfFile(filteredResearchers, label);
  };

  return (
    <section id="ylmy-isler" className="space-y-6 scroll-mt-36">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            <FlaskConical className="w-4 h-4" />
            <span>Ylmy Binýat & Derejeler</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-neutral-900 dark:text-neutral-100 font-display mt-1">
            Okuwda Ylmy İş Alyp Barýan we Alyp Baran Şahsyýetler
          </h2>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1 max-w-3xl">
            Ýokary okuw mekdebinde ylmy-barlag işlerini alyp barýan ylmy işgärleriň, alymlaryň hem-de öň ylmy işleri alyp baran hünärmenleriň ylmy derejeleri, temalary we gazanan netijeleri
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportPdf}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors shadow-xs self-start sm:self-auto shrink-0 whitespace-nowrap cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Ylmy Netijeler PDF (TNR 14/16)</span>
        </button>
      </div>

      {/* Summary KPI Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
              Ylmy Iş Alyp Barýan & Baranlar
            </div>
            <div className="text-2xl font-extrabold text-neutral-900 dark:text-neutral-100 font-mono tabular-nums mt-0.5">
              {allResearchers.length}
            </div>
            <div className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-0.5 tabular-nums">
              {activeCount} häzirki · {pastCount} öň alyp baran
            </div>
          </div>
          <GraduationCap className="w-7 h-7 text-emerald-600/80 shrink-0" />
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
              Neşir Edilen Ylmy Makalalar
            </div>
            <div className="text-2xl font-extrabold text-neutral-900 dark:text-neutral-100 font-mono tabular-nums mt-0.5">
              {totalPublications}
            </div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
              Halkara we döwlet neşirleri
            </div>
          </div>
          <BookOpen className="w-7 h-7 text-emerald-600/80 shrink-0" />
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
              Patentler we Şahadatnamalar
            </div>
            <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 font-mono tabular-nums mt-0.5">
              {totalPatents}
            </div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
              Oýlap tapyşlar we programma üpjünçiligi
            </div>
          </div>
          <FileCheck className="w-7 h-7 text-amber-500 shrink-0" />
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 shadow-xs flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Alym, ylmy derejesi, iş temasy ýa-da netijeleri boýunça gözleg..."
            aria-label="Ylmy işgärleri gözlemek"
            className="w-full pl-9 pr-4 py-2 text-sm bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-neutral-100 dark:bg-neutral-800 rounded-lg shrink-0 overflow-x-auto">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              statusFilter === 'all'
                ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs font-semibold'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
            }`}
          >
            Ählisi ({allResearchers.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('dowam_edyar')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              statusFilter === 'dowam_edyar'
                ? 'bg-white dark:bg-neutral-900 text-emerald-700 dark:text-emerald-400 shadow-xs font-semibold'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
            }`}
          >
            Häzir alyp barýan ({activeCount})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('tamamlan')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              statusFilter === 'tamamlan'
                ? 'bg-white dark:bg-neutral-900 text-amber-700 dark:text-amber-400 shadow-xs font-semibold'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
            }`}
          >
            Öň alyp baran ({pastCount})
          </button>
        </div>
      </div>

      {/* Researchers Grid */}
      {filteredResearchers.length === 0 ? (
        <div className="p-10 text-center bg-white dark:bg-neutral-900 border border-dashed border-neutral-300 dark:border-neutral-800 rounded-xl text-sm text-neutral-500">
          Saýlanan süzgüç boýunça ylmy işgär tapylmady.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredResearchers.map((researcher) => {
            const fullName = `${researcher.lastName} ${researcher.firstName} ${
              researcher.fatherName || ''
            }`.trim();
            const isPast = researcher.researchStatus === 'tamamlan';

            return (
              <article
                key={researcher.id}
                onClick={() => onSelectPerson(researcher)}
                className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-emerald-500/60 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  {/* Top clean unboxed metadata */}
                  <div className="flex items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                    <span
                      className={`font-semibold ${
                        isPast
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {isPast ? 'Öň ylmy iş alyp baran' : 'Häzir ylmy iş alyp barýar'}
                    </span>
                    <span className="tabular-nums">
                      {researcher.type === 'gutaran'
                        ? `Uçurym · ${
                            researcher.graduationAcademicYear ||
                            `${(researcher.graduationYear || 2024) - 1}-${
                              researcher.graduationYear || 2024
                            }`
                          }`
                        : researcher.type === 'isgar'
                        ? researcher.groupName || researcher.academicTitle || 'Ylmy işgär'
                        : researcher.academicTitle || 'Professor-mugallym'}
                    </span>
                  </div>

                  {/* Header: Avatar + Name + Degree */}
                  <div className="flex items-start gap-3.5">
                    <img
                      src={researcher.photoUrl}
                      alt={fullName}
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 rounded-xl object-cover border border-neutral-200 dark:border-neutral-700 shrink-0"
                    />
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100 leading-snug break-words">
                        {fullName}
                      </h3>
                      <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 mt-0.5 break-words">
                        {researcher.scientificDegree || researcher.academicTitle || 'Barlagçy'}
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400 line-clamp-1 mt-0.5">
                        {researcher.faculty}
                      </p>
                    </div>
                  </div>

                  {/* Research Topic */}
                  {researcher.researchTopic && (
                    <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 text-xs">
                      <span className="text-neutral-500 dark:text-neutral-400 font-medium block">
                        Ylmy işiniň ugry:
                      </span>
                      <p className="font-semibold text-neutral-800 dark:text-neutral-200 mt-0.5 leading-snug">
                        {researcher.researchTopic}
                      </p>
                    </div>
                  )}

                  {/* Research Results */}
                  {researcher.researchResults && (
                    <div className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed line-clamp-3">
                      <span className="text-neutral-500 dark:text-neutral-400 font-medium">
                        Netijeleri:{' '}
                      </span>
                      {researcher.researchResults}
                    </div>
                  )}
                </div>

                {/* Footer metrics & profile CTA */}
                <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-3 font-mono tabular-nums text-neutral-700 dark:text-neutral-300">
                    <span title="Ylmy makalalar">
                      <strong>{researcher.publicationsCount ?? 0}</strong> makala
                    </span>
                    <span className="text-neutral-300 dark:text-neutral-700">·</span>
                    <span title="Patentler we şahadatnamalar">
                      <strong>{researcher.patentsCount ?? 0}</strong> patent
                    </span>
                  </div>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 whitespace-nowrap">
                    <span>Giňişleýin</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
