import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  GraduationCap,
  UserCheck,
  ArrowUpDown,
  Plus,
  ZoomIn,
  ArrowRight,
  Award,
  Building2,
  Trophy,
  X,
  Printer,
  Download,
  FlaskConical,
} from 'lucide-react';
import { Person, Competition, Faculty } from '../types';
import { downloadPeoplePdfFile, triggerScopedPrint } from '../lib/pdfExport';

interface PeopleDirectoryProps {
  people: Person[];
  competitions?: Competition[];
  faculties?: Faculty[];
  onSelectPerson: (person: Person) => void;
  onOpenAddModal: () => void;
  onViewLargePhoto: (photoUrl: string, name: string, subtitle?: string) => void;
}

export const PeopleDirectory: React.FC<PeopleDirectoryProps> = ({
  people,
  competitions = [],
  faculties = [],
  onSelectPerson,
  onOpenAddModal,
  onViewLargePhoto,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<'all' | 'talyp' | 'mugallym' | 'gutaran' | 'isgar'>('all');
  const [selectedCourse, setSelectedCourse] = useState<string>('all');
  const [selectedFaculty, setSelectedFaculty] = useState<string>('all');
  const [selectedAward, setSelectedAward] = useState<string>('all');
  const [selectedGradYear, setSelectedGradYear] = useState<string>('all');
  const [onlyResearchers, setOnlyResearchers] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<'points' | 'name' | 'awards'>('points');

  // Unique sorted list of graduation academic years for alumni
  const gradAcademicYearOptions = useMemo(() => {
    const set = new Set<string>();
    people.forEach((p) => {
      if (p.type === 'gutaran') {
        const acad =
          p.graduationAcademicYear ||
          (p.graduationYear ? `${p.graduationYear - 1}-${p.graduationYear}` : '');
        if (acad) set.add(acad);
      }
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [people]);

  // Unique sorted list of faculties from both faculty directory and people records
  const facultyOptions = useMemo(() => {
    const set = new Set<string>();
    faculties.forEach((f) => {
      if (f.name?.trim()) set.add(f.name.trim());
    });
    people.forEach((p) => {
      if (p.faculty?.trim()) set.add(p.faculty.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [people, faculties]);

  // Map each person ID to competition award types earned/mentored
  const personAwardsMap = useMemo(() => {
    const map = new Map<string, Set<string>>();
    const addAward = (personId: string, award?: string) => {
      if (!personId || !award) return;
      if (!map.has(personId)) {
        map.set(personId, new Set());
      }
      map.get(personId)!.add(award);
    };

    competitions.forEach((comp) => {
      if (comp.supervisorId) {
        if (comp.hasOverallAward !== false && comp.mainAward) {
          addAward(comp.supervisorId, comp.mainAward);
        }
        comp.participants?.forEach((part) => {
          addAward(comp.supervisorId, part.award);
        });
      }

      comp.participants?.forEach((part) => {
        addAward(part.studentId, part.award);
        if (comp.mainAward === 'Gran-Pri') {
          addAward(part.studentId, 'Gran-Pri');
        }
      });
    });

    return map;
  }, [competitions]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedType !== 'all' ||
    selectedCourse !== 'all' ||
    selectedFaculty !== 'all' ||
    selectedAward !== 'all' ||
    selectedGradYear !== 'all' ||
    onlyResearchers;

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedType('all');
    setSelectedCourse('all');
    setSelectedFaculty('all');
    setSelectedAward('all');
    setSelectedGradYear('all');
    setOnlyResearchers(false);
  };

  const filteredPeople = useMemo(() => {
    return people
      .filter((p) => {
        // Type filter
        if (selectedType !== 'all' && p.type !== selectedType) {
          return false;
        }

        // Researcher filter (staff researchers or non-student mentors with research profile)
        if (onlyResearchers && p.type !== 'isgar' && !(p.type !== 'talyp' && p.isResearcher)) {
          return false;
        }

        // Course filter (only for students)
        if (selectedCourse !== 'all') {
          if (p.type !== 'talyp' || String(p.course) !== selectedCourse) {
            return false;
          }
        }

        // Graduation Academic Year filter (only matches graduated alumni of that academic year)
        if (selectedGradYear !== 'all') {
          if (p.type !== 'gutaran') return false;
          const acad =
            p.graduationAcademicYear ||
            (p.graduationYear ? `${p.graduationYear - 1}-${p.graduationYear}` : '');
          if (acad !== selectedGradYear) return false;
        }

        // Faculty filter
        if (selectedFaculty !== 'all' && p.faculty?.trim() !== selectedFaculty) {
          return false;
        }

        // Award type filter
        if (selectedAward !== 'all') {
          const compAwards = personAwardsMap.get(p.id);
          if (selectedAward === 'gold') {
            if ((p.goldMedals || 0) <= 0 && !compAwards?.has('I orun (Altyn)')) {
              return false;
            }
          } else if (selectedAward === 'silver') {
            if ((p.silverMedals || 0) <= 0 && !compAwards?.has('II orun (Kümüş)')) {
              return false;
            }
          } else if (selectedAward === 'bronze') {
            if ((p.bronzeMedals || 0) <= 0 && !compAwards?.has('III orun (Bürünç)')) {
              return false;
            }
          } else if (selectedAward === 'Gran-Pri') {
            const bioMatches = (p.bio || '').toLowerCase().includes('gran-pri');
            if (!compAwards?.has('Gran-Pri') && !bioMatches) {
              return false;
            }
          } else {
            if (!compAwards?.has(selectedAward)) {
              return false;
            }
          }
        }

        // Search query (supports first+last and last+first order, faculty, group, university, title, workplace)
        if (searchQuery.trim()) {
          const query = searchQuery.trim().toLowerCase();
          const fullNameFirst = `${p.firstName} ${p.lastName} ${p.fatherName || ''}`.toLowerCase();
          const fullNameLast = `${p.lastName} ${p.firstName} ${p.fatherName || ''}`.toLowerCase();
          const group = (p.groupName || '').toLowerCase();
          const faculty = (p.faculty || '').toLowerCase();
          const university = (p.university || '').toLowerCase();
          const academicTitle = (p.academicTitle || '').toLowerCase();
          const workplace = (p.currentWorkplace || '').toLowerCase();
          const gradAcadYear = (p.graduationAcademicYear || '').toLowerCase();
          const gradYearStr = p.graduationYear ? String(p.graduationYear) : '';
          const sciDegree = (p.scientificDegree || '').toLowerCase();
          const sciTopic = (p.researchTopic || '').toLowerCase();
          const sciResults = (p.researchResults || '').toLowerCase();
          return (
            fullNameFirst.includes(query) ||
            fullNameLast.includes(query) ||
            group.includes(query) ||
            faculty.includes(query) ||
            university.includes(query) ||
            academicTitle.includes(query) ||
            workplace.includes(query) ||
            gradAcadYear.includes(query) ||
            gradYearStr.includes(query) ||
            sciDegree.includes(query) ||
            sciTopic.includes(query) ||
            sciResults.includes(query)
          );
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'points') {
          return b.points - a.points;
        }
        if (sortBy === 'awards') {
          return b.totalAwards - a.totalAwards;
        }
        return a.lastName.localeCompare(b.lastName);
      });
  }, [
    people,
    personAwardsMap,
    selectedType,
    onlyResearchers,
    selectedCourse,
    selectedFaculty,
    selectedAward,
    selectedGradYear,
    searchQuery,
    sortBy,
  ]);

  const filterSummary = useMemo(() => {
    const parts: string[] = [];
    if (selectedType !== 'all') {
      parts.push(
        selectedType === 'talyp'
          ? 'Talyplar'
          : selectedType === 'mugallym'
          ? 'Mugallymlar'
          : selectedType === 'isgar'
          ? 'Ylmy işgärler'
          : 'Uçurymlar'
      );
    }
    if (selectedFaculty !== 'all') parts.push(selectedFaculty);
    if (selectedGradYear !== 'all') parts.push(`Tamamlan okuw ýyly: ${selectedGradYear}`);
    if (onlyResearchers) parts.push('Ylmy işgärler');
    if (selectedAward !== 'all') parts.push(`Baýrak: ${selectedAward}`);
    if (selectedCourse !== 'all') parts.push(`${selectedCourse}-nji kurs`);
    if (searchQuery.trim()) parts.push(`Gözleg: «${searchQuery.trim()}»`);
    return parts.join(' · ');
  }, [selectedType, onlyResearchers, selectedFaculty, selectedGradYear, selectedAward, selectedCourse, searchQuery]);

  const handlePrint = () => {
    triggerScopedPrint('people');
  };

  const handleDownloadPdf = async () => {
    await downloadPeoplePdfFile({
      people: filteredPeople,
      filterSummary: filterSummary || undefined,
    });
  };

  return (
    <div id="talyplar" className="space-y-6 scroll-mt-36">
      {/* Print-Only Institutional Header (Visible only in @media print) */}
      <div className="print-only text-center border-b-2 border-black pb-3 mb-5">
        <div className="print-report-title uppercase">TÜRKMENISTANYŇ BILIM MINISTRLIGI</div>
        <div className="print-report-subtitle italic mt-1">
          «Göreldeli» — Ýeňiji Talyplar we Ýolbaşçy Mugallymlar Binýady
        </div>
        <h2 className="print-report-title uppercase mt-3">
          GÖRELDELI TALYPLARYŇ WE MUGALLYMLARYŇ RESMI SANAWY
        </h2>
        <div className="text-sm mt-1">
          Senesi: {new Date().toLocaleDateString('tk-TM')} ý. &nbsp;|&nbsp; Jemi şahs: {filteredPeople.length}
          {filterSummary ? ` | ${filterSummary}` : ''}
        </div>
      </div>

      {/* Header and Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Katalog & Profiller</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-neutral-900 dark:text-neutral-100 font-display mt-1">
            Göreldeli Talyplar we Ýolbaşçy Mugallymlar
          </h2>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Ýurdumyzyň ýaryşlarda baýrakly orun alan ýaşlarynyň we olary taýýarlan halypalarynyň maglumat sanawy ({filteredPeople.length} şahs)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-200 bg-emerald-100/70 hover:bg-emerald-200 dark:bg-emerald-950/70 dark:hover:bg-emerald-900 border border-emerald-300 dark:border-emerald-700 rounded-lg transition-colors shadow-xs cursor-pointer"
            title="Sanawy kagyza çap etmek"
          >
            <Printer className="w-4 h-4 text-emerald-700 dark:text-emerald-300" />
            <span>Çap Et</span>
          </button>

          <button
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors shadow-xs cursor-pointer"
            title="Sanawy PDF görnüşinde ýüklemek"
          >
            <Download className="w-4 h-4" />
            <span>PDF Eksport</span>
          </button>

          <button
            onClick={onOpenAddModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Täze Şahs Goşmak</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 shadow-xs space-y-3.5 no-print">
        {/* Row 1: Search & Type Segments */}
        <div className="flex flex-col lg:flex-row gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ady, familiýasy, fakulteti, topary ýa-da kafedrasy boýunça gözleg..."
              aria-label="Şahslary gözlemek"
              className="w-full pl-9 pr-20 py-2 text-sm bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 cursor-pointer"
              >
                Arassala
              </button>
            )}
          </div>

          {/* Segmented Control for Role */}
          <div className="flex items-center gap-1 p-1 bg-neutral-100 dark:bg-neutral-800 rounded-lg shrink-0 overflow-x-auto">
            <button
              onClick={() => setSelectedType('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                selectedType === 'all'
                  ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs font-semibold'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
              }`}
            >
              Ählisi ({people.length})
            </button>
            <button
              onClick={() => setSelectedType('talyp')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                selectedType === 'talyp'
                  ? 'bg-white dark:bg-neutral-900 text-emerald-700 dark:text-emerald-400 shadow-xs font-semibold'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              Talyplar ({people.filter((p) => p.type === 'talyp').length})
            </button>
            <button
              onClick={() => setSelectedType('mugallym')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                selectedType === 'mugallym'
                  ? 'bg-white dark:bg-neutral-900 text-emerald-700 dark:text-emerald-400 shadow-xs font-semibold'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              Mugallymlar ({people.filter((p) => p.type === 'mugallym').length})
            </button>
            <button
              onClick={() => setSelectedType('gutaran')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                selectedType === 'gutaran'
                  ? 'bg-white dark:bg-neutral-900 text-emerald-700 dark:text-emerald-400 shadow-xs font-semibold'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
              }`}
            >
              <Award className="w-3.5 h-3.5 text-amber-500" />
              Uçurymlar ({people.filter((p) => p.type === 'gutaran').length})
            </button>
            <button
              onClick={() => setSelectedType('isgar')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                selectedType === 'isgar'
                  ? 'bg-white dark:bg-neutral-900 text-emerald-700 dark:text-emerald-400 shadow-xs font-semibold'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5 text-emerald-600" />
              Ylmy işgärler ({people.filter((p) => p.type === 'isgar').length})
            </button>
          </div>
        </div>

        {/* Row 2: Faculty, Award Type, Course & Sort Filters */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pt-2.5 border-t border-neutral-100 dark:border-neutral-800 text-xs">
          {/* Faculty & Award Type Dropdowns */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Faculty Filter */}
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-neutral-400 font-medium flex items-center gap-1 shrink-0">
                <Building2 className="w-3.5 h-3.5" />
                Fakultet:
              </span>
              <select
                value={selectedFaculty}
                onChange={(e) => setSelectedFaculty(e.target.value)}
                aria-label="Fakultet boýunça filtr"
                className="max-w-[240px] sm:max-w-[280px] truncate px-2.5 py-1.5 text-xs bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-800 dark:text-neutral-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
              >
                <option value="all">Ähli fakultetler</option>
                {facultyOptions.map((fac) => (
                  <option key={fac} value={fac}>
                    {fac}
                  </option>
                ))}
              </select>
            </div>

            {/* Award Type Filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-neutral-400 font-medium flex items-center gap-1 shrink-0">
                <Trophy className="w-3.5 h-3.5 text-amber-500" />
                Baýrak:
              </span>
              <select
                value={selectedAward}
                onChange={(e) => setSelectedAward(e.target.value)}
                aria-label="Baýrak görnüşi boýunça filtr"
                className="px-2.5 py-1.5 text-xs bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-800 dark:text-neutral-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
              >
                <option value="all">Ähli baýraklar</option>
                <option value="gold">🥇 Altyn medal (I orun)</option>
                <option value="silver">🥈 Kümüş medal (II orun)</option>
                <option value="bronze">🥉 Bürünç medal (III orun)</option>
                <option value="Gran-Pri">🏆 Gran-Pri</option>
                <option value="Hormat haty">📜 Hormat haty</option>
                <option value="Ýörite baýrak">⭐ Ýörite baýrak</option>
              </select>
            </div>

            {/* Alumni Graduation Academic Year Filter */}
            {gradAcademicYearOptions.length > 0 && (
              <div className="flex items-center gap-1.5">
                <span className="text-neutral-400 font-medium flex items-center gap-1 shrink-0">
                  <GraduationCap className="w-3.5 h-3.5 text-emerald-600" />
                  Uçurym okuw ýyly:
                </span>
                <select
                  value={selectedGradYear}
                  onChange={(e) => setSelectedGradYear(e.target.value)}
                  aria-label="Okuwy tamamlan ýyly boýunça filtr"
                  className="px-2.5 py-1.5 text-xs bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-800 dark:text-neutral-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
                >
                  <option value="all">Ähli uçurym ýyllary</option>
                  {gradAcademicYearOptions.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr} okuw ýyly
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Scientific Researcher Toggle */}
            <button
              type="button"
              onClick={() => setOnlyResearchers((prev) => !prev)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer whitespace-nowrap ${
                onlyResearchers
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                  : 'bg-neutral-50 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-700'
              }`}
              title="Diňe ylmy iş alyp barýan ýa-da alyp baran şahslary görkezmek"
            >
              <FlaskConical className={`w-3.5 h-3.5 ${onlyResearchers ? 'text-white' : 'text-emerald-600 dark:text-emerald-400'}`} />
              <span>Ylmy işgärler ({people.filter((p) => p.type === 'isgar' || (p.type !== 'talyp' && p.isResearcher)).length})</span>
            </button>
          </div>

          {/* Course, Sort & Clear Filters */}
          <div className="flex flex-wrap items-center justify-between xl:justify-end gap-3">
            {/* Course Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-neutral-400 font-medium flex items-center gap-1">
                <Filter className="w-3.5 h-3.5" />
                Kurs:
              </span>
              <div className="flex flex-wrap items-center gap-1">
                {['all', '1', '2', '3', '4', '5'].map((crs) => (
                  <button
                    key={crs}
                    onClick={() => setSelectedCourse(crs)}
                    className={`px-2 py-1 rounded text-xs transition-colors cursor-pointer ${
                      selectedCourse === crs
                        ? 'bg-emerald-600 text-white font-medium'
                        : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    {crs === 'all' ? 'Ählisi' : `${crs}-nji`}
                  </button>
                ))}
              </div>
            </div>

            {/* Sort Selector */}
            <div className="flex items-center gap-1.5">
              <span className="text-neutral-400 font-medium flex items-center gap-1">
                <ArrowUpDown className="w-3.5 h-3.5" />
                Tertiple:
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'points' | 'name' | 'awards')}
                aria-label="Tertiplemek"
                className="px-2.5 py-1.5 text-xs bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-800 dark:text-neutral-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
              >
                <option value="points">Reýting baly boýunça</option>
                <option value="awards">Baýrak sany boýunça</option>
                <option value="name">Elipbiý tertibinde</option>
              </select>
            </div>

            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Arassala</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Cards Grid: Large prominent photo on one side + photo zoom trigger */}
      {filteredPeople.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-neutral-900 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-800 no-print">
          <p className="text-neutral-500 dark:text-neutral-400 text-sm">
            Gözlegiňize ýa-da saýlanan filtrleriňize gabat gelýän talyp ýa-da mugallym tapylmady.
          </p>
          <button
            onClick={resetFilters}
            className="mt-3 text-xs text-emerald-600 dark:text-emerald-400 hover:underline font-medium cursor-pointer"
          >
            Filtrleri arassala
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 screen-only-when-printing">
          {filteredPeople.map((person) => {
            const isStudent = person.type === 'talyp';
            const isStaffResearcher = person.type === 'isgar';
            const fullName = `${person.lastName} ${person.firstName} ${person.fatherName || ''}`.trim();
            const subtitleText = isStudent
              ? `${person.course}-nji kurs · ${person.groupName} · ${person.university}`
              : isStaffResearcher
              ? `${person.scientificDegree || person.academicTitle || 'Ylmy işgär'} · ${person.groupName || person.faculty}`
              : `${person.academicTitle || 'Mugallym'} · ${person.groupName}`;

            return (
              <div
                key={person.id}
                className="group bg-white dark:bg-neutral-900 border border-neutral-200/90 dark:border-neutral-800 hover:border-emerald-500/60 dark:hover:border-emerald-500/60 rounded-2xl overflow-hidden transition-all duration-300 shadow-xs hover:shadow-lg flex flex-col sm:flex-row"
              >
                {/* Side 1: Large Prominent Photo on the Left with Zoom Overlay */}
                <div className="relative w-full h-56 sm:h-auto sm:w-48 md:w-52 sm:shrink-0 bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                  <img
                    src={person.photoUrl}
                    alt={fullName}
                    className="w-full h-full object-cover object-top sm:object-center group-hover:scale-105 transition-transform duration-300"
                    referrerPolicy="no-referrer"
                  />

                  {/* Zoom Action Button Overlay */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onViewLargePhoto(person.photoUrl, fullName, subtitleText);
                    }}
                    title="Suraty uly görnüşde görmek üçin basyň"
                    className="absolute bottom-3 right-3 px-2.5 py-1.5 bg-neutral-950/80 hover:bg-emerald-600 text-white rounded-lg backdrop-blur-xs transition-colors shadow-md flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                    <span>Uly gör</span>
                  </button>

                  {/* Medal ribbon badge on photo (Not shown for scientific staff researchers) */}
                  {!isStaffResearcher && person.goldMedals > 0 && (
                    <span
                      className="absolute top-3 left-3 bg-amber-400 text-neutral-950 text-xs font-bold px-2.5 py-1 rounded-md shadow-md flex items-center gap-1"
                      title="Altyn medal gazanan"
                    >
                      🥇 {person.goldMedals} Altyn
                    </span>
                  )}
                </div>

                {/* Side 2: Profile Content & Details (min-w-0 ensures no overflow) */}
                <div
                  onClick={() => onSelectPerson(person)}
                  className="p-5 flex-1 min-w-0 flex flex-col justify-between cursor-pointer space-y-3.5"
                >
                  <div className="space-y-2 min-w-0">
                    {/* Top unboxed metadata line */}
                    <div className="flex items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                      <span className="font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider text-[11px] truncate">
                        {person.type === 'gutaran'
                          ? `Uçurym · ${
                              person.graduationAcademicYear ||
                              `${(person.graduationYear || 2024) - 1}-${person.graduationYear || 2024}`
                            }`
                          : person.type === 'talyp'
                          ? 'Göreldeli Talyp'
                          : isStaffResearcher
                          ? 'Ylmy işgär'
                          : 'Ýolbaşçy Mugallym'}
                      </span>
                      {isStaffResearcher ? (
                        <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-400 shrink-0">
                          {person.researchStatus === 'tamamlan' ? 'Öňki ylmy işgär' : 'Häzirki ylmy işgär'}
                        </span>
                      ) : (
                        <span className="font-mono tabular-nums font-extrabold text-amber-600 dark:text-amber-400 text-sm shrink-0 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded border border-amber-200/50 dark:border-amber-800/40">
                          {person.points} bal
                        </span>
                      )}
                    </div>

                    {/* Full Name with clean wrapping */}
                    <div className="min-w-0">
                      <h3 className="font-bold text-lg sm:text-xl text-neutral-900 dark:text-neutral-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors leading-snug break-words">
                        {person.lastName} {person.firstName}
                      </h3>
                      {person.fatherName && (
                        <p className="text-xs text-neutral-400 dark:text-neutral-500 break-words">
                          {person.fatherName}
                        </p>
                      )}
                    </div>

                    {/* Academic info */}
                    <div className="text-xs text-neutral-700 dark:text-neutral-300 font-medium min-w-0">
                      {person.type === 'gutaran' ? (
                        <div className="space-y-0.5 min-w-0">
                          <span className="text-emerald-800 dark:text-emerald-400 font-bold block">
                            🎓 Tamamlan okuw ýyly:{' '}
                            {person.graduationAcademicYear ||
                              `${(person.graduationYear || 2024) - 1}-${person.graduationYear || 2024}`}
                            {person.groupName ? ` · ${person.groupName}` : ''}
                          </span>
                          {person.currentWorkplace && (
                            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 line-clamp-1 break-words">
                              Iş ýeri: {person.currentWorkplace}
                            </p>
                          )}
                        </div>
                      ) : person.type === 'talyp' ? (
                        <span className="break-words">
                          {person.course}-nji kurs · {person.groupName}
                        </span>
                      ) : isStaffResearcher ? (
                        <span className="text-emerald-800 dark:text-emerald-300 font-bold break-words">
                          {person.academicTitle || 'Ylmy işgär'}
                          {person.groupName ? ` · ${person.groupName}` : ''}
                        </span>
                      ) : (
                        <span className="text-emerald-800 dark:text-emerald-300 font-bold break-words">
                          {person.academicTitle || 'Mugallym'}
                        </span>
                      )}
                    </div>

                    {/* University & Department with break-words instead of clipping */}
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 space-y-0.5 min-w-0">
                      <p className="font-semibold text-neutral-700 dark:text-neutral-300 line-clamp-2 break-words">
                        {person.faculty}
                      </p>
                      <p className="text-neutral-400 dark:text-neutral-500 line-clamp-1 break-words">
                        {person.university}
                      </p>
                      {(isStaffResearcher || (person.type !== 'talyp' && person.isResearcher)) && person.scientificDegree && (
                        <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1 pt-0.5 break-words">
                          <FlaskConical className="w-3 h-3 shrink-0" />
                          <span>{person.scientificDegree}</span>
                        </p>
                      )}
                    </div>

                    {/* Bio snippet */}
                    {person.bio && (
                      <p className="text-xs text-neutral-600 dark:text-neutral-400 line-clamp-2 leading-relaxed break-words pt-0.5">
                        {person.bio}
                      </p>
                    )}
                  </div>

                  {/* Footer Awards / Research Metrics & View Details CTA */}
                  <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                    {isStaffResearcher ? (
                      <div className="flex items-center gap-2 font-mono text-xs text-neutral-600 dark:text-neutral-300 tabular-nums">
                        <span><strong>{person.publicationsCount ?? 0}</strong> makala</span>
                        <span className="text-neutral-300 dark:text-neutral-700">·</span>
                        <span><strong>{person.patentsCount ?? 0}</strong> patent</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 font-mono text-xs">
                        <span className="text-amber-500 font-bold" title="Altyn">{person.goldMedals}🥇</span>
                        <span className="text-slate-400 font-bold" title="Kümüş">{person.silverMedals}🥈</span>
                        <span className="text-amber-700 font-bold" title="Bürünç">{person.bronzeMedals}🥉</span>
                        <span className="text-neutral-400 ml-1">({person.totalAwards} baýrak)</span>
                      </div>
                    )}

                    <span className="font-bold text-emerald-600 dark:text-emerald-400 group-hover:translate-x-0.5 transition-transform flex items-center gap-1">
                      <span>Doly profil</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Print-Only Formal Table & Signature Block */}
      <div className="print-only">
        <table className="print-only-table">
          <thead>
            <tr>
              <th style={{ width: '40px', textAlign: 'center' }}>№</th>
              <th>Familiýasy, Ady, Atasynyň ady</th>
              <th>Derejesi / Topary</th>
              <th>Fakulteti</th>
              <th style={{ width: '115px', textAlign: 'center' }}>Medallar</th>
              <th style={{ width: '65px', textAlign: 'center' }}>Bal</th>
            </tr>
          </thead>
          <tbody>
            {filteredPeople.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center' }}>
                  Gözlege laýyk gelýän maglumat tapylmady.
                </td>
              </tr>
            ) : (
              filteredPeople.map((person, idx) => {
                const fullName = `${person.lastName} ${person.firstName} ${person.fatherName || ''}`.trim();
                const roleLabel =
                  person.type === 'gutaran'
                    ? `Uçurym (${
                        person.graduationAcademicYear ||
                        `${(person.graduationYear || 2024) - 1}-${person.graduationYear || 2024}`
                      } okuw ýyly)`
                    : person.type === 'talyp'
                    ? `Talyp · ${person.course || ''}-nji kurs (${person.groupName})`
                    : person.type === 'isgar'
                    ? `${person.scientificDegree || person.academicTitle || 'Ylmy işgär'} (${person.groupName || 'Ylmy bölüm'})`
                    : `${person.academicTitle || 'Mugallym'} (${person.groupName})`;

                return (
                  <tr key={`print-person-${person.id}`}>
                    <td style={{ textAlign: 'center' }}>{idx + 1}</td>
                    <td style={{ fontWeight: 'bold' }}>{fullName}</td>
                    <td>{roleLabel}</td>
                    <td>{person.faculty || '—'}</td>
                    <td style={{ textAlign: 'center' }}>
                      {person.type === 'isgar'
                        ? '—'
                        : `${person.goldMedals}A / ${person.silverMedals}K / ${person.bronzeMedals}B`}
                    </td>
                    <td style={{ textAlign: 'center', fontWeight: 'bold' }}>
                      {person.type === 'isgar' ? '—' : person.points}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        <div className="mt-8 pt-4 border-t border-black flex justify-between">
          <div>
            <strong>Resmi tassyklama:</strong> Jogapkär wekil _______________________
          </div>
          <div>
            <strong>Senesi:</strong> {new Date().toLocaleDateString('tk-TM')} ý.
          </div>
        </div>
      </div>
    </div>
  );
};
