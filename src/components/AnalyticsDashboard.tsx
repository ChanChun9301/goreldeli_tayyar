import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  TrendingUp,
  Award,
  Trophy,
  GraduationCap,
  Building2,
  Calendar,
  Layers,
  Sparkles,
  ArrowUpRight,
  Lightbulb,
  Dumbbell,
  BarChart2,
  RotateCcw,
  BookOpen,
  FileText,
} from 'lucide-react';
import { Person, Competition, StudentWork } from '../types';

interface AnalyticsDashboardProps {
  people: Person[];
  competitions: Competition[];
  studentWorks?: StudentWork[];
  isDark?: boolean;
  onOpenAnnualReport?: () => void;
}

type MedalKind = 'gold' | 'silver' | 'bronze' | 'other';

function classifyAward(award: string): { kind: MedalKind; points: number } {
  const aw = (award || '').toLowerCase();
  if (aw.includes('altyn') || aw.includes('gran-pri') || aw.includes('i orun') || aw.includes('1-nji')) {
    return { kind: 'gold', points: 100 };
  }
  if (aw.includes('kümüş') || aw.includes('ii orun') || aw.includes('2-nji')) {
    return { kind: 'silver', points: 60 };
  }
  if (aw.includes('bürünç') || aw.includes('iii orun') || aw.includes('3-nji')) {
    return { kind: 'bronze', points: 40 };
  }
  return { kind: 'other', points: 10 };
}

function getCompetitionYear(c: Competition): string {
  const m = (c.date || '').match(/^(\d{4})/);
  return m ? m[1] : '';
}

function dateToAcademicYear(dateStr?: string): string {
  const m = (dateStr || '').match(/^(\d{4})(?:-(\d{2}))?/);
  if (!m) return '';
  const year = Number(m[1]);
  const month = m[2] ? Number(m[2]) : 9;
  if (!Number.isFinite(year) || year < 1900) return '';
  if (month >= 9) {
    return `${year}-${year + 1}`;
  }
  return `${year - 1}-${year}`;
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  people,
  competitions,
  studentWorks = [],
  isDark = false,
  onOpenAnnualReport,
}) => {
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [metricType, setMetricType] = useState<'medals' | 'points'>('medals');
  const [competitionTypeMetric, setCompetitionTypeMetric] = useState<'overview' | 'medals'>('overview');

  const peopleById = useMemo(() => {
    const map = new Map<string, Person>();
    people.forEach((p) => map.set(p.id, p));
    return map;
  }, [people]);

  // Available competition years strictly derived from actual competition records
  const availableYears = useMemo(() => {
    const yearsSet = new Set<string>();
    competitions.forEach((c) => {
      const y = getCompetitionYear(c);
      if (y) yearsSet.add(y);
    });
    return Array.from(yearsSet).sort().reverse();
  }, [competitions]);

  // Filtered competitions by selected year
  const filteredCompetitions = useMemo(() => {
    if (selectedYear === 'all') return competitions;
    return competitions.filter((c) => getCompetitionYear(c) === selectedYear);
  }, [competitions, selectedYear]);

  // 1. Department / Faculty Aggregation (Filtered dynamically when a year is selected!)
  const departmentData = useMemo(() => {
    const deptMap = new Map<
      string,
      {
        name: string;
        shortName: string;
        gold: number;
        silver: number;
        bronze: number;
        totalAwards: number;
        points: number;
        studentIds: Set<string>;
        studentCount: number;
      }
    >();

    const getOrCreateDept = (rawFaculty: string) => {
      let shortName = rawFaculty
        .replace(/fakulteti/gi, '')
        .replace(/kafedrasy/gi, '')
        .trim();
      if (shortName.length > 22) {
        shortName = shortName.slice(0, 20) + '…';
      }
      const existing = deptMap.get(rawFaculty) || {
        name: rawFaculty,
        shortName: shortName || rawFaculty,
        gold: 0,
        silver: 0,
        bronze: 0,
        totalAwards: 0,
        points: 0,
        studentIds: new Set<string>(),
        studentCount: 0,
      };
      deptMap.set(rawFaculty, existing);
      return existing;
    };

    if (selectedYear === 'all') {
      // Aggregate cumulative awards from non-staff people
      people.forEach((p) => {
        if (p.type === 'isgar') return;
        const rawFaculty = p.faculty || p.groupName || 'Umumy fakultet';
        const existing = getOrCreateDept(rawFaculty);
        existing.gold += p.goldMedals || 0;
        existing.silver += p.silverMedals || 0;
        existing.bronze += p.bronzeMedals || 0;
        existing.totalAwards +=
          p.totalAwards || (p.goldMedals || 0) + (p.silverMedals || 0) + (p.bronzeMedals || 0);
        existing.points += p.points || 0;
        existing.studentIds.add(p.id);
        existing.studentCount = existing.studentIds.size;
      });
    } else {
      // Aggregate strictly from competitions in the selected year
      filteredCompetitions.forEach((comp) => {
        const supervisor = comp.supervisorId ? peopleById.get(comp.supervisorId) : undefined;
        const participants = comp.participants || [];

        if (participants.length === 0) {
          const fallbackFaculty =
            (supervisor && supervisor.type !== 'isgar' ? supervisor.faculty : '') ||
            comp.category ||
            'Umumy fakultet';
          const dept = getOrCreateDept(fallbackFaculty);
          const { kind, points } = classifyAward(comp.mainAward);
          if (kind === 'gold') dept.gold += 1;
          else if (kind === 'silver') dept.silver += 1;
          else if (kind === 'bronze') dept.bronze += 1;
          dept.totalAwards += 1;
          dept.points += points;
          return;
        }

        participants.forEach((part) => {
          const student = peopleById.get(part.studentId);
          if (student?.type === 'isgar') return;
          const rawFaculty =
            student?.faculty ||
            (supervisor && supervisor.type !== 'isgar' ? supervisor.faculty : '') ||
            comp.category ||
            'Umumy fakultet';
          const dept = getOrCreateDept(rawFaculty);
          const { kind, points } = classifyAward(part.award || comp.mainAward);
          if (kind === 'gold') dept.gold += 1;
          else if (kind === 'silver') dept.silver += 1;
          else if (kind === 'bronze') dept.bronze += 1;
          dept.totalAwards += 1;
          dept.points += points;
          if (part.studentId) {
            dept.studentIds.add(part.studentId);
            dept.studentCount = dept.studentIds.size;
          } else {
            dept.studentCount += 1;
          }
        });
      });
    }

    return Array.from(deptMap.values())
      .filter((d) => d.totalAwards > 0 || d.points > 0)
      .sort((a, b) =>
        metricType === 'medals'
          ? b.totalAwards - a.totalAwards || b.gold - a.gold || b.points - a.points
          : b.points - a.points || b.totalAwards - a.totalAwards
      )
      .slice(0, 6);
  }, [people, peopleById, filteredCompetitions, selectedYear, metricType]);

  // 2. Annual Participation & Victories Growth Data strictly from actual DB records
  const annualGrowthData = useMemo(() => {
    const yearMap = new Map<
      string,
      {
        rawYear: string;
        year: string;
        competitions: number;
        participants: number;
        awards: number;
        international: number;
      }
    >();

    competitions.forEach((c) => {
      const y = getCompetitionYear(c);
      if (!y) return;
      const existing = yearMap.get(y) || {
        rawYear: y,
        year: `${y} ý.`,
        competitions: 0,
        participants: 0,
        awards: 0,
        international: 0,
      };
      existing.competitions += 1;
      const partCount = c.participants?.length || 1;
      existing.participants += partCount;
      existing.awards +=
        c.participants && c.participants.length > 0 ? c.participants.length : 1;
      if (c.level === 'Halkara') {
        existing.international += 1;
      }
      yearMap.set(y, existing);
    });

    return Array.from(yearMap.values()).sort((a, b) => a.rawYear.localeCompare(b.rawYear));
  }, [competitions]);

  // 2b. Academic-Year Annual Growth Diagram (Okuw ýyly boýunça umumy baýraklar we ylmy işler)
  const academicYearGrowthData = useMemo(() => {
    const map = new Map<
      string,
      {
        academicYear: string;
        label: string;
        totalAwards: number;
        scientificWorks: number;
        diplomCount: number;
        yyllykCount: number;
        competitionsCount: number;
        gold: number;
        silver: number;
        bronze: number;
      }
    >();

    const getOrCreate = (ay: string) => {
      const normalized = ay.trim();
      const existing = map.get(normalized) || {
        academicYear: normalized,
        label: `${normalized} o/ý`,
        totalAwards: 0,
        scientificWorks: 0,
        diplomCount: 0,
        yyllykCount: 0,
        competitionsCount: 0,
        gold: 0,
        silver: 0,
        bronze: 0,
      };
      map.set(normalized, existing);
      return existing;
    };

    competitions.forEach((c) => {
      const ay = dateToAcademicYear(c.date);
      if (!ay) return;
      const entry = getOrCreate(ay);
      entry.competitionsCount += 1;
      const parts = c.participants || [];
      if (parts.length === 0) {
        entry.totalAwards += 1;
        const { kind } = classifyAward(c.mainAward);
        if (kind === 'gold') entry.gold += 1;
        else if (kind === 'silver') entry.silver += 1;
        else if (kind === 'bronze') entry.bronze += 1;
      } else {
        parts.forEach((pt) => {
          const st = pt.studentId ? peopleById.get(pt.studentId) : undefined;
          if (st?.type === 'isgar') return;
          entry.totalAwards += 1;
          const { kind } = classifyAward(pt.award || c.mainAward);
          if (kind === 'gold') entry.gold += 1;
          else if (kind === 'silver') entry.silver += 1;
          else if (kind === 'bronze') entry.bronze += 1;
        });
      }
    });

    studentWorks.forEach((w) => {
      const ay = (w.academicYear || '').trim();
      if (!ay) return;
      const entry = getOrCreate(ay);
      entry.scientificWorks += 1;
      if (w.workType === 'diplom') {
        entry.diplomCount += 1;
      } else {
        entry.yyllykCount += 1;
      }
    });

    return Array.from(map.values()).sort((a, b) =>
      a.academicYear.localeCompare(b.academicYear)
    );
  }, [competitions, studentWorks, peopleById]);

  const academicGrowthSummary = useMemo(() => {
    const totalAwardsSum = academicYearGrowthData.reduce((s, d) => s + d.totalAwards, 0);
    const totalWorksSum = academicYearGrowthData.reduce((s, d) => s + d.scientificWorks, 0);
    const topAcademicYear = [...academicYearGrowthData].sort(
      (a, b) => b.totalAwards + b.scientificWorks - (a.totalAwards + a.scientificWorks)
    )[0];
    return {
      totalAwardsSum,
      totalWorksSum,
      topAcademicYear,
    };
  }, [academicYearGrowthData]);

  // 3. Distribution by Competition Level (Pie / Donut)
  const levelDistributionData = useMemo(() => {
    const levelCounts: Record<string, number> = {
      'Halkara': 0,
      'Döwlet': 0,
      'ÝOJ-ara': 0,
      'Uniwersitet içi': 0,
      'Welaýat': 0,
    };

    filteredCompetitions.forEach((c) => {
      if (levelCounts[c.level] !== undefined) {
        levelCounts[c.level] += 1;
      } else if (c.level) {
        levelCounts[c.level] = (levelCounts[c.level] || 0) + 1;
      }
    });

    const colors: Record<string, string> = {
      'Halkara': '#059669',
      'Döwlet': '#0284c7',
      'ÝOJ-ara': '#d97706',
      'Uniwersitet içi': '#8b5cf6',
      'Welaýat': '#64748b',
    };

    return Object.entries(levelCounts)
      .filter(([_, count]) => count > 0)
      .map(([name, value]) => ({
        name,
        value,
        color: colors[name] || '#10b981',
      }));
  }, [filteredCompetitions]);

  // 4. Awards by Category / Domain (strictly filtered, no synthetic padding)
  const categoryData = useMemo(() => {
    const catMap = new Map<string, number>();

    filteredCompetitions.forEach((c) => {
      const cat = c.category || 'Beýleki';
      catMap.set(cat, (catMap.get(cat) || 0) + (c.participants?.length || 1));
    });

    return Array.from(catMap.entries())
      .map(([name, count]) => {
        let shortName = name;
        if (shortName.length > 20) shortName = shortName.slice(0, 18) + '…';
        return { name, shortName, count };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [filteredCompetitions]);

  // 5. Bäsleşik Statistika (Olimpiada, Ylmy taslama, Sport) — strictly real filtered counts
  const competitionTypesData = useMemo(() => {
    const classify = (c: Competition): 'olimpiada' | 'ylmy' | 'sport' => {
      const text = `${c.title} ${c.category} ${c.description || ''} ${c.organizer || ''}`.toLowerCase();
      if (
        text.includes('sport') ||
        text.includes('şahmat') ||
        text.includes('çempionat') ||
        text.includes('futbol') ||
        text.includes('göreş') ||
        text.includes('atletika') ||
        text.includes('tennis') ||
        text.includes('woleýbol')
      ) {
        return 'sport';
      }
      if (
        text.includes('taslama') ||
        text.includes('ylmy') ||
        text.includes('innowasiýa') ||
        text.includes('startap') ||
        text.includes('patent') ||
        text.includes('robototehnika') ||
        text.includes('kiberhowpsuzlyk') ||
        text.includes('taslamasy')
      ) {
        return 'ylmy';
      }
      return 'olimpiada';
    };

    const stats = {
      olimpiada: {
        id: 'olimpiada',
        name: 'Olimpiada',
        fullTitle: 'Ders & Ylmy Olimpiadalar',
        competitionsCount: 0,
        participantsCount: 0,
        gold: 0,
        silver: 0,
        bronze: 0,
        totalMedals: 0,
        color: '#059669',
      },
      ylmy: {
        id: 'ylmy',
        name: 'Ylmy taslama',
        fullTitle: 'Ylmy Taslamalar & Startaplar',
        competitionsCount: 0,
        participantsCount: 0,
        gold: 0,
        silver: 0,
        bronze: 0,
        totalMedals: 0,
        color: '#0284c7',
      },
      sport: {
        id: 'sport',
        name: 'Sport',
        fullTitle: 'Sport & Bedenterbiýe Ýaryşlary',
        competitionsCount: 0,
        participantsCount: 0,
        gold: 0,
        silver: 0,
        bronze: 0,
        totalMedals: 0,
        color: '#d97706',
      },
    };

    filteredCompetitions.forEach((c) => {
      const key = classify(c);
      const target = stats[key];
      target.competitionsCount += 1;
      target.participantsCount += c.participants?.length || 1;

      if (c.participants && c.participants.length > 0) {
        c.participants.forEach((p) => {
          const { kind } = classifyAward(p.award || c.mainAward);
          if (kind === 'gold') target.gold += 1;
          else if (kind === 'silver') target.silver += 1;
          else if (kind === 'bronze') target.bronze += 1;
        });
      } else {
        const { kind } = classifyAward(c.mainAward);
        if (kind === 'gold') target.gold += 1;
        else if (kind === 'silver') target.silver += 1;
        else if (kind === 'bronze') target.bronze += 1;
      }
      target.totalMedals = target.gold + target.silver + target.bronze;
    });

    return Object.values(stats);
  }, [filteredCompetitions]);

  // High-level KPI totals (Dynamically computed per selectedYear!)
  const kpiStats = useMemo(() => {
    let gold = 0;
    let silver = 0;
    let bronze = 0;
    let totalParticipants = 0;
    const uniqueStudentIds = new Set<string>();

    filteredCompetitions.forEach((comp) => {
      const parts = comp.participants || [];
      totalParticipants += parts.length || 1;
      if (parts.length === 0) {
        const { kind } = classifyAward(comp.mainAward);
        if (kind === 'gold') gold += 1;
        else if (kind === 'silver') silver += 1;
        else if (kind === 'bronze') bronze += 1;
      } else {
        parts.forEach((pt) => {
          if (pt.studentId) uniqueStudentIds.add(pt.studentId);
          const { kind } = classifyAward(pt.award || comp.mainAward);
          if (kind === 'gold') gold += 1;
          else if (kind === 'silver') silver += 1;
          else if (kind === 'bronze') bronze += 1;
        });
      }
    });

    // When showing all years and some students have medals stored outside competitions, honor higher real total
    if (selectedYear === 'all') {
      const nonStaff = people.filter((p) => p.type !== 'isgar');
      const peopleGold = nonStaff.reduce((acc, p) => acc + (p.goldMedals || 0), 0);
      const peopleSilver = nonStaff.reduce((acc, p) => acc + (p.silverMedals || 0), 0);
      const peopleBronze = nonStaff.reduce((acc, p) => acc + (p.bronzeMedals || 0), 0);
      gold = Math.max(gold, peopleGold);
      silver = Math.max(silver, peopleSilver);
      bronze = Math.max(bronze, peopleBronze);
    }

    const totalMedals = gold + silver + bronze;
    const internationalCount = filteredCompetitions.filter((c) => c.level === 'Halkara').length;

    // Year-over-year or multi-year participation delta
    let growthLabel = `${filteredCompetitions.length} bäsleşik`;
    let growthSub = `${totalParticipants} gatnaşyjy (${uniqueStudentIds.size || totalParticipants} talyp)`;

    if (selectedYear !== 'all') {
      const prevYearStr = String(Number(selectedYear) - 1);
      const prevComps = competitions.filter((c) => getCompetitionYear(c) === prevYearStr);
      const prevParts = prevComps.reduce((sum, c) => sum + (c.participants?.length || 1), 0);
      if (prevParts > 0) {
        const pct = Math.round(((totalParticipants - prevParts) / prevParts) * 100);
        growthLabel = `${pct >= 0 ? '+' : ''}${pct}%`;
        growthSub = `${prevYearStr} ýyl bilen deňeşdirilende (${prevParts} → ${totalParticipants})`;
      } else {
        growthLabel = `${totalParticipants}`;
        growthSub = `${selectedYear} ýylda jemi ${filteredCompetitions.length} bäsleşik geçirildi`;
      }
    } else if (annualGrowthData.length >= 2) {
      const first = annualGrowthData[0];
      const latest = annualGrowthData[annualGrowthData.length - 1];
      if (first.participants > 0) {
        const pct = Math.round(
          ((latest.participants - first.participants) / first.participants) * 100
        );
        growthLabel = `${pct >= 0 ? '+' : ''}${pct}%`;
        growthSub = `${first.rawYear}–${latest.rawYear} ýyllar aralygynda (${first.participants} → ${latest.participants} gatnaşyjy)`;
      }
    }

    return {
      gold,
      silver,
      bronze,
      totalMedals,
      internationalCount,
      totalCompetitions: filteredCompetitions.length,
      totalParticipants,
      growthLabel,
      growthSub,
    };
  }, [filteredCompetitions, people, selectedYear, competitions, annualGrowthData]);

  const topFaculty = departmentData[0]?.name || 'Maglumat ýok';
  const topCompetitionType = useMemo(() => {
    const sorted = [...competitionTypesData].sort((a, b) => b.participantsCount - a.participantsCount);
    return sorted[0];
  }, [competitionTypesData]);
  const topCategoryName = categoryData[0]?.name || 'Maglumat ýok';


  // Tooltip theme styling
  const tooltipContentStyle = {
    backgroundColor: isDark ? '#171717' : '#ffffff',
    borderColor: isDark ? '#262626' : '#e5e7eb',
    borderRadius: '12px',
    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
    fontSize: '12px',
    padding: '10px 14px',
    color: isDark ? '#f5f5f5' : '#171717',
  };

  return (
    <div id="analitika" className="space-y-8 scroll-mt-36">
      {/* Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Görkezijiler & Analitika</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-neutral-900 dark:text-neutral-100 font-display mt-1 flex items-center gap-2.5">
            <TrendingUp className="w-7 h-7 text-emerald-600 dark:text-emerald-400 shrink-0" />
            Ýokary Netijeler & Statistika Paneli
          </h2>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Fakultetler boýunça gazanylan baýraklar, bäsleşiklere gatnaşygyň ýyllyk ösüşi we ýaşlarymyzyň sanly üstünlikleri
          </p>
        </div>

        {/* Toolbar Controls: Year Filter & Metric Toggle */}
        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
          {/* Year Selector */}
          <div className="flex items-center gap-1.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg p-1 text-xs shadow-2xs">
            <Calendar className="w-3.5 h-3.5 text-emerald-600 ml-1.5 shrink-0" />
            <label htmlFor="analytics-year-filter" className="sr-only">
              Ýyl boýunça süzmek
            </label>
            <select
              id="analytics-year-filter"
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="bg-white dark:bg-neutral-900 border-none text-neutral-800 dark:text-neutral-200 text-xs font-semibold focus:outline-none py-1 pr-2 cursor-pointer rounded"
            >
              <option value="all" className="bg-white dark:bg-neutral-900">
                Ähli ýyllar
              </option>
              {availableYears.map((yr) => (
                <option key={yr} value={yr} className="bg-white dark:bg-neutral-900">
                  {yr} ýyl
                </option>
              ))}
            </select>
            {selectedYear !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedYear('all')}
                title="Ýyl filtrini arassalamak"
                className="px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900 rounded cursor-pointer flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Arassala</span>
              </button>
            )}
          </div>

          {/* Metric Type Switch */}
          <div className="flex items-center bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg p-1 text-xs shadow-2xs">
            <button
              type="button"
              onClick={() => setMetricType('medals')}
              className={`px-2.5 py-1 rounded font-medium transition-colors cursor-pointer ${
                metricType === 'medals'
                  ? 'bg-emerald-600 text-white font-semibold shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
              }`}
            >
              Medallar sany
            </button>
            <button
              type="button"
              onClick={() => setMetricType('points')}
              className={`px-2.5 py-1 rounded font-medium transition-colors cursor-pointer ${
                metricType === 'points'
                  ? 'bg-emerald-600 text-white font-semibold shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
              }`}
            >
              Reýting baly
            </button>
          </div>

          {onOpenAnnualReport && (
            <button
              type="button"
              onClick={onOpenAnnualReport}
              className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer whitespace-nowrap"
              title="Ýyllyk institusional üstünlikler PDF hasabatyny açmak"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Ýyllyk Hasabat (PDF)</span>
            </button>
          )}
        </div>
      </div>

      {/* Active year filter summary notice */}
      {selectedYear !== 'all' && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 text-xs">
          <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-200 font-medium">
            <Calendar className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Görkezilýän döwür: <strong>{selectedYear} ýyl</strong> · Tapylan bäsleşikler:{' '}
              <strong className="font-mono">{kpiStats.totalCompetitions}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSelectedYear('all')}
            className="text-emerald-700 dark:text-emerald-400 font-bold hover:underline cursor-pointer"
          >
            Ähli ýyllary görkez →
          </button>
        </div>
      )}

      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Awards */}
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-5 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 mb-2">
            <span className="font-semibold uppercase tracking-wider text-[11px]">
              {selectedYear === 'all' ? 'Jemi Medallar' : `${selectedYear} ý. Medallary`}
            </span>
            <Trophy className="w-4 h-4 text-amber-500" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-neutral-900 dark:text-neutral-100 font-display tabular-nums">
              {kpiStats.totalMedals}
            </span>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center">
              <ArrowUpRight className="w-3.5 h-3.5" /> {kpiStats.totalCompetitions} bäsleşik
            </span>
          </div>
          <div className="flex items-center gap-2 mt-3 pt-3 border-t border-neutral-100 dark:border-neutral-800/80 text-[11px] tabular-nums">
            <span className="text-amber-600 dark:text-amber-400 font-bold">🥇 {kpiStats.gold} altyn</span>
            <span>·</span>
            <span className="text-slate-600 dark:text-slate-300 font-bold">🥈 {kpiStats.silver} kümüş</span>
            <span>·</span>
            <span className="text-amber-800 dark:text-amber-600 font-bold">🥉 {kpiStats.bronze} bürünç</span>
          </div>
        </div>

        {/* Card 2: International Victories */}
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-5 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 mb-2">
            <span className="font-semibold uppercase tracking-wider text-[11px]">
              {selectedYear === 'all' ? 'Halkara Bäsleşikler' : `${selectedYear} ý. Halkara`}
            </span>
            <Award className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-neutral-900 dark:text-neutral-100 font-display tabular-nums">
              {kpiStats.internationalCount}
            </span>
            <span className="text-xs text-neutral-400">halkara bäsleşik</span>
          </div>
          <p className="mt-3 pt-3 border-t border-neutral-100 dark:border-neutral-800/80 text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
            Saýlanan döwürdäki jemi {kpiStats.totalCompetitions} bäsleşikden
          </p>
        </div>

        {/* Card 3: Annual Growth / Participants */}
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-5 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 mb-2">
            <span className="font-semibold uppercase tracking-wider text-[11px]">
              {selectedYear === 'all' ? 'Gatnaşyk Ösüşi' : `${selectedYear} ý. Gatnaşyjy`}
            </span>
            <TrendingUp className="w-4 h-4 text-teal-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-emerald-700 dark:text-emerald-400 font-display tabular-nums">
              {kpiStats.growthLabel}
            </span>
            <span className="text-xs text-neutral-400">
              {selectedYear === 'all' ? 'ösüş depgini' : `${kpiStats.totalParticipants} gatnaşyjy`}
            </span>
          </div>
          <p className="mt-3 pt-3 border-t border-neutral-100 dark:border-neutral-800/80 text-[11px] text-neutral-500 dark:text-neutral-400 truncate" title={kpiStats.growthSub}>
            {kpiStats.growthSub}
          </p>
        </div>

        {/* Card 4: Top Department */}
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-5 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 mb-2">
            <span className="font-semibold uppercase tracking-wider text-[11px]">
              {selectedYear === 'all' ? 'Öňdebaryjy Fakultet' : `${selectedYear} ý. Öňdebaryjy`}
            </span>
            <Building2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-base font-bold text-neutral-900 dark:text-neutral-100 truncate mt-1" title={topFaculty}>
            {topFaculty}
          </div>
          <div className="mt-3 pt-3 border-t border-neutral-100 dark:border-neutral-800/80 text-[11px] text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {departmentData[0]
                ? `${departmentData[0].totalAwards} baýrak · ${departmentData[0].points} reýting baly`
                : 'Saýlanan ýyl boýunça netije ýok'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Charts Grid: 2 Large Prominent Visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Number of Awards by Department (Fakultetler boýunça Sylaglar) */}
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
          <div className="mb-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-emerald-600" />
                  Fakultetler & Kafedralar boýunça Baýraklar
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  {metricType === 'medals'
                    ? 'Altyn, kümüş we bürünç medallaryň fakultetler boýunça paýlanyşy'
                    : 'Fakultetleriň toplan umumy reýting ballary'}
                </p>
              </div>
            </div>
          </div>

          {/* Desktop SVG BarChart */}
          {departmentData.length === 0 ? (
            <div className="h-80 flex flex-col items-center justify-center text-center p-6 bg-neutral-50 dark:bg-neutral-800/40 rounded-xl border border-dashed border-neutral-200 dark:border-neutral-800 text-xs text-neutral-500">
              Saýlanan ýyl üçin fakultetler boýunça baýrak maglumaty tapylmady.
            </div>
          ) : (
            <div className="hidden sm:block h-80 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                {metricType === 'medals' ? (
                  <BarChart
                    data={departmentData}
                    margin={{ top: 10, right: 10, left: -20, bottom: 25 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={isDark ? '#262626' : '#f1f5f9'}
                      vertical={false}
                    />
                    <XAxis
                      dataKey="shortName"
                      stroke={isDark ? '#737373' : '#94a3b8'}
                      fontSize={11}
                      tickLine={false}
                      interval={0}
                      angle={-15}
                      textAnchor="end"
                    />
                    <YAxis
                      stroke={isDark ? '#737373' : '#94a3b8'}
                      fontSize={11}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip
                      contentStyle={tooltipContentStyle}
                      formatter={(value: any, name: any) => {
                        const labels: Record<string, string> = {
                          gold: '🥇 Altyn medal',
                          silver: '🥈 Kümüş medal',
                          bronze: '🥉 Bürünç medal',
                        };
                        return [`${value} sany`, labels[name] || name];
                      }}
                      labelFormatter={(label) => `Fakultet: ${label}`}
                    />
                    <Legend
                      verticalAlign="top"
                      align="right"
                      iconType="circle"
                      iconSize={8}
                      wrapperStyle={{ fontSize: '11px', paddingBottom: '10px' }}
                      formatter={(val) => {
                        if (val === 'gold') return 'Altyn';
                        if (val === 'silver') return 'Kümüş';
                        if (val === 'bronze') return 'Bürünç';
                        return val;
                      }}
                    />
                    <Bar dataKey="gold" stackId="a" fill="#eab308" name="gold" radius={[0, 0, 0, 0]} />
                    <Bar dataKey="silver" stackId="a" fill="#94a3b8" name="silver" radius={[0, 0, 0, 0]} />
                    <Bar dataKey="bronze" stackId="a" fill="#d97706" name="bronze" radius={[4, 4, 0, 0]} />
                  </BarChart>
                ) : (
                  <BarChart
                    data={departmentData}
                    margin={{ top: 10, right: 10, left: -10, bottom: 25 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={isDark ? '#262626' : '#f1f5f9'}
                      vertical={false}
                    />
                    <XAxis
                      dataKey="shortName"
                      stroke={isDark ? '#737373' : '#94a3b8'}
                      fontSize={11}
                      tickLine={false}
                      interval={0}
                      angle={-15}
                      textAnchor="end"
                    />
                    <YAxis
                      stroke={isDark ? '#737373' : '#94a3b8'}
                      fontSize={11}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={tooltipContentStyle}
                      formatter={(value: any) => [`${value} bal`, 'Jemi Reýting Baly']}
                      labelFormatter={(label) => `Fakultet: ${label}`}
                    />
                    <Bar
                      dataKey="points"
                      fill="#059669"
                      radius={[6, 6, 0, 0]}
                      name="Reýting Baly"
                    />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          )}

          {/* Mobile View: Vertical Stack Cards for Departments */}
          <div className="block sm:hidden space-y-2 pt-2">
            {departmentData.map((dept, idx) => (
              <div
                key={dept.name}
                className="p-3 bg-neutral-50 dark:bg-neutral-800/50 rounded-xl border border-neutral-100 dark:border-neutral-800 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-5 h-5 rounded-md bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <span className="font-bold text-xs text-neutral-900 dark:text-neutral-100 truncate">
                      {dept.shortName}
                    </span>
                  </div>
                  <span className="font-mono font-bold text-xs text-emerald-700 dark:text-emerald-400 shrink-0">
                    {metricType === 'medals' ? `${dept.totalAwards} medal` : `${dept.points} bal`}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] pt-1 border-t border-neutral-200/50 dark:border-neutral-700/50">
                  <div className="inline-flex items-center gap-1.5 font-mono font-bold text-[11px]">
                    <span className="text-amber-500">🥇{dept.gold}</span>
                    <span className="text-slate-400">🥈{dept.silver}</span>
                    <span className="text-amber-700">🥉{dept.bronze}</span>
                  </div>
                  <span className="text-neutral-500 dark:text-neutral-400">
                    {dept.studentCount} talyp
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="text-[11px] text-neutral-400 mt-2 text-center">
            {selectedYear === 'all'
              ? '* Ähli ýyllar boýunça iň ýokary netijäni görkezen kafedralar we fakultetler'
              : `* ${selectedYear} ýyl boýunça fakultetleriň bäsleşik netijeleri`}
          </div>
        </div>

        {/* Chart 2: Annual Participation Growth (Ýyllar boýunça Gatnaşyk we Ýeňişleriň Ösüşi) */}
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
          <div className="mb-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-600" />
                  Ýyllar boýunça Gatnaşygyň & Ýeňişleriň Ösüşi
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Bäsleşiklere gatnaşan zehinli talyplaryň we gazanylan üstünlikleriň ýyllyk depgini
                </p>
              </div>
            </div>
          </div>

          {/* Desktop SVG AreaChart */}
          <div className="hidden sm:block h-80 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={annualGrowthData}
                margin={{ top: 10, right: 15, left: -20, bottom: 10 }}
              >
                <defs>
                  <linearGradient id="colorParticipants" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="colorAwards" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284c7" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#0284c7" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDark ? '#262626' : '#f1f5f9'}
                  vertical={false}
                />
                <XAxis
                  dataKey="year"
                  stroke={isDark ? '#737373' : '#94a3b8'}
                  fontSize={11}
                  tickLine={false}
                />
                <YAxis
                  stroke={isDark ? '#737373' : '#94a3b8'}
                  fontSize={11}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={tooltipContentStyle}
                  formatter={(val: any, name: any) => {
                    const dict: Record<string, string> = {
                      participants: 'Gatnaşan talyplar',
                      awards: 'Gazanylan baýraklar',
                      international: 'Halkara orunlar',
                    };
                    return [`${val} adam / baýrak`, dict[name] || name];
                  }}
                />
                <Legend
                  verticalAlign="top"
                  align="right"
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: '11px', paddingBottom: '10px' }}
                  formatter={(val) => {
                    if (val === 'participants') return 'Gatnaşan talyplar';
                    if (val === 'awards') return 'Gazanylan baýraklar';
                    if (val === 'international') return 'Halkara ýeňişler';
                    return val;
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="participants"
                  stroke="#059669"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#colorParticipants)"
                  name="participants"
                />
                <Area
                  type="monotone"
                  dataKey="awards"
                  stroke="#0284c7"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorAwards)"
                  name="awards"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Mobile View: Vertical Stack Cards for Annual Trends */}
          <div className="block sm:hidden space-y-2 pt-2">
            {annualGrowthData.map((item) => {
              const isSelected = selectedYear !== 'all' && item.rawYear === selectedYear;
              return (
                <div
                  key={item.year}
                  className={`p-3 rounded-xl border flex items-center justify-between ${
                    isSelected
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-700'
                      : 'bg-neutral-50 dark:bg-neutral-800/50 border-neutral-100 dark:border-neutral-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="px-2 py-1 rounded-lg bg-emerald-600 text-white font-mono font-bold text-xs">
                      {item.year}
                    </span>
                    <div>
                      <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100 block">
                        {item.participants} gatnaşyjy talyp
                      </span>
                      <span className="text-[10px] text-neutral-500">
                        {item.international} halkara baýrak
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-extrabold text-sm text-sky-600 dark:text-sky-400">
                      {item.awards}
                    </span>
                    <span className="text-[10px] text-neutral-400 block -mt-1">baýrak</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="text-[11px] text-neutral-400 mt-2 text-center">
            {annualGrowthData.length > 0
              ? `* ${annualGrowthData[0].rawYear}–${annualGrowthData[annualGrowthData.length - 1].rawYear}-njy ýyllar aralygyndaky hasaba alnan görkezijiler`
              : '* Ýyllyk görkezijiler entek girizilmändir'}
          </div>
        </div>
      </div>

      {/* 2b. ÝYLLYK ÖSÜŞ DIAGRAMMASY (Bar Chart: Okuw ýyllary boýunça Umumy Baýraklar we Ylmy Işler) */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-6 shadow-xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-neutral-100 dark:border-neutral-800/80 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              <GraduationCap className="w-4 h-4 text-emerald-600" />
              <span>Okuw Ýyllary Boýunça Deňeşdirme</span>
            </div>
            <h3 className="text-xl font-extrabold text-neutral-900 dark:text-neutral-100 font-display mt-0.5">
              Ýyllyk ösüş diagrammasy
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Her okuw ýyly boýunça talyplaryň gazanan umumy baýraklarynyň we taýýarlan ylmy işleriniň (diplom we ýyllyk işler) deňeşdirme diagrammasy
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 shrink-0">
            <div className="px-3 py-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/50">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
                <Trophy className="w-3 h-3" />
                <span>Baýraklar</span>
              </div>
              <div className="text-lg font-extrabold text-neutral-900 dark:text-neutral-100 font-display tabular-nums">
                {academicGrowthSummary.totalAwardsSum}
              </div>
            </div>

            <div className="px-3 py-2 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/70 dark:border-sky-800/50">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-800 dark:text-sky-300 flex items-center gap-1">
                <BookOpen className="w-3 h-3" />
                <span>Ylmy işler</span>
              </div>
              <div className="text-lg font-extrabold text-neutral-900 dark:text-neutral-100 font-display tabular-nums">
                {academicGrowthSummary.totalWorksSum}
              </div>
            </div>

            <div className="px-3 py-2 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300 flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                <span>Okuw ýyllary</span>
              </div>
              <div className="text-lg font-extrabold text-neutral-900 dark:text-neutral-100 font-display tabular-nums">
                {academicYearGrowthData.length}
              </div>
            </div>
          </div>
        </div>

        {academicYearGrowthData.length === 0 ? (
          <div className="h-72 flex items-center justify-center text-xs text-neutral-500 text-center p-6 bg-neutral-50 dark:bg-neutral-800/40 rounded-xl border border-dashed border-neutral-200 dark:border-neutral-800">
            Okuw ýyllary boýunça baýrak we ylmy iş maglumatlary entek girizilmändir.
          </div>
        ) : (
          <>
            {/* Desktop Grouped BarChart */}
            <div className="hidden sm:block h-80 w-full pt-1">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={academicYearGrowthData}
                  margin={{ top: 14, right: 20, left: -10, bottom: 8 }}
                  barGap={8}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={isDark ? '#262626' : '#f1f5f9'}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="academicYear"
                    stroke={isDark ? '#737373' : '#94a3b8'}
                    fontSize={12}
                    fontWeight={600}
                    tickLine={false}
                    tickFormatter={(v) => `${v} okuw ýyly`}
                  />
                  <YAxis
                    stroke={isDark ? '#737373' : '#94a3b8'}
                    fontSize={11}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={tooltipContentStyle}
                    labelFormatter={(label) => `${label} okuw ýyly`}
                    formatter={(val: any, name: any, item: any) => {
                      if (name === 'totalAwards') {
                        const row = item?.payload;
                        const detail = row
                          ? ` (${row.gold} altyn · ${row.silver} kümüş · ${row.bronze} bürünç)`
                          : '';
                        return [`${val} baýrak${detail}`, 'Umumy baýraklar'];
                      }
                      if (name === 'scientificWorks') {
                        const row = item?.payload;
                        const detail = row
                          ? ` (${row.diplomCount} diplom · ${row.yyllykCount} ýyllyk)`
                          : '';
                        return [`${val} ylmy iş${detail}`, 'Ylmy işler'];
                      }
                      return [val, name];
                    }}
                  />
                  <Legend
                    verticalAlign="top"
                    align="right"
                    iconType="circle"
                    iconSize={8}
                    wrapperStyle={{ fontSize: '11px', paddingBottom: '12px' }}
                    formatter={(val) => {
                      if (val === 'totalAwards') return 'Umumy baýraklar';
                      if (val === 'scientificWorks') return 'Ylmy işler (Diplom we Ýyllyk)';
                      return val;
                    }}
                  />
                  <Bar
                    dataKey="totalAwards"
                    name="totalAwards"
                    fill="#059669"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={56}
                  >
                    {academicYearGrowthData.map((entry) => (
                      <Cell
                        key={`awards-${entry.academicYear}`}
                        fill="#059669"
                        fillOpacity={
                          selectedYear === 'all' || entry.academicYear.includes(selectedYear)
                            ? 1
                            : 0.35
                        }
                      />
                    ))}
                  </Bar>
                  <Bar
                    dataKey="scientificWorks"
                    name="scientificWorks"
                    fill="#0284c7"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={56}
                  >
                    {academicYearGrowthData.map((entry) => (
                      <Cell
                        key={`works-${entry.academicYear}`}
                        fill="#0284c7"
                        fillOpacity={
                          selectedYear === 'all' || entry.academicYear.includes(selectedYear)
                            ? 1
                            : 0.35
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Mobile View: Vertical Stack Cards per Academic Year */}
            <div className="block sm:hidden space-y-2.5 pt-1">
              {academicYearGrowthData.map((row) => {
                const isSelectedMatch =
                  selectedYear !== 'all' && row.academicYear.includes(selectedYear);
                return (
                  <div
                    key={row.academicYear}
                    className={`p-3.5 rounded-xl border space-y-2 ${
                      isSelectedMatch
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-400 dark:border-emerald-700'
                        : 'bg-neutral-50 dark:bg-neutral-800/50 border-neutral-100 dark:border-neutral-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-neutral-900 dark:text-neutral-100">
                        {row.academicYear} okuw ýyly
                      </span>
                      <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                        {row.competitionsCount} bäsleşik
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-neutral-200/50 dark:border-neutral-700/50 text-xs">
                      <div className="flex items-center justify-between bg-white dark:bg-neutral-900 px-2.5 py-1.5 rounded-lg border border-neutral-200/60 dark:border-neutral-700/60">
                        <span className="text-neutral-600 dark:text-neutral-300">Baýraklar</span>
                        <strong className="font-mono text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {row.totalAwards}
                        </strong>
                      </div>
                      <div className="flex items-center justify-between bg-white dark:bg-neutral-900 px-2.5 py-1.5 rounded-lg border border-neutral-200/60 dark:border-neutral-700/60">
                        <span className="text-neutral-600 dark:text-neutral-300">Ylmy işler</span>
                        <strong className="font-mono text-sky-700 dark:text-sky-400 tabular-nums">
                          {row.scientificWorks}
                        </strong>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 text-[11px] text-neutral-400 flex flex-wrap items-center justify-between gap-2">
          <span>
            * Okuw ýyllary sentýabr–awgust aralygy boýunça hasaplanýar (diplom, ýyllyk işler we bäsleşik baýraklary)
          </span>
          {academicGrowthSummary.topAcademicYear && (
            <span className="text-emerald-700 dark:text-emerald-400 font-semibold tabular-nums">
              Iň öndümli döwür: {academicGrowthSummary.topAcademicYear.academicYear} o/ý ({academicGrowthSummary.topAcademicYear.totalAwards} baýrak · {academicGrowthSummary.topAcademicYear.scientificWorks} ylmy iş)
            </span>
          )}
        </div>
      </div>

      {/* 3. BÄSLEŞIK STATISTIKA DIAGRAMMASY: Olimpiada, Ylmy taslama, Sport */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-6 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-100 dark:border-neutral-800/80 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              <BarChart2 className="w-4 h-4 text-emerald-600" />
              <span>Görnüşler Boýunça Seljerme</span>
            </div>
            <h3 className="text-xl font-extrabold text-neutral-900 dark:text-neutral-100 font-display mt-0.5">
              Bäsleşik Statistika
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Bäsleşikleriň görnüşlerine görä (olimpiada, ylmy taslama, sport) gatnaşan talyplaryň we gazanylan medallaryň diagrammasy
            </p>
          </div>

          {/* Metric View Toggle */}
          <div className="flex items-center bg-neutral-100 dark:bg-neutral-800 rounded-xl p-1 text-xs self-start sm:self-auto">
            <button
              onClick={() => setCompetitionTypeMetric('overview')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                competitionTypeMetric === 'overview'
                  ? 'bg-white dark:bg-neutral-900 text-emerald-700 dark:text-emerald-400 shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900'
              }`}
            >
              Umumy Deňeşdirme
            </button>
            <button
              onClick={() => setCompetitionTypeMetric('medals')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                competitionTypeMetric === 'medals'
                  ? 'bg-white dark:bg-neutral-900 text-emerald-700 dark:text-emerald-400 shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900'
              }`}
            >
              Medallar (Altyn / Kümüş / Bürünç)
            </button>
          </div>
        </div>

        {/* 3 Overview Stat Badges */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* 1. Olimpiada */}
          <div className="p-4 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50/50 dark:bg-emerald-950/20">
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-xs uppercase tracking-wider text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-emerald-600" />
                Olimpiadalar
              </span>
              <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-600 text-white rounded-full">
                {competitionTypesData[0]?.competitionsCount} bäsleşik
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-neutral-900 dark:text-neutral-100 font-display">
                {competitionTypesData[0]?.participantsCount}
              </span>
              <span className="text-xs text-neutral-500 dark:text-neutral-400">gatnaşan talyp</span>
            </div>
            <div className="mt-2.5 pt-2 border-t border-emerald-200/60 dark:border-emerald-800/40 text-[11px] flex items-center justify-between text-neutral-700 dark:text-neutral-300">
              <span>Jemi {competitionTypesData[0]?.totalMedals} medal:</span>
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                🥇 {competitionTypesData[0]?.gold} · 🥈 {competitionTypesData[0]?.silver} · 🥉 {competitionTypesData[0]?.bronze}
              </span>
            </div>
          </div>

          {/* 2. Ylmy Taslama */}
          <div className="p-4 rounded-xl border border-sky-200/80 dark:border-sky-800/60 bg-sky-50/50 dark:bg-sky-950/20">
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-xs uppercase tracking-wider text-sky-800 dark:text-sky-300 flex items-center gap-1.5">
                <Lightbulb className="w-4 h-4 text-sky-600" />
                Ylmy Taslamalar
              </span>
              <span className="px-2 py-0.5 text-[10px] font-bold bg-sky-600 text-white rounded-full">
                {competitionTypesData[1]?.competitionsCount} taslama
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-neutral-900 dark:text-neutral-100 font-display">
                {competitionTypesData[1]?.participantsCount}
              </span>
              <span className="text-xs text-neutral-500 dark:text-neutral-400">gatnaşan talyp</span>
            </div>
            <div className="mt-2.5 pt-2 border-t border-sky-200/60 dark:border-sky-800/40 text-[11px] flex items-center justify-between text-neutral-700 dark:text-neutral-300">
              <span>Jemi {competitionTypesData[1]?.totalMedals} medal:</span>
              <span className="font-semibold text-sky-700 dark:text-sky-400">
                🥇 {competitionTypesData[1]?.gold} · 🥈 {competitionTypesData[1]?.silver} · 🥉 {competitionTypesData[1]?.bronze}
              </span>
            </div>
          </div>

          {/* 3. Sport */}
          <div className="p-4 rounded-xl border border-amber-200/80 dark:border-amber-800/60 bg-amber-50/50 dark:bg-amber-950/20">
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-xs uppercase tracking-wider text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                <Dumbbell className="w-4 h-4 text-amber-600" />
                Sport Bäsleşikleri
              </span>
              <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-600 text-white rounded-full">
                {competitionTypesData[2]?.competitionsCount} ýaryş
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-neutral-900 dark:text-neutral-100 font-display">
                {competitionTypesData[2]?.participantsCount}
              </span>
              <span className="text-xs text-neutral-500 dark:text-neutral-400">gatnaşan türgen</span>
            </div>
            <div className="mt-2.5 pt-2 border-t border-amber-200/60 dark:border-amber-800/40 text-[11px] flex items-center justify-between text-neutral-700 dark:text-neutral-300">
              <span>Jemi {competitionTypesData[2]?.totalMedals} medal:</span>
              <span className="font-semibold text-amber-700 dark:text-amber-400">
                🥇 {competitionTypesData[2]?.gold} · 🥈 {competitionTypesData[2]?.silver} · 🥉 {competitionTypesData[2]?.bronze}
              </span>
            </div>
          </div>
        </div>

        {/* The Recharts Bar Diagram (Desktop) */}
        <div className="hidden sm:block h-72 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            {competitionTypeMetric === 'overview' ? (
              <BarChart
                data={competitionTypesData}
                margin={{ top: 15, right: 20, left: -10, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDark ? '#262626' : '#f1f5f9'}
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  stroke={isDark ? '#737373' : '#94a3b8'}
                  fontSize={12}
                  tickLine={false}
                  fontWeight={600}
                />
                <YAxis
                  stroke={isDark ? '#737373' : '#94a3b8'}
                  fontSize={11}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={tooltipContentStyle}
                  formatter={(val: any, name: any) => {
                    const dict: Record<string, string> = {
                      competitionsCount: 'Bäsleşik sany',
                      participantsCount: 'Gatnaşan talyplar',
                      totalMedals: 'Jemi medallar',
                    };
                    return [`${val}`, dict[name] || name];
                  }}
                />
                <Legend
                  verticalAlign="top"
                  align="right"
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: '11px', paddingBottom: '10px' }}
                  formatter={(val) => {
                    if (val === 'competitionsCount') return 'Bäsleşik Sany';
                    if (val === 'participantsCount') return 'Gatnaşan Talyplar';
                    if (val === 'totalMedals') return 'Jemi Medallar';
                    return val;
                  }}
                />
                <Bar
                  dataKey="competitionsCount"
                  fill="#6366f1"
                  radius={[6, 6, 0, 0]}
                  name="competitionsCount"
                />
                <Bar
                  dataKey="participantsCount"
                  fill="#059669"
                  radius={[6, 6, 0, 0]}
                  name="participantsCount"
                />
                <Bar
                  dataKey="totalMedals"
                  fill="#d97706"
                  radius={[6, 6, 0, 0]}
                  name="totalMedals"
                />
              </BarChart>
            ) : (
              <BarChart
                data={competitionTypesData}
                margin={{ top: 15, right: 20, left: -10, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDark ? '#262626' : '#f1f5f9'}
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  stroke={isDark ? '#737373' : '#94a3b8'}
                  fontSize={12}
                  tickLine={false}
                  fontWeight={600}
                />
                <YAxis
                  stroke={isDark ? '#737373' : '#94a3b8'}
                  fontSize={11}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={tooltipContentStyle}
                  formatter={(val: any, name: any) => {
                    const dict: Record<string, string> = {
                      gold: 'Altyn (I orun)',
                      silver: 'Kümüş (II orun)',
                      bronze: 'Bürünç (III orun)',
                    };
                    return [`${val} medal`, dict[name] || name];
                  }}
                />
                <Legend
                  verticalAlign="top"
                  align="right"
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: '11px', paddingBottom: '10px' }}
                  formatter={(val) => {
                    if (val === 'gold') return '🥇 Altyn Medal';
                    if (val === 'silver') return '🥈 Kümüş Medal';
                    if (val === 'bronze') return '🥉 Bürünç Medal';
                    return val;
                  }}
                />
                <Bar
                  dataKey="gold"
                  fill="#eab308"
                  radius={[6, 6, 0, 0]}
                  name="gold"
                />
                <Bar
                  dataKey="silver"
                  fill="#94a3b8"
                  radius={[6, 6, 0, 0]}
                  name="silver"
                />
                <Bar
                  dataKey="bronze"
                  fill="#b45309"
                  radius={[6, 6, 0, 0]}
                  name="bronze"
                />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>

        {/* Mobile View: Vertical Stack for Competition Types */}
        <div className="block sm:hidden space-y-2.5 pt-2">
          {competitionTypesData.map((type) => (
            <div
              key={type.name}
              className="p-3.5 bg-neutral-50 dark:bg-neutral-800/50 rounded-xl border border-neutral-100 dark:border-neutral-800 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-neutral-900 dark:text-neutral-100">
                  {type.name}
                </span>
                <span className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400">
                  {type.competitionsCount} bäsleşik
                </span>
              </div>
              <div className="flex items-center justify-between text-xs pt-1.5 border-t border-neutral-200/50 dark:border-neutral-700/50">
                <span className="text-neutral-600 dark:text-neutral-400 text-[11px]">
                  Gatnaşyjy: <strong className="text-neutral-900 dark:text-neutral-100 font-mono">{type.participantsCount} talyp</strong>
                </span>
                <div className="inline-flex items-center gap-1 font-mono font-bold text-xs">
                  <span className="text-amber-500">🥇{type.gold}</span>
                  <span className="text-slate-400">🥈{type.silver}</span>
                  <span className="text-amber-700">🥉{type.bronze}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 text-[11px] text-neutral-400 flex flex-wrap items-center justify-between gap-2">
          <span>
            * «Bäsleşik Statistika» görkezijileri{' '}
            {selectedYear === 'all' ? 'ähli ýyllardaky' : `${selectedYear} ýyldaky`} hakyky ýaryş netijelerine esaslanýar
          </span>
          <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
            {topCompetitionType && topCompetitionType.participantsCount > 0
              ? `Iň köp gatnaşyk: ${topCompetitionType.name} (${topCompetitionType.participantsCount} gatnaşyjy)`
              : 'Saýlanan döwür üçin ýazgy ýok'}
          </span>
        </div>
      </div>

      {/* Secondary Row: 2 Supporting Charts (Level Distribution & Scientific Category Performance) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Donut Chart: Bäsleşik Derejeleri boýunça Paýlanyş */}
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-base text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-600" />
              Derejeler boýunça Paýlanyş
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Halkara, döwlet we ÝOJ-ara bäsleşikleriň sany
            </p>
          </div>

          {levelDistributionData.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-neutral-500 text-center p-4">
              Saýlanan ýylda bäsleşik tapylmady.
            </div>
          ) : (
            <div className="h-56 w-full relative flex items-center justify-center my-2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={levelDistributionData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {levelDistributionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={tooltipContentStyle}
                    formatter={(val: any, name: any) => [`${val} sany bäsleşik`, name]}
                  />
                </PieChart>
              </ResponsiveContainer>

              {/* Inner Ring Badge */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-2xl font-extrabold text-neutral-900 dark:text-neutral-100 font-display tabular-nums">
                  {levelDistributionData.reduce((acc, cur) => acc + cur.value, 0)}
                </span>
                <span className="text-[10px] text-neutral-400 font-medium uppercase tracking-wider">
                  Bäsleşik
                </span>
              </div>
            </div>
          )}

          {/* Legend list */}
          <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-neutral-100 dark:border-neutral-800">
            {levelDistributionData.map((item) => (
              <div key={item.name} className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                <span className="text-neutral-600 dark:text-neutral-300 truncate text-[11px]">
                  {item.name}: <strong className="text-neutral-900 dark:text-neutral-100">{item.value}</strong>
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Horizontal Bar Chart: Categories Performance */}
        <div className="md:col-span-2 bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-base text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-emerald-600" />
              Ylmy Ugurlar & Kategoriýalar boýunça Gatnaşyk
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Maglumat tehnologiýalary, robototehnika we tebigy ylymlar boýunça gatnaşan talyp sany
            </p>
          </div>

          {categoryData.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-neutral-500 text-center p-4">
              Saýlanan ýyl boýunça ugurlar tapylmady.
            </div>
          ) : (
            <>
              {/* Desktop SVG BarChart */}
              <div className="hidden sm:block h-56 w-full pt-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={categoryData}
                    margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={isDark ? '#262626' : '#f1f5f9'}
                      horizontal={false}
                    />
                    <XAxis
                      type="number"
                      stroke={isDark ? '#737373' : '#94a3b8'}
                      fontSize={11}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="shortName"
                      stroke={isDark ? '#737373' : '#94a3b8'}
                      fontSize={11}
                      tickLine={false}
                      width={130}
                    />
                    <Tooltip
                      contentStyle={tooltipContentStyle}
                      formatter={(val: any) => [`${val} talyp / gatnaşyjy`, 'Gatnaşanlaryň Sany']}
                      labelFormatter={(name) => `Ugur: ${name}`}
                    />
                    <Bar
                      dataKey="count"
                      fill="#059669"
                      radius={[0, 6, 6, 0]}
                      name="Gatnaşyjy sany"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Mobile View: Vertical Stack Category Progress Bars */}
              <div className="block sm:hidden space-y-2.5 pt-3">
                {categoryData.map((cat) => {
                  const maxCount = Math.max(...categoryData.map((c) => c.count || 1), 1);
                  const pct = Math.round((cat.count / maxCount) * 100);
                  return (
                    <div key={cat.name} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-neutral-800 dark:text-neutral-200 truncate max-w-[200px]">
                          {cat.shortName}
                        </span>
                        <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                          {cat.count} talyp
                        </span>
                      </div>
                      <div className="w-full bg-neutral-100 dark:bg-neutral-800 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-emerald-600 h-full rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
            <span>
              Iň ýokary gatnaşyjylyk: <strong>{topCategoryName}</strong>
            </span>
            <span className="text-emerald-700 dark:text-emerald-400 font-semibold tabular-nums">
              {selectedYear === 'all' ? 'Ähli ýyllar boýunça' : `${selectedYear} ýyl`} · {kpiStats.totalParticipants} gatnaşyjy
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
