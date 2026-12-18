import React, { useState, useMemo } from 'react';
import {
  Search,
  Trophy,
  Calendar,
  Users,
  MapPin,
  Award,
  Plus,
  ArrowRight,
  Tag,
  UserCheck,
  Camera,
  Video,
  Globe,
  Building,
  AlertTriangle,
  Printer,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { Category, Competition, CompetitionLevel } from '../types';

interface CompetitionsListProps {
  competitions: Competition[];
  categories?: Category[];
  onSelectCompetition: (comp: Competition) => void;
  onOpenAddModal: () => void;
  onExportParticipantsPdf?: (comp: Competition) => void;
}

type SortOption = 'date-desc' | 'date-asc' | 'participants-desc' | 'title-asc';

function getCalendarYear(dateStr?: string): string {
  const match = (dateStr || '').trim().match(/^(\d{4})/);
  return match ? match[1] : '';
}

function getAcademicYear(dateStr?: string): string {
  const trimmed = (dateStr || '').trim();
  const fullMatch = trimmed.match(/^(\d{4})-(\d{1,2})/);
  if (fullMatch) {
    const year = Number(fullMatch[1]);
    const month = Number(fullMatch[2]);
    const startYear = month >= 9 ? year : year - 1;
    return `${startYear}-${startYear + 1}`;
  }
  const yearOnly = trimmed.match(/^(\d{4})/);
  if (yearOnly) {
    const year = Number(yearOnly[1]);
    return `${year}-${year + 1}`;
  }
  return '';
}

export const CompetitionsList: React.FC<CompetitionsListProps> = ({
  competitions,
  categories = [],
  onSelectCompetition,
  onOpenAddModal,
  onExportParticipantsPdf,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedLevel, setSelectedLevel] = useState<string>('all');
  const [selectedAward, setSelectedAward] = useState<string>('all');
  const [selectedFormat, setSelectedFormat] = useState<string>('all');
  const [showUpcomingOnly, setShowUpcomingOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<SortOption>('date-desc');

  // Helper to calculate days left
  const getDaysLeft = (dateStr: string) => {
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
  };

  const upcomingCount = useMemo(() => {
    return competitions.filter((c) => {
      const days = getDaysLeft(c.date);
      return days >= 0 && days <= 3;
    }).length;
  }, [competitions]);

  // Extract calendar years and academic years with counts
  const yearOptions = useMemo(() => {
    const calMap = new Map<string, number>();
    const ayMap = new Map<string, number>();

    competitions.forEach((c) => {
      const cal = getCalendarYear(c.date);
      if (cal) {
        calMap.set(cal, (calMap.get(cal) || 0) + 1);
      }
      const ay = getAcademicYear(c.date);
      if (ay) {
        ayMap.set(ay, (ayMap.get(ay) || 0) + 1);
      }
    });

    const calendarYears = Array.from(calMap.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([year, count]) => ({ year, count }));

    const academicYears = Array.from(ayMap.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([ay, count]) => ({ ay, count }));

    return { calendarYears, academicYears };
  }, [competitions]);

  // Merge configured categories with any category strings on competitions
  const categoryOptions = useMemo(() => {
    const countMap = new Map<string, number>();
    categories.forEach((cat) => {
      const name = (cat.name || '').trim();
      if (name && !countMap.has(name)) {
        countMap.set(name, 0);
      }
    });
    competitions.forEach((c) => {
      const name = (c.category || '').trim();
      if (name) {
        countMap.set(name, (countMap.get(name) || 0) + 1);
      }
    });

    return Array.from(countMap.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name, count]) => ({ name, count }));
  }, [competitions, categories]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedYear !== 'all' ||
    selectedCategory !== 'all' ||
    selectedLevel !== 'all' ||
    selectedAward !== 'all' ||
    selectedFormat !== 'all' ||
    showUpcomingOnly;

  const resetAllFilters = () => {
    setSearchQuery('');
    setSelectedYear('all');
    setSelectedCategory('all');
    setSelectedLevel('all');
    setSelectedAward('all');
    setSelectedFormat('all');
    setShowUpcomingOnly(false);
    setSortBy('date-desc');
  };

  const filteredCompetitions = useMemo(() => {
    const filtered = competitions.filter((comp) => {
      // Upcoming 3 days filter
      if (showUpcomingOnly) {
        const days = getDaysLeft(comp.date);
        if (days < 0 || days > 3) return false;
      }

      // Calendar year or Academic year filter
      if (selectedYear !== 'all') {
        if (selectedYear.startsWith('ay:')) {
          const targetAy = selectedYear.slice(3);
          if (getAcademicYear(comp.date) !== targetAy) return false;
        } else {
          if (getCalendarYear(comp.date) !== selectedYear) return false;
        }
      }

      // Competition category filter
      if (selectedCategory !== 'all' && comp.category !== selectedCategory) {
        return false;
      }

      // Level filter
      if (selectedLevel !== 'all' && comp.level !== selectedLevel) {
        return false;
      }

      // Award filter
      if (selectedAward !== 'all' && comp.mainAward !== selectedAward) {
        return false;
      }

      // Format filter
      if (selectedFormat !== 'all' && comp.format !== selectedFormat) {
        return false;
      }

      // Rich search query covering title, category, year/date, level, supervisor, organizer, location, participants
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const title = comp.title.toLowerCase();
        const category = (comp.category || '').toLowerCase();
        const date = (comp.date || '').toLowerCase();
        const academicYear = getAcademicYear(comp.date).toLowerCase();
        const level = (comp.level || '').toLowerCase();
        const supervisor = (comp.supervisorName || '').toLowerCase();
        const location = (comp.location || '').toLowerCase();
        const organizer = (comp.organizer || '').toLowerCase();
        const description = (comp.description || '').toLowerCase();
        const cert = (comp.certificateNumber || '').toLowerCase();
        const participantNames = comp.participants.map((p) => p.studentName.toLowerCase()).join(' ');

        return (
          title.includes(query) ||
          category.includes(query) ||
          date.includes(query) ||
          academicYear.includes(query) ||
          level.includes(query) ||
          supervisor.includes(query) ||
          location.includes(query) ||
          organizer.includes(query) ||
          description.includes(query) ||
          cert.includes(query) ||
          participantNames.includes(query)
        );
      }

      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'date-asc') {
        return (a.date || '').localeCompare(b.date || '');
      }
      if (sortBy === 'participants-desc') {
        return (b.participants?.length || 0) - (a.participants?.length || 0);
      }
      if (sortBy === 'title-asc') {
        return a.title.localeCompare(b.title);
      }
      return (b.date || '').localeCompare(a.date || '');
    });
  }, [
    competitions,
    selectedYear,
    selectedCategory,
    selectedLevel,
    selectedAward,
    selectedFormat,
    searchQuery,
    showUpcomingOnly,
    sortBy,
  ]);

  // Helper for level badges
  const getLevelBadge = (level: CompetitionLevel) => {
    switch (level) {
      case 'Halkara':
        return {
          icon: <Globe className="w-3.5 h-3.5" />,
          classes: 'bg-purple-100 text-purple-800 dark:bg-purple-950/80 dark:text-purple-300 border-purple-200 dark:border-purple-800',
        };
      case 'Döwlet':
        return {
          icon: <Trophy className="w-3.5 h-3.5" />,
          classes: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        };
      case 'ÝOJ-ara':
        return {
          icon: <Building className="w-3.5 h-3.5" />,
          classes: 'bg-sky-100 text-sky-800 dark:bg-sky-950/80 dark:text-sky-300 border-sky-200 dark:border-sky-800',
        };
      default:
        return {
          icon: <Award className="w-3.5 h-3.5" />,
          classes: 'bg-neutral-100 text-neutral-800 dark:bg-neutral-800 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700',
        };
    }
  };

  return (
    <div id="yaryslar" className="space-y-6 scroll-mt-36">
      {/* Header and Add Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Bäsleşikler & Çäreler</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-neutral-900 dark:text-neutral-100 font-display mt-1">
            Ýaryşlar we Bäsleşikler
          </h2>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Talyplaryň we toparlaryň gatnaşan olimpiadalary, ylmy bäsleşikleri we gazanan derejeleri ({filteredCompetitions.length} bäsleşik)
          </p>
        </div>

        <button
          onClick={onOpenAddModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-all shadow-sm shrink-0 self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Täze Bäsleşik Goşmak</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        {/* Row 1: Search & Sort */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Bäsleşigiň ady, ýyly (2026), kategoriýasy, ýolbaşçy mugallym ýa-da talyp boýunça gözleg..."
              aria-label="Bäsleşikler boýunça gözleg"
              className="w-full pl-9 pr-20 py-2.5 text-sm bg-neutral-50 dark:bg-neutral-800/70 border border-neutral-200 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 px-2 py-1 rounded cursor-pointer"
              >
                Arassala
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <SlidersHorizontal className="w-4 h-4 text-neutral-400 hidden sm:block" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Bäsleşikleri tertiplemek"
              className="w-full sm:w-auto px-3 py-2.5 text-xs font-semibold bg-neutral-50 dark:bg-neutral-800/70 border border-neutral-200 dark:border-neutral-700 rounded-xl text-neutral-800 dark:text-neutral-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
            >
              <option value="date-desc">Senesi: täzeden könä</option>
              <option value="date-asc">Senesi: köneden täzä</option>
              <option value="participants-desc">Gatnaşyjy sany boýunça</option>
              <option value="title-asc">Ady boýunça (A–Ý)</option>
            </select>
          </div>
        </div>

        {/* Row 2: Level Tabs & Upcoming Alert Filter */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-neutral-400 font-medium mr-1">Derejesi:</span>
          {['all', 'Halkara', 'Döwlet', 'ÝOJ-ara', 'Uniwersitet içi', 'Welaýat'].map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setSelectedLevel(lvl)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                selectedLevel === lvl
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
            >
              {lvl === 'all' ? 'Ählisi' : lvl}
            </button>
          ))}
          {upcomingCount > 0 && (
            <button
              type="button"
              onClick={() => setShowUpcomingOnly(!showUpcomingOnly)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                showUpcomingOnly
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-800 hover:bg-amber-200'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5 text-rose-500 animate-pulse" />
              <span>Başlamagyna ≤3 gün ({upcomingCount})</span>
            </button>
          )}
        </div>

        {/* Row 3: Year, Competition Category, Format & Award Structured Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-neutral-100 dark:border-neutral-800/80 text-xs">
          {/* Year & Academic Year Filter */}
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Geçirilen ýyly / Okuw ýyly</span>
            </span>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              aria-label="Ýyl boýunça süzgüç"
              className="w-full px-3 py-2 text-xs font-medium bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl text-neutral-800 dark:text-neutral-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
            >
              <option value="all">Ähli ýyllar ({competitions.length})</option>
              {yearOptions.calendarYears.length > 0 && (
                <optgroup label="Kalendar ýyly">
                  {yearOptions.calendarYears.map(({ year, count }) => (
                    <option key={year} value={year}>
                      {year} ýyl ({count})
                    </option>
                  ))}
                </optgroup>
              )}
              {yearOptions.academicYears.length > 0 && (
                <optgroup label="Okuw ýyly (Sen.–Awg.)">
                  {yearOptions.academicYears.map(({ ay, count }) => (
                    <option key={`ay:${ay}`} value={`ay:${ay}`}>
                      {ay} okuw ýyly ({count})
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </label>

          {/* Competition Category Filter */}
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 flex items-center gap-1">
              <Tag className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Ýaryş kategoriýasy (Ugry)</span>
            </span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Kategoriýa boýunça süzgüç"
              className="w-full px-3 py-2 text-xs font-medium bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl text-neutral-800 dark:text-neutral-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
            >
              <option value="all">Ähli kategoriýalar ({competitions.length})</option>
              {categoryOptions.map(({ name, count }) => (
                <option key={name} value={name}>
                  {name} ({count})
                </option>
              ))}
            </select>
          </label>

          {/* Format Filter */}
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Gatnaşyş görnüşi</span>
            </span>
            <select
              value={selectedFormat}
              onChange={(e) => setSelectedFormat(e.target.value)}
              aria-label="Görnüşi boýunça süzgüç"
              className="w-full px-3 py-2 text-xs font-medium bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl text-neutral-800 dark:text-neutral-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
            >
              <option value="all">Ähli görnüşler</option>
              <option value="Ýeke-täk">Ýeke-täk</option>
              <option value="Toparlaýyn">Toparlaýyn</option>
            </select>
          </label>

          {/* Award Filter */}
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 flex items-center gap-1">
              <Trophy className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Esasy sylagy</span>
            </span>
            <select
              value={selectedAward}
              onChange={(e) => setSelectedAward(e.target.value)}
              aria-label="Sylag boýunça süzgüç"
              className="w-full px-3 py-2 text-xs font-medium bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl text-neutral-800 dark:text-neutral-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
            >
              <option value="all">Ähli sylaglar</option>
              <option value="Gran-Pri">Gran-Pri</option>
              <option value="I orun (Altyn)">I orun (Altyn)</option>
              <option value="II orun (Kümüş)">II orun (Kümüş)</option>
              <option value="III orun (Bürünç)">III orun (Bürünç)</option>
              <option value="Hormat haty">Hormat haty</option>
              <option value="Ýörite baýrak">Ýörite baýrak</option>
              <option value="Umumy orun ýok (Diňe şahsy baýraklar)">Diňe şahsy baýraklar</option>
            </select>
          </label>
        </div>

        {/* Active Filter Summary Strip */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800/80 text-xs">
            <span className="text-neutral-600 dark:text-neutral-300 font-medium tabular-nums">
              Tapylan netije: <strong className="text-emerald-700 dark:text-emerald-400">{filteredCompetitions.length}</strong> / {competitions.length} bäsleşik
            </span>
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 font-semibold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Ähli süzgüçleri arassala</span>
            </button>
          </div>
        )}
      </div>

      {/* Competitions Grid: High visual elegance & Responsive text fitting */}
      {filteredCompetitions.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-neutral-900 rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-800">
          <p className="text-neutral-500 dark:text-neutral-400 text-sm">
            Saýlanan ýyl, kategoriýa ýa-da gözleg şertlerine gabat gelýän bäsleşik tapylmady.
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="mt-3 text-xs text-emerald-600 dark:text-emerald-400 hover:underline font-semibold cursor-pointer"
          >
            Süzgüçleri arassala
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredCompetitions.map((comp) => {
            const isGold = comp.mainAward.includes('Altyn') || comp.mainAward.includes('Gran-Pri');
            const isSilver = comp.mainAward.includes('Kümüş');
            const isBronze = comp.mainAward.includes('Bürünç');
            const isIndividualOnly = comp.hasOverallAward === false || comp.mainAward === 'Umumy orun ýok (Diňe şahsy baýraklar)';

            const levelBadge = getLevelBadge(comp.level);
            const totalMediaCount = (comp.mediaPhotos?.length || 0) + (comp.mediaVideos?.length || 0);

            return (
              <div
                key={comp.id}
                onClick={() => onSelectCompetition(comp)}
                className="group cursor-pointer bg-white dark:bg-neutral-900 border border-neutral-200/90 dark:border-neutral-800 hover:border-emerald-500 dark:hover:border-emerald-500/80 rounded-2xl p-5 sm:p-6 transition-all duration-300 shadow-xs hover:shadow-xl flex flex-col justify-between relative overflow-hidden"
              >
                {/* Subtle top accent highlight */}
                <div
                  className={`absolute top-0 left-0 right-0 h-1 ${
                    isGold
                      ? 'bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-400'
                      : isSilver
                      ? 'bg-gradient-to-r from-slate-400 via-slate-300 to-slate-400'
                      : isBronze
                      ? 'bg-gradient-to-r from-amber-700 via-amber-600 to-amber-800'
                      : 'bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600'
                  }`}
                />

                <div className="space-y-4">
                  {/* Urgent Alert Banner if starting within 3 days */}
                  {(() => {
                    const daysLeft = getDaysLeft(comp.date);
                    const isUpcoming3Days = daysLeft >= 0 && daysLeft <= 3;
                    if (!isUpcoming3Days) return null;
                    return (
                      <div className="p-2.5 bg-gradient-to-r from-amber-500/20 via-rose-500/15 to-amber-500/20 border border-amber-500/40 rounded-xl flex items-center justify-between text-xs font-bold text-amber-900 dark:text-amber-200 shadow-xs">
                        <div className="flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4 text-rose-600 animate-bounce shrink-0" />
                          <span>
                            DUÝDURYŞ: {daysLeft === 0 ? 'Şugün başlaýar!' : `Başlamagyna ${daysLeft} gün galdy!`}
                          </span>
                        </div>
                        <span className="text-[10px] bg-rose-600 text-white px-2 py-0.5 rounded-md font-black uppercase tracking-wider animate-pulse shrink-0">
                          {daysLeft === 0 ? 'ŞUGÜN' : `${daysLeft} GÜN`}
                        </span>
                      </div>
                    );
                  })()}

                  {/* Top line metadata row: level, format, date */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Level badge (e.g. Döwlet, Halkara) */}
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-bold text-[11px] border ${levelBadge.classes}`}>
                        {levelBadge.icon}
                        <span>{comp.level}</span>
                      </span>

                      {/* Toparlaýyn badge: shown if format is Toparlaýyn */}
                      {comp.format === 'Toparlaýyn' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 border border-blue-200/60 dark:border-blue-800/60">
                          <Users className="w-3 h-3 text-blue-500" />
                          <span>Toparlaýyn</span>
                        </span>
                      )}
                    </div>

                    {/* Date */}
                    <div className="flex items-center gap-1 text-xs font-medium text-neutral-500 dark:text-neutral-400 bg-neutral-50 dark:bg-neutral-800/40 px-2 py-0.5 rounded border border-neutral-200/50 dark:border-neutral-800">
                      <Calendar className="w-3.5 h-3.5 text-neutral-400" />
                      <span>{comp.date}</span>
                    </div>
                  </div>

                  {/* Title & Category with clean wrapping and no overflow */}
                  <div>
                    <h3 className="font-extrabold text-lg sm:text-xl text-neutral-900 dark:text-neutral-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors leading-snug break-words">
                      {comp.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-neutral-500 dark:text-neutral-400">
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-100 dark:border-emerald-800/60">
                        <Tag className="w-3 h-3" />
                        <span>{comp.category}</span>
                      </span>
                      {comp.location && (
                        <span className="inline-flex items-center gap-1 text-neutral-500 dark:text-neutral-400">
                          <MapPin className="w-3 h-3 text-neutral-400" />
                          <span className="break-words">{comp.location}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Description snippet with clean line clamping and word wrap */}
                  {comp.description && (
                    <p className="text-xs text-neutral-600 dark:text-neutral-300 line-clamp-2 leading-relaxed break-words">
                      {comp.description}
                    </p>
                  )}

                  {/* Featured Award Showcase Banner */}
                  <div
                    className={`p-3 rounded-xl border transition-all ${
                      isIndividualOnly
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-200/80 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-200'
                        : isGold
                        ? 'bg-gradient-to-r from-amber-50 via-yellow-50 to-amber-100/60 dark:from-amber-950/40 dark:via-yellow-950/30 dark:to-amber-900/30 border-amber-300/80 dark:border-amber-700/60 text-amber-900 dark:text-amber-200'
                        : isSilver
                        ? 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                        : isBronze
                        ? 'bg-amber-50/50 dark:bg-amber-950/30 border-amber-200/60 dark:border-amber-800/40 text-amber-900 dark:text-amber-300'
                        : 'bg-neutral-50 dark:bg-neutral-800/60 border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {isIndividualOnly ? (
                          <div className="p-1.5 rounded-lg bg-emerald-600 text-white shrink-0">
                            <Users className="w-4 h-4" />
                          </div>
                        ) : (
                          <div
                            className={`p-1.5 rounded-lg text-white shrink-0 ${
                              isGold ? 'bg-amber-500' : isSilver ? 'bg-slate-500' : 'bg-amber-700'
                            }`}
                          >
                            <Trophy className="w-4 h-4" />
                          </div>
                        )}
                        <div>
                          <div className="text-[10px] uppercase font-bold tracking-wider text-neutral-500 dark:text-neutral-400">
                            Gazanylan Dereje
                          </div>
                          <div className="text-xs sm:text-sm font-extrabold leading-tight">
                            {isIndividualOnly ? 'Diňe Talyplara Şahsy Sylaglar' : comp.mainAward}
                          </div>
                        </div>
                      </div>

                      {/* Medal or Sparkle icon */}
                      <div className="text-right">
                        {isGold && <span className="text-lg">🥇</span>}
                        {isSilver && <span className="text-lg">🥈</span>}
                        {isBronze && <span className="text-lg">🥉</span>}
                        {isIndividualOnly && <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">Şahsy orunlar</span>}
                      </div>
                    </div>
                  </div>

                  {/* Supervisor & Department */}
                  <div className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-100 dark:border-neutral-800/80">
                    <div className="flex items-center gap-2 min-w-0">
                      <UserCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <div className="min-w-0">
                        <span className="text-neutral-400 text-[11px] block">Ýolbaşçy mugallym</span>
                        <span className="font-semibold text-neutral-800 dark:text-neutral-200 truncate block">
                          {comp.supervisorName}
                        </span>
                      </div>
                    </div>

                    {comp.organizer && (
                      <span className="text-[11px] text-neutral-400 dark:text-neutral-500 text-right shrink-0 max-w-[120px] truncate">
                        {comp.organizer}
                      </span>
                    )}
                  </div>

                  {/* Memorial Media Banner if photos/videos exist */}
                  {totalMediaCount > 0 && (
                    <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/60 text-xs text-emerald-800 dark:text-emerald-300">
                      <div className="flex items-center gap-2">
                        {comp.mediaPhotos && comp.mediaPhotos.length > 0 && (
                          <span className="flex items-center gap-1 font-semibold">
                            <Camera className="w-3.5 h-3.5 text-emerald-600" />
                            {comp.mediaPhotos.length} ýadygärlik suraty
                          </span>
                        )}
                        {comp.mediaVideos && comp.mediaVideos.length > 0 && (
                          <span className="flex items-center gap-1 font-semibold">
                            <Video className="w-3.5 h-3.5 text-emerald-600" />
                            {comp.mediaVideos.length} wideo
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                        Dabara galereýasy →
                      </span>
                    </div>
                  )}

                  {/* Participants summary: Responsive pills that NEVER overflow */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-neutral-700 dark:text-neutral-300">
                        Gatnaşan talyplar ({comp.participants.length}):
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {comp.participants.slice(0, 3).map((p, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 text-[11px] bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 px-2.5 py-1 rounded-md font-medium border border-neutral-200/50 dark:border-neutral-700/50 break-words"
                        >
                          <span>{p.studentName}</span>
                          <span className="text-emerald-700 dark:text-emerald-400 font-semibold">({p.award})</span>
                        </span>
                      ))}

                      {comp.participants.length > 3 && (
                        <span className="text-[11px] bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 px-2 py-1 rounded-md font-bold border border-emerald-200/60 dark:border-emerald-800/60">
                          +{comp.participants.length - 3} talyp
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Footer action */}
                <div className="mt-5 pt-3.5 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-xs gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-neutral-400 dark:text-neutral-500 font-medium">
                      Jemi {comp.participants.length} gatnaşyjy
                    </span>
                    {onExportParticipantsPdf && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onExportParticipantsPdf(comp);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/70 hover:bg-emerald-100 dark:hover:bg-emerald-900/80 border border-emerald-300 dark:border-emerald-700 transition-colors shadow-2xs cursor-pointer"
                        title="Gatnaşyjylary resmi PDF formatynda eksport etmek"
                      >
                        <Printer className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                        <span>Gatnaşyjy PDF</span>
                      </button>
                    )}
                  </div>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 group-hover:translate-x-1 transition-transform flex items-center gap-1">
                    <span>Jikme-jik gör</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
