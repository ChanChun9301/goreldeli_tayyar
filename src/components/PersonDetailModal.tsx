import React, { useState, useMemo, useEffect } from 'react';
import {
  Mail,
  Phone,
  Trophy,
  ZoomIn,
  Clock,
  BookOpen,
  FileCheck,
  TrendingUp,
  ArrowUpDown,
  Award,
  FlaskConical,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Person, Competition, ExemplaryContest } from '../types';
import { Modal, ModalCloseButton } from './Modal';

interface PersonDetailModalProps {
  person: Person | null;
  competitions: Competition[];
  exemplaryContests?: ExemplaryContest[];
  onClose: () => void;
  onSelectCompetition: (comp: Competition) => void;
  onViewLargePhoto?: (photoUrl: string, title: string, subtitle?: string) => void;
}

function getAwardRatingPoints(award: string): number {
  if (award === 'I orun (Altyn)' || award === 'Gran-Pri') return 100;
  if (award === 'II orun (Kümüş)') return 60;
  if (award === 'III orun (Bürünç)') return 40;
  return 0;
}

interface TimelineMilestone {
  id: string;
  date: string;
  title: string;
  kind: 'competition' | 'exemplary';
  levelOrScope: string;
  categoryOrYear: string;
  awardLabel: string;
  pointsDelta: number;
  cumulativePoints: number;
  detailNote?: string;
  competitionObj?: Competition;
}

export const PersonDetailModal: React.FC<PersonDetailModalProps> = ({
  person,
  competitions,
  exemplaryContests = [],
  onClose,
  onSelectCompetition,
  onViewLargePhoto,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'timeline'>('overview');
  const [timelineSort, setTimelineSort] = useState<'desc' | 'asc'>('desc');

  useEffect(() => {
    setActiveTab('overview');
  }, [person?.id]);

  const isStudent = person?.type === 'talyp';
  const isStaffResearcher = person?.type === 'isgar';
  const isStudentOrAlumni = person?.type === 'talyp' || person?.type === 'gutaran';

  // Find relevant competitions
  const relevantCompetitions = useMemo(() => {
    if (!person) return [];
    return competitions
      .filter((c) => {
        if (isStudentOrAlumni) {
          return c.participants.some((p) => p.studentId === person.id);
        }
        return c.supervisorId === person.id;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [person, competitions, isStudentOrAlumni]);

  // Build chronological achievement timeline (competitions + exemplary contests) with running cumulative points
  const chronologicalMilestones: TimelineMilestone[] = useMemo(() => {
    if (!person) return [];

    const rawEvents: Array<Omit<TimelineMilestone, 'cumulativePoints'>> = [];

    for (const comp of relevantCompetitions) {
      if (isStudentOrAlumni) {
        const participantInfo = comp.participants.find((p) => p.studentId === person.id);
        const award = participantInfo?.award || comp.mainAward;
        const pts = getAwardRatingPoints(award);
        rawEvents.push({
          id: `comp-${comp.id}`,
          date: comp.date,
          title: comp.title,
          kind: 'competition',
          levelOrScope: comp.level,
          categoryOrYear: comp.category,
          awardLabel: award,
          pointsDelta: pts,
          detailNote:
            participantInfo?.placeDescription ||
            participantInfo?.roleInTeam ||
            (participantInfo?.score !== undefined ? `Bal: ${participantInfo.score}` : undefined),
          competitionObj: comp,
        });
      } else {
        // Supervisor: sum rating points from mentored students in this competition
        const totalCompPts = (comp.participants || []).reduce(
          (acc, pt) => acc + getAwardRatingPoints(pt.award),
          0
        );
        const topAward =
          comp.participants && comp.participants.length > 0
            ? `${comp.participants.length} talyp (${comp.mainAward})`
            : comp.mainAward;
        rawEvents.push({
          id: `comp-${comp.id}`,
          date: comp.date,
          title: comp.title,
          kind: 'competition',
          levelOrScope: comp.level,
          categoryOrYear: comp.category,
          awardLabel: topAward,
          pointsDelta: totalCompPts,
          detailNote: `Ýolbaşçy mugallym hökmünde`,
          competitionObj: comp,
        });
      }
    }

    // Include Göreldeli Talyp contest records linked to this student/alumni
    for (const contest of exemplaryContests) {
      const matchedEntries = (contest.entries || []).filter((e) => e.personId === person.id);
      for (const entry of matchedEntries) {
        const sortedAll = [...(contest.entries || [])].sort(
          (a, b) => b.totalPoints - a.totalPoints
        );
        const rankIdx = sortedAll.findIndex((x) => x.id === entry.id);
        const rankLabel = rankIdx >= 0 ? `${rankIdx + 1}-nji orun` : 'Gatnaşyjy';
        rawEvents.push({
          id: `ex-${contest.id}-${entry.id}`,
          date: contest.date,
          title: contest.title,
          kind: 'exemplary',
          levelOrScope: contest.scope === 'talyp' ? 'Göreldeli Talyp' : 'Göreldeli Topar',
          categoryOrYear: `${contest.academicYear} okuw ýyly`,
          awardLabel: `${rankLabel} · ${entry.totalPoints} ýaryş baly`,
          pointsDelta: 0, // Exemplary contest score is separate from olympiad medal rating points
          detailNote: entry.notes || undefined,
        });
      }
    }

    // Sort ascending first to compute cumulative medal rating points chronologically
    rawEvents.sort((a, b) => a.date.localeCompare(b.date));
    let running = 0;
    return rawEvents.map((ev) => {
      running += ev.pointsDelta;
      return {
        ...ev,
        cumulativePoints: running,
      };
    });
  }, [person, relevantCompetitions, exemplaryContests, isStudentOrAlumni]);

  const displayedTimeline = useMemo(() => {
    if (timelineSort === 'asc') return chronologicalMilestones;
    return [...chronologicalMilestones].reverse();
  }, [chronologicalMilestones, timelineSort]);

  const chartSeries = useMemo(() => {
    return chronologicalMilestones
      .filter((m) => m.kind === 'competition')
      .map((m) => ({
        date: m.date,
        label: m.title.length > 26 ? `${m.title.slice(0, 26)}…` : m.title,
        jemiBal: m.cumulativePoints,
        gosundy: m.pointsDelta,
      }));
  }, [chronologicalMilestones]);

  if (!person) return null;

  const hasResearchProfile = Boolean(
    person.isResearcher ||
      person.scientificDegree ||
      person.researchTopic ||
      person.researchResults ||
      (person.publicationsCount && person.publicationsCount > 0) ||
      (person.patentsCount && person.patentsCount > 0)
  );

  const handlePhotoClick = () => {
    if (onViewLargePhoto && person.photoUrl) {
      const fullTitle = `${person.lastName} ${person.firstName} ${person.fatherName || ''}`.trim();
      const gradAcad =
        person.graduationAcademicYear ||
        `${(person.graduationYear || 2024) - 1}-${person.graduationYear || 2024}`;
      const subtitle =
        person.type === 'gutaran'
          ? `${gradAcad} okuw ýylynyň uçurymy · ${person.faculty}`
          : isStudent
          ? `${person.course}-nji kurs talyby · ${person.groupName} · ${person.faculty}`
          : isStaffResearcher
          ? `${person.scientificDegree || person.academicTitle || 'Ylmy işgär'} · ${person.faculty}`
          : `${person.academicTitle || 'Ýolbaşçy Mugallym'} · ${person.faculty}`;
      onViewLargePhoto(person.photoUrl, fullTitle, subtitle);
    }
  };

  return (
    <Modal isOpen={Boolean(person)} onClose={onClose} size="3xl" ariaLabel="Şahs barada giňişleýin maglumat">
      {/* Top sticky close row */}
      <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-neutral-100 dark:border-neutral-800 shrink-0">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
          {person.type === 'gutaran'
            ? `Uçurym (${
                person.graduationAcademicYear ||
                `${(person.graduationYear || 2024) - 1}-${person.graduationYear || 2024}`
              } okuw ýyly)`
            : isStudent
            ? 'Göreldeli Talyp'
            : isStaffResearcher
            ? 'Ylmy Işgär'
            : 'Ýolbaşçy Mugallym'}
        </span>
        <ModalCloseButton onClose={onClose} />
      </div>

      <div className="overflow-y-auto flex-1 p-6">
        <div className="space-y-5">
          {/* Header Profile Section */}
          <div className="flex flex-col sm:flex-row gap-5 items-start">
            <div
              onClick={handlePhotoClick}
              className="relative group cursor-pointer w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border-2 border-emerald-500/40 hover:border-emerald-500 shrink-0 shadow-md transition-all"
              title="Suraty ulaldyp görmek üçin basyň"
            >
              <img
                src={person.photoUrl}
                alt={`${person.firstName} ${person.lastName}`}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-[10px] font-semibold">
                <ZoomIn className="w-5 h-5 mb-0.5" />
                <span>Ulaltmak</span>
              </div>
            </div>

            <div className="space-y-1.5 flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  {person.type === 'gutaran'
                    ? `Uçurym (${
                        person.graduationAcademicYear ||
                        `${(person.graduationYear || 2024) - 1}-${person.graduationYear || 2024}`
                      } okuw ýyly)`
                    : isStudent
                    ? 'Göreldeli Talyp'
                    : isStaffResearcher
                    ? 'Ylmy Işgär'
                    : 'Ýolbaşçy Mugallym'}
                </span>
                {!isStaffResearcher && (
                  <>
                    <span className="text-neutral-300 dark:text-neutral-700">·</span>
                    <span className="font-mono tabular-nums text-xs font-bold text-amber-600 dark:text-amber-400">
                      {person.points} reýting baly
                    </span>
                  </>
                )}
                {(hasResearchProfile || isStaffResearcher) && (
                  <>
                    <span className="text-neutral-300 dark:text-neutral-700">·</span>
                    <span className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                      {person.researchStatus === 'tamamlan'
                        ? 'Öň ylmy iş alyp baran'
                        : 'Ylmy iş alyp barýar'}
                    </span>
                  </>
                )}
              </div>

              <h2 className="text-2xl font-extrabold text-neutral-900 dark:text-neutral-100 font-display">
                {person.lastName} {person.firstName} {person.fatherName || ''}
              </h2>

              <p className="text-sm font-medium text-emerald-800 dark:text-emerald-300">
                {person.type === 'gutaran'
                  ? `Tamamlan okuw ýyly: ${
                      person.graduationAcademicYear ||
                      `${(person.graduationYear || 2024) - 1}-${person.graduationYear || 2024}`
                    } · ${person.groupName}`
                  : isStudent
                  ? `${person.course}-nji kurs talyby · ${person.groupName}`
                  : isStaffResearcher
                  ? `${person.academicTitle || 'Ylmy işgär'}${person.groupName ? ` · ${person.groupName}` : ''}`
                  : person.academicTitle || 'Mugallym'}
              </p>

              {person.scientificDegree && (
                <p className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                  Ylmy derejesi: {person.scientificDegree}
                </p>
              )}

              {person.currentWorkplace && (
                <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Häzirki işi: {person.currentWorkplace}
                </p>
              )}

              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {person.faculty} · {person.university}
              </p>
            </div>
          </div>

          {/* Modal Tab Switcher: Umumy Maglumat | Üstünlik taryhy (Hidden for Staff Researchers) */}
          {!isStaffResearcher && (
            <div className="flex items-center gap-1 p-1 bg-neutral-100 dark:bg-neutral-800 rounded-xl border border-neutral-200/70 dark:border-neutral-700/60">
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  activeTab === 'overview'
                    ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
                }`}
              >
                <Award className="w-3.5 h-3.5 text-emerald-600" />
                <span>Umumy Maglumat</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('timeline')}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  activeTab === 'timeline'
                    ? 'bg-white dark:bg-neutral-900 text-emerald-800 dark:text-emerald-300 shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
                }`}
              >
                <Clock className="w-3.5 h-3.5 text-amber-500" />
                <span>Üstünlik taryhy ({chronologicalMilestones.length})</span>
              </button>
            </div>
          )}

          {isStaffResearcher || activeTab === 'overview' ? (
            <div className="space-y-5">
              {/* Medals & Stats Bar (Olympiad participants & teachers only) */}
              {!isStaffResearcher && (
                <div className="grid grid-cols-4 gap-3 bg-neutral-50 dark:bg-neutral-800/60 p-3.5 rounded-xl border border-neutral-100 dark:border-neutral-800 text-center">
                  <div>
                    <div className="text-xs text-neutral-400">Altyn</div>
                    <div className="font-mono font-bold text-lg text-amber-500 tabular-nums">
                      {person.goldMedals}🥇
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-neutral-400">Kümüş</div>
                    <div className="font-mono font-bold text-lg text-slate-400 tabular-nums">
                      {person.silverMedals}🥈
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-neutral-400">Bürünç</div>
                    <div className="font-mono font-bold text-lg text-amber-700 tabular-nums">
                      {person.bronzeMedals}🥉
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-neutral-400">Jemi Baýrak</div>
                    <div className="font-mono font-bold text-lg text-neutral-800 dark:text-neutral-200 tabular-nums">
                      {person.totalAwards}
                    </div>
                  </div>
                </div>
              )}

              {/* Scientific Research Results & Degree Card */}
              {hasResearchProfile && (
                <div className="p-4 bg-emerald-50/50 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-800/50 rounded-xl space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                      <FlaskConical className="w-4 h-4 text-emerald-600" />
                      <span>Ylmy Işler we Ylmy Dereje Netijeleri</span>
                    </h4>
                    <span className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-300">
                      {person.researchStatus === 'tamamlan'
                        ? 'Okuwda öň ylmy iş alyp baran'
                        : 'Okuwda häzir ylmy iş alyp barýar'}
                    </span>
                  </div>

                  {person.scientificDegree && (
                    <div className="text-xs text-neutral-800 dark:text-neutral-200">
                      <span className="text-neutral-500 dark:text-neutral-400 font-medium">
                        Ylmy derejesi:{' '}
                      </span>
                      <span className="font-bold">{person.scientificDegree}</span>
                    </div>
                  )}

                  {person.researchTopic && (
                    <div className="text-xs text-neutral-800 dark:text-neutral-200">
                      <span className="text-neutral-500 dark:text-neutral-400 font-medium">
                        Ylmy işiniň temasy:{' '}
                      </span>
                      <span className="font-semibold">{person.researchTopic}</span>
                    </div>
                  )}

                  {person.researchResults && (
                    <p className="text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed">
                      <span className="text-neutral-500 dark:text-neutral-400 font-medium">
                        Gazanan ylmy netijeleri:{' '}
                      </span>
                      {person.researchResults}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-neutral-700 dark:text-neutral-300 font-medium">
                    <span className="flex items-center gap-1.5 tabular-nums">
                      <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
                      Ylmy makalalar: <strong>{person.publicationsCount ?? 0}</strong>
                    </span>
                    <span className="flex items-center gap-1.5 tabular-nums">
                      <FileCheck className="w-3.5 h-3.5 text-amber-600" />
                      Patentler / şahadatnamalar: <strong>{person.patentsCount ?? 0}</strong>
                    </span>
                  </div>
                </div>
              )}

              {/* Bio / Description */}
              {person.bio && (
                <div className="space-y-1.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                    Gysgaça Maglumat
                  </h4>
                  <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                    {person.bio}
                  </p>
                </div>
              )}

              {/* Contact Details */}
              {(person.email || person.phone) && (
                <div className="flex flex-wrap gap-4 pt-1 text-xs text-neutral-500 dark:text-neutral-400">
                  {person.email && (
                    <div className="flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{person.email}</span>
                    </div>
                  )}
                  {person.phone && (
                    <div className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{person.phone}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Competitions History Quick List (Hidden for Staff Researchers) */}
              {!isStaffResearcher && (
                <div className="space-y-3 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                      <Trophy className="w-4 h-4 text-emerald-600" />
                      <span>
                        Gatnaşan Bäsleşikleri we Gazanan Orunlary ({relevantCompetitions.length})
                      </span>
                    </h4>
                    {chronologicalMilestones.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('timeline')}
                        className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                      >
                        Wagtlaýyn taryhy gör →
                      </button>
                    )}
                  </div>

                  {relevantCompetitions.length === 0 ? (
                    <p className="text-xs text-neutral-400 py-3">
                      Bu şahs boýunça entek hasaba alnan bäsleşik ýok.
                    </p>
                  ) : (
                    <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                      {relevantCompetitions.map((comp) => {
                        const participantInfo = comp.participants.find(
                          (p) => p.studentId === person.id
                        );
                        const displayAward =
                          isStudentOrAlumni && participantInfo
                            ? participantInfo.award
                            : comp.mainAward;

                        return (
                          <div
                            key={comp.id}
                            onClick={() => {
                              onClose();
                              onSelectCompetition(comp);
                            }}
                            className="p-3 bg-neutral-50 dark:bg-neutral-800/70 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-neutral-200 dark:border-neutral-700/60 rounded-xl cursor-pointer transition-colors flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="font-semibold text-xs text-neutral-900 dark:text-neutral-100 truncate">
                                {comp.title}
                              </div>
                              <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5 tabular-nums">
                                {comp.date} · {comp.level} · {comp.category}
                              </div>
                              {participantInfo?.placeDescription && (
                                <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                                  {participantInfo.placeDescription}
                                </div>
                              )}
                            </div>

                            <div className="shrink-0 text-right">
                              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 font-mono">
                                {displayAward}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            /* TAB 2: Üstünlik taryhy (Chronological Awards & Points History) */
            <div className="space-y-5">
              {/* Summary Bar */}
              <div className="grid grid-cols-3 gap-3 bg-neutral-50 dark:bg-neutral-800/60 p-3.5 rounded-xl border border-neutral-100 dark:border-neutral-800 text-center">
                <div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Ýaryş / Tapgyr Sany
                  </div>
                  <div className="font-mono font-bold text-lg text-neutral-900 dark:text-neutral-100 tabular-nums">
                    {chronologicalMilestones.length}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Toplanan Reýting Baly
                  </div>
                  <div className="font-mono font-bold text-lg text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {person.points} bal
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Ilkinji — Soňky Sene
                  </div>
                  <div className="font-mono font-semibold text-xs text-neutral-800 dark:text-neutral-200 mt-1 tabular-nums">
                    {chronologicalMilestones.length > 0
                      ? `${chronologicalMilestones[0].date} — ${
                          chronologicalMilestones[chronologicalMilestones.length - 1].date
                        }`
                      : '—'}
                  </div>
                </div>
              </div>

              {/* Cumulative Points Progression Chart (when >= 2 competition milestones exist) */}
              {chartSeries.length >= 2 && (
                <div className="p-4 bg-neutral-50/70 dark:bg-neutral-800/40 border border-neutral-200/80 dark:border-neutral-800 rounded-xl space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                      <TrendingUp className="w-4 h-4 text-emerald-600" />
                      <span>Reýting Ballarynyň Ösüş Dinamikasy</span>
                    </span>
                    <span className="text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                      Jemi toplanan bal boýunça
                    </span>
                  </div>
                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartSeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                        <defs>
                          <linearGradient id="personPointsGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#059669" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                        <XAxis
                          dataKey="date"
                          tick={{ fontSize: 10 }}
                          stroke="#94a3b8"
                          tickLine={false}
                        />
                        <YAxis tick={{ fontSize: 10 }} stroke="#94a3b8" tickLine={false} />
                        <Tooltip
                          contentStyle={{
                            borderRadius: '10px',
                            border: '1px solid rgba(16, 185, 129, 0.3)',
                            fontSize: '12px',
                          }}
                          formatter={(val: any, name: any) =>
                            name === 'jemiBal' ? [`${val} bal`, 'Jemi toplanan bal'] : [`+${val} bal`, 'Goşundy']
                          }
                        />
                        <Area
                          type="monotone"
                          dataKey="jemiBal"
                          stroke="#059669"
                          strokeWidth={2.2}
                          fill="url(#personPointsGrad)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {/* Chronological List Header & Sort Toggle */}
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  Wagtlaýyn Yzygiderlilik ({displayedTimeline.length} ýazgy)
                </h4>
                <button
                  type="button"
                  onClick={() => setTimelineSort((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-lg transition-colors cursor-pointer"
                >
                  <ArrowUpDown className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{timelineSort === 'desc' ? 'Täzeden könä' : 'Köneden täzä'}</span>
                </button>
              </div>

              {displayedTimeline.length === 0 ? (
                <div className="p-8 text-center bg-neutral-50 dark:bg-neutral-800/40 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-xl text-xs text-neutral-500">
                  Bu şahs üçin häzirlikçe wagtlaýyn üstünlik taryhy ýazylmandyr.
                </div>
              ) : (
                <div className="relative pl-6 space-y-4 before:content-[''] before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-px before:bg-neutral-200 dark:before:bg-neutral-700">
                  {displayedTimeline.map((item) => (
                    <div key={item.id} className="relative">
                      {/* Hairline timeline node */}
                      <span
                        className={`absolute -left-6 top-3 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-neutral-900 ${
                          item.kind === 'exemplary'
                            ? 'bg-amber-500'
                            : item.pointsDelta >= 100
                            ? 'bg-emerald-600'
                            : 'bg-teal-500'
                        }`}
                      />

                      <div
                        onClick={() => {
                          if (item.competitionObj) {
                            onClose();
                            onSelectCompetition(item.competitionObj);
                          }
                        }}
                        className={`p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-800/50 transition-colors ${
                          item.competitionObj
                            ? 'hover:border-emerald-500/60 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30 cursor-pointer'
                            : ''
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
                          <span className="font-mono font-bold text-neutral-700 dark:text-neutral-200 tabular-nums">
                            {item.date}
                          </span>
                          <span>
                            {item.levelOrScope} · {item.categoryOrYear}
                          </span>
                        </div>

                        <div className="mt-1 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h5 className="text-sm font-bold text-neutral-900 dark:text-neutral-100 leading-snug">
                              {item.title}
                            </h5>
                            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">
                              Baýragy: {item.awardLabel}
                            </p>
                            {item.detailNote && (
                              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                                {item.detailNote}
                              </p>
                            )}
                          </div>

                          <div className="shrink-0 text-left sm:text-right font-mono tabular-nums">
                            {item.pointsDelta > 0 && (
                              <div className="text-xs font-extrabold text-amber-600 dark:text-amber-400">
                                +{item.pointsDelta} bal
                              </div>
                            )}
                            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                              Jemi: {item.cumulativePoints} bal
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
