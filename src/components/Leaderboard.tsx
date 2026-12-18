import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, Award, Users, HelpCircle, ChevronRight, Sparkles, Printer, Download } from 'lucide-react';
import { LeaderboardStudent, LeaderboardSupervisor, Person } from '../types';
import { downloadLeaderboardPdfFile, triggerScopedPrint } from '../lib/pdfExport';
import { Modal, ModalCloseButton } from './Modal';

interface LeaderboardProps {
  students: LeaderboardStudent[];
  supervisors: LeaderboardSupervisor[];
  people: Person[];
  onSelectPersonById: (id: string) => void;
}

export const Leaderboard: React.FC<LeaderboardProps> = ({
  students,
  supervisors,
  people,
  onSelectPersonById,
}) => {
  const [activeLeaderboardTab, setActiveLeaderboardTab] = useState<'students' | 'supervisors' | 'groups'>('students');
  const [studentTypeFilter, setStudentTypeFilter] = useState<'all' | 'talyp' | 'gutaran'>('all');
  const [showFormulaModal, setShowFormulaModal] = useState(false);

  // Filter students by active vs alumni
  const filteredStudents = useMemo(() => {
    if (studentTypeFilter === 'all') return students;
    return students.filter((s) => s.type === studentTypeFilter);
  }, [students, studentTypeFilter]);

  // Calculate Group Rankings
  const groupStats = useMemo(() => {
    const studentPeople = people.filter((p) => p.type === 'talyp' || p.type === 'gutaran');
    const map = new Map<string, { group: string; points: number; gold: number; silver: number; bronze: number; count: number }>();

    studentPeople.forEach((s) => {
      const g = s.groupName || 'Näbelli topar';
      const existing = map.get(g) || { group: g, points: 0, gold: 0, silver: 0, bronze: 0, count: 0 };
      existing.points += s.points;
      existing.gold += s.goldMedals;
      existing.silver += s.silverMedals;
      existing.bronze += s.bronzeMedals;
      existing.count += 1;
      map.set(g, existing);
    });

    return Array.from(map.values()).sort((a, b) => b.points - a.points);
  }, [people]);

  const statusLabel =
    studentTypeFilter === 'talyp'
      ? 'Häzirki Talyplar'
      : studentTypeFilter === 'gutaran'
      ? 'Uçurymlar'
      : 'Ählisi';

  const activePrintTitle =
    activeLeaderboardTab === 'students'
      ? `TALYPLARYŇ WE UÇURYMLARYŇ REÝTING SANAWY (${statusLabel})`
      : activeLeaderboardTab === 'supervisors'
      ? 'ÝOLBAŞÇY MUGALLYMLARYŇ REÝTING SANAWY'
      : 'OKUW TOPARLARYNYŇ REÝTING SANAWY';

  const handlePrint = () => {
    triggerScopedPrint('leaderboard');
  };

  const handleDownloadPdf = async () => {
    await downloadLeaderboardPdfFile({
      tab: activeLeaderboardTab,
      students: filteredStudents,
      supervisors,
      groups: groupStats,
      statusLabel,
    });
  };

  return (
    <div id="reyting" className="space-y-6 scroll-mt-36">
      {/* Print-Only Institutional Header (Visible only in physical print / @media print) */}
      <div className="print-only text-center border-b-2 border-black pb-3 mb-5">
        <div className="print-report-title uppercase">TÜRKMENISTANYŇ BILIM MINISTRLIGI</div>
        <div className="print-report-subtitle italic mt-1">
          «Göreldeli» — Umumy Reýting we Üstünlikler Ulgamy
        </div>
        <h2 className="print-report-title uppercase mt-3">{activePrintTitle}</h2>
        <div className="text-sm mt-1">
          Hasabat senesi: {new Date().toLocaleDateString('tk-TM')} ý.
        </div>
      </div>

      {/* Header, Actions & PDF Archival Export Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Netijeler & Sanaw</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-neutral-900 dark:text-neutral-100 font-display mt-1 flex items-center gap-2.5">
            <Trophy className="w-7 h-7 text-emerald-600 dark:text-emerald-400 shrink-0" />
            Umumy Reýting Ulgamy
          </h2>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Bäsleşiklerde gazanylan orunlara görä awtomatik hasaplanýan zehinli talyplaryň, uçurymlaryň we halypalaryň abraý tablisasy
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
          {/* Rules explainer */}
          <button
            onClick={() => setShowFormulaModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-xl hover:bg-emerald-100 transition-colors shadow-2xs cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-emerald-600" />
            <span>Ballar nähili hasaplanýar?</span>
          </button>

          {/* Direct Print button using CSS @media print */}
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-200 bg-emerald-100/70 hover:bg-emerald-200 dark:bg-emerald-950/70 dark:hover:bg-emerald-900 border border-emerald-300 dark:border-emerald-700 rounded-xl transition-all shadow-xs cursor-pointer"
            title="Reýting netijelerini kagyza çap etmek"
          >
            <Printer className="w-4 h-4 text-emerald-700 dark:text-emerald-300" />
            <span>Çap Et</span>
          </button>

          {/* Primary Action: PDF Eksport */}
          <button
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 active:bg-emerald-900 rounded-xl transition-all shadow-md hover:shadow-lg cursor-pointer"
            title="Reýting netijelerini PDF faýl görnüşinde ýüklemek"
          >
            <Download className="w-4 h-4" />
            <span>PDF Eksport</span>
          </button>
        </div>
      </div>

      {/* Primary Category Tabs + Alumni toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        {/* Main Tabs (scrollable on mobile) */}
        <div className="flex items-center gap-1 p-1 bg-neutral-100 dark:bg-neutral-800 rounded-xl overflow-x-auto max-w-full no-scrollbar">
          <button
            onClick={() => setActiveLeaderboardTab('students')}
            className={`px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap flex items-center gap-2 shrink-0 ${
              activeLeaderboardTab === 'students'
                ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
            }`}
          >
            <Trophy className="w-4 h-4 text-amber-500" />
            <span>Talyplar & Uçurymlar ({students.length})</span>
          </button>

          <button
            onClick={() => setActiveLeaderboardTab('supervisors')}
            className={`px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap flex items-center gap-2 shrink-0 ${
              activeLeaderboardTab === 'supervisors'
                ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
            }`}
          >
            <Users className="w-4 h-4 text-emerald-600" />
            <span>Ýolbaşçy Mugallymlar ({supervisors.length})</span>
          </button>

          <button
            onClick={() => setActiveLeaderboardTab('groups')}
            className={`px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap flex items-center gap-2 shrink-0 ${
              activeLeaderboardTab === 'groups'
                ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
            }`}
          >
            <Award className="w-4 h-4 text-blue-500" />
            <span>Toparlar</span>
          </button>
        </div>

        {/* Sub-filter for Active Students vs Alumni */}
        {activeLeaderboardTab === 'students' && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-neutral-400 mr-0.5">Status:</span>
            <button
              onClick={() => setStudentTypeFilter('all')}
              className={`px-2.5 py-1 rounded transition-colors ${
                studentTypeFilter === 'all'
                  ? 'bg-emerald-600 text-white font-medium'
                  : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
              }`}
            >
              Ählisi ({students.length})
            </button>
            <button
              onClick={() => setStudentTypeFilter('talyp')}
              className={`px-2.5 py-1 rounded transition-colors ${
                studentTypeFilter === 'talyp'
                  ? 'bg-emerald-600 text-white font-medium'
                  : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
              }`}
            >
              Häzirki Talyplar
            </button>
            <button
              onClick={() => setStudentTypeFilter('gutaran')}
              className={`px-2.5 py-1 rounded transition-colors ${
                studentTypeFilter === 'gutaran'
                  ? 'bg-emerald-600 text-white font-medium'
                  : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
              }`}
            >
              Uçurymlar
            </button>
          </div>
        )}
      </div>

      {/* Content Container with AnimatePresence */}
      <AnimatePresence mode="wait">
        {activeLeaderboardTab === 'students' && (
          <motion.div
            key={`tab-students-${studentTypeFilter}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden shadow-xs"
          >
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-neutral-50 dark:bg-neutral-800/60 border-b border-neutral-200 dark:border-neutral-800 text-xs text-neutral-500 dark:text-neutral-400 uppercase font-semibold">
                  <tr>
                    <th className="py-3 px-4 w-14 text-center">Orny</th>
                    <th className="py-3 px-4">Talyp / Uçurym</th>
                    <th className="py-3 px-4">Kurs / Ýagdaýy</th>
                    <th className="py-3 px-4 text-center">Medallar</th>
                    <th className="py-3 px-4 text-center">Bäsleşik sany</th>
                    <th className="py-3 px-4 text-right">Jemi Bal</th>
                    <th className="py-3 px-4 w-12 no-print"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {filteredStudents.map((student, idx) => {
                    const isTop1 = idx === 0;
                    const isTop2 = idx === 1;
                    const isTop3 = idx === 2;
                    const isAlumni = student.type === 'gutaran';

                    return (
                      <motion.tr
                        key={student.id}
                        layout
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.25, delay: Math.min(idx * 0.04, 0.3) }}
                        onClick={() => onSelectPersonById(student.id)}
                        className="hover:bg-neutral-50/80 dark:hover:bg-neutral-800/40 transition-colors cursor-pointer group"
                      >
                        {/* Rank Column */}
                        <td className="py-3.5 px-4 text-center font-mono font-bold text-sm">
                          {isTop1 ? (
                            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-400 border border-amber-300 dark:border-amber-700">
                              1
                            </span>
                          ) : isTop2 ? (
                            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700">
                              2
                            </span>
                          ) : isTop3 ? (
                            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-900/10 dark:bg-amber-900/40 text-amber-800 dark:text-amber-500 border border-amber-600/30">
                              3
                            </span>
                          ) : (
                            <span className="text-neutral-500 dark:text-neutral-400">
                              {idx + 1}
                            </span>
                          )}
                        </td>

                        {/* Student Info */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={student.photoUrl}
                              alt={student.fullName}
                              className="w-10 h-10 rounded-lg object-cover border border-neutral-200 dark:border-neutral-700 shrink-0 no-print"
                              referrerPolicy="no-referrer"
                            />
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-neutral-900 dark:text-neutral-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                                  {student.fullName}
                                </span>
                                {isAlumni && (
                                  <span className="text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 px-1.5 py-0.5 rounded">
                                    Uçurym
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-neutral-400 dark:text-neutral-500 truncate max-w-[260px]">
                                {student.faculty}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Course / Alumni Status */}
                        <td className="py-3.5 px-4 text-xs font-medium text-neutral-600 dark:text-neutral-300">
                          {isAlumni ? (
                            <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                              {student.graduationAcademicYear ||
                                `${(student.graduationYear || 2024) - 1}-${student.graduationYear || 2024}`}{' '}
                              okuw ýylynyň uçurymy
                            </span>
                          ) : (
                            <span>
                              {student.course ? `${student.course}-nji kurs · ` : ''}
                              {student.groupName}
                            </span>
                          )}
                        </td>

                        {/* Medals */}
                        <td className="py-3.5 px-4 text-center">
                          <div className="inline-flex items-center gap-2 text-xs font-mono font-bold">
                            <span className="text-amber-500" title="Altyn">{student.goldCount}🥇</span>
                            <span className="text-slate-400" title="Kümüş">{student.silverCount}🥈</span>
                            <span className="text-amber-700" title="Bürünç">{student.bronzeCount}🥉</span>
                          </div>
                        </td>

                        {/* Competitions */}
                        <td className="py-3.5 px-4 text-center font-mono tabular-nums text-xs text-neutral-600 dark:text-neutral-400">
                          {student.totalCompetitions} bäsleşik
                        </td>

                        {/* Total Points */}
                        <td className="py-3.5 px-4 text-right">
                          <span className="font-mono tabular-nums font-extrabold text-base text-emerald-700 dark:text-emerald-400">
                            {student.points}
                          </span>
                          <span className="text-[11px] text-neutral-400 ml-1">bal</span>
                        </td>

                        {/* Arrow */}
                        <td className="py-3.5 px-4 text-right no-print">
                          <ChevronRight className="w-4 h-4 text-neutral-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all inline" />
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile View: Clean Vertical Stack Cards */}
            <div className="block md:hidden divide-y divide-neutral-100 dark:divide-neutral-800">
              {filteredStudents.map((student, idx) => {
                const isTop1 = idx === 0;
                const isTop2 = idx === 1;
                const isTop3 = idx === 2;
                const isAlumni = student.type === 'gutaran';

                return (
                  <motion.div
                    key={`mobile-student-${student.id}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: Math.min(idx * 0.03, 0.25) }}
                    onClick={() => onSelectPersonById(student.id)}
                    className="p-3.5 hover:bg-neutral-50/80 dark:hover:bg-neutral-800/40 active:bg-neutral-100 dark:active:bg-neutral-800 transition-colors cursor-pointer space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        {/* Rank Badge */}
                        <div className="shrink-0">
                          {isTop1 ? (
                            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-400 border border-amber-300 dark:border-amber-700 font-mono font-bold text-xs">
                              1
                            </span>
                          ) : isTop2 ? (
                            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 font-mono font-bold text-xs">
                              2
                            </span>
                          ) : isTop3 ? (
                            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-900/10 dark:bg-amber-900/40 text-amber-800 dark:text-amber-500 border border-amber-600/30 font-mono font-bold text-xs">
                              3
                            </span>
                          ) : (
                            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 font-mono font-semibold text-xs">
                              {idx + 1}
                            </span>
                          )}
                        </div>

                        {/* Photo */}
                        <img
                          src={student.photoUrl}
                          alt={student.fullName}
                          className="w-10 h-10 rounded-xl object-cover border border-neutral-200 dark:border-neutral-700 shrink-0"
                          referrerPolicy="no-referrer"
                        />

                        {/* Name & Faculty */}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-sm text-neutral-900 dark:text-neutral-100 truncate">
                              {student.fullName}
                            </span>
                            {isAlumni && (
                              <span className="text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 px-1.5 py-0.2 rounded">
                                Uçurym
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                            {student.faculty}
                          </div>
                        </div>
                      </div>

                      {/* Points & Arrow */}
                      <div className="text-right shrink-0 flex items-center gap-1.5">
                        <div>
                          <span className="font-mono tabular-nums font-extrabold text-base text-emerald-700 dark:text-emerald-400">
                            {student.points}
                          </span>
                          <span className="text-[10px] text-neutral-400 block -mt-1">bal</span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-neutral-400" />
                      </div>
                    </div>

                    {/* Meta row: Course info + Medals + Comp count */}
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800/60 text-xs">
                      <div className="text-neutral-600 dark:text-neutral-300 truncate text-[11px] font-medium">
                        {isAlumni ? (
                          <span className="text-emerald-700 dark:text-emerald-400">
                            {student.graduationAcademicYear ||
                              `${(student.graduationYear || 2024) - 1}-${student.graduationYear || 2024}`}{' '}
                            okuw ýyly uçurymy
                          </span>
                        ) : (
                          <span>
                            {student.course ? `${student.course}-nji kurs · ` : ''}
                            {student.groupName}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="inline-flex items-center gap-1 font-mono font-bold text-xs">
                          <span className="text-amber-500">🥇{student.goldCount}</span>
                          <span className="text-slate-400">🥈{student.silverCount}</span>
                          <span className="text-amber-700">🥉{student.bronzeCount}</span>
                        </div>
                        <span className="text-neutral-400 text-[10px]">·</span>
                        <span className="text-neutral-500 dark:text-neutral-400 font-mono text-[11px]">
                          {student.totalCompetitions} ýaryş
                        </span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}

        {activeLeaderboardTab === 'supervisors' && (
          <motion.div
            key="tab-supervisors"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden shadow-xs"
          >
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-neutral-50 dark:bg-neutral-800/60 border-b border-neutral-200 dark:border-neutral-800 text-xs text-neutral-500 dark:text-neutral-400 uppercase font-semibold">
                  <tr>
                    <th className="py-3 px-4 w-14 text-center">Orny</th>
                    <th className="py-3 px-4">Ýolbaşçy Mugallym</th>
                    <th className="py-3 px-4">Wezipesi & Kafedrasy</th>
                    <th className="py-3 px-4 text-center">Medal sany</th>
                    <th className="py-3 px-4 text-center">Taýýarlan ýeňijileri</th>
                    <th className="py-3 px-4 text-right">Mugallym Baly</th>
                    <th className="py-3 px-4 w-12 no-print"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {supervisors.map((teacher, idx) => (
                    <motion.tr
                      key={teacher.id}
                      layout
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, delay: Math.min(idx * 0.04, 0.3) }}
                      onClick={() => onSelectPersonById(teacher.id)}
                      className="hover:bg-neutral-50/80 dark:hover:bg-neutral-800/40 transition-colors cursor-pointer group"
                    >
                      <td className="py-3.5 px-4 text-center font-mono font-bold text-sm">
                        {idx + 1}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={teacher.photoUrl}
                            alt={teacher.fullName}
                            className="w-10 h-10 rounded-lg object-cover border border-neutral-200 dark:border-neutral-700 shrink-0 no-print"
                            referrerPolicy="no-referrer"
                          />
                          <div>
                            <div className="font-bold text-neutral-900 dark:text-neutral-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                              {teacher.fullName}
                            </div>
                            <div className="text-xs text-neutral-400 dark:text-neutral-500 truncate max-w-[260px]">
                              {teacher.academicTitle || 'Mugallym'}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-xs font-medium text-neutral-600 dark:text-neutral-300">
                        {teacher.department}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <div className="inline-flex items-center gap-2 text-xs font-mono font-bold">
                          <span className="text-amber-500">{teacher.goldCount}🥇</span>
                          <span className="text-slate-400">{teacher.silverCount}🥈</span>
                          <span className="text-amber-700">{teacher.bronzeCount}🥉</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-center font-mono tabular-nums text-xs text-neutral-600 dark:text-neutral-400">
                        {teacher.mentoredStudentsCount} sany
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <span className="font-mono tabular-nums font-extrabold text-base text-emerald-700 dark:text-emerald-400">
                          {teacher.points}
                        </span>
                        <span className="text-[11px] text-neutral-400 ml-1">bal</span>
                      </td>

                      <td className="py-3.5 px-4 text-right no-print">
                        <ChevronRight className="w-4 h-4 text-neutral-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all inline" />
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile View: Vertical Stack Cards for Supervisors */}
            <div className="block md:hidden divide-y divide-neutral-100 dark:divide-neutral-800">
              {supervisors.map((teacher, idx) => (
                <motion.div
                  key={`mobile-teacher-${teacher.id}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: Math.min(idx * 0.03, 0.25) }}
                  onClick={() => onSelectPersonById(teacher.id)}
                  className="p-3.5 hover:bg-neutral-50/80 dark:hover:bg-neutral-800/40 active:bg-neutral-100 dark:active:bg-neutral-800 transition-colors cursor-pointer space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 font-mono font-bold text-xs shrink-0">
                        {idx + 1}
                      </span>
                      <img
                        src={teacher.photoUrl}
                        alt={teacher.fullName}
                        className="w-10 h-10 rounded-xl object-cover border border-neutral-200 dark:border-neutral-700 shrink-0"
                        referrerPolicy="no-referrer"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-sm text-neutral-900 dark:text-neutral-100 truncate">
                          {teacher.fullName}
                        </div>
                        <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                          {teacher.academicTitle || 'Mugallym'} · {teacher.department}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0 flex items-center gap-1.5">
                      <div>
                        <span className="font-mono tabular-nums font-extrabold text-base text-emerald-700 dark:text-emerald-400">
                          {teacher.points}
                        </span>
                        <span className="text-[10px] text-neutral-400 block -mt-1">bal</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-neutral-400" />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-neutral-100 dark:border-neutral-800/60 text-xs">
                    <span className="text-neutral-600 dark:text-neutral-400 text-[11px]">
                      Ýeňijileri: <strong className="text-neutral-900 dark:text-neutral-100 font-mono">{teacher.mentoredStudentsCount} talyp</strong>
                    </span>
                    <div className="inline-flex items-center gap-1 font-mono font-bold text-xs">
                      <span className="text-amber-500">🥇{teacher.goldCount}</span>
                      <span className="text-slate-400">🥈{teacher.silverCount}</span>
                      <span className="text-amber-700">🥉{teacher.bronzeCount}</span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {activeLeaderboardTab === 'groups' && (
          <motion.div
            key="tab-groups"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden shadow-xs"
          >
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-neutral-50 dark:bg-neutral-800/60 border-b border-neutral-200 dark:border-neutral-800 text-xs text-neutral-500 dark:text-neutral-400 uppercase font-semibold">
                  <tr>
                    <th className="py-3 px-4 w-14 text-center">Orny</th>
                    <th className="py-3 px-4">Toparyň ady</th>
                    <th className="py-3 px-4 text-center">Ýeňiji Talyp sany</th>
                    <th className="py-3 px-4 text-center">Medallar</th>
                    <th className="py-3 px-4 text-right">Toparyň Jemi Baly</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {groupStats.map((item, idx) => (
                    <motion.tr
                      key={item.group}
                      layout
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, delay: Math.min(idx * 0.04, 0.3) }}
                      className="hover:bg-neutral-50/80 dark:hover:bg-neutral-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-4 text-center font-mono font-bold text-sm">
                        {idx + 1}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-neutral-900 dark:text-neutral-100">
                        {item.group}
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono tabular-nums text-xs text-neutral-600 dark:text-neutral-400">
                        {item.count} talyp
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="inline-flex items-center gap-2 text-xs font-mono font-bold">
                          <span className="text-amber-500">{item.gold}🥇</span>
                          <span className="text-slate-400">{item.silver}🥈</span>
                          <span className="text-amber-700">{item.bronze}🥉</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <span className="font-mono tabular-nums font-extrabold text-base text-emerald-700 dark:text-emerald-400">
                          {item.points}
                        </span>
                        <span className="text-[11px] text-neutral-400 ml-1">bal</span>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile View: Vertical Stack Cards for Groups */}
            <div className="block md:hidden divide-y divide-neutral-100 dark:divide-neutral-800">
              {groupStats.map((item, idx) => (
                <motion.div
                  key={`mobile-group-${item.group}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: Math.min(idx * 0.03, 0.25) }}
                  className="p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 font-mono font-bold text-xs shrink-0">
                        {idx + 1}
                      </span>
                      <div className="font-bold text-sm text-neutral-900 dark:text-neutral-100">
                        {item.group}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-mono tabular-nums font-extrabold text-base text-emerald-700 dark:text-emerald-400">
                        {item.points}
                      </span>
                      <span className="text-[10px] text-neutral-400 block -mt-1">bal</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-neutral-100 dark:border-neutral-800/60 text-xs">
                    <span className="text-neutral-500 dark:text-neutral-400 text-[11px]">
                      Ýeňiji: <strong className="text-neutral-900 dark:text-neutral-100 font-mono">{item.count} talyp</strong>
                    </span>
                    <div className="inline-flex items-center gap-1 font-mono font-bold text-xs">
                      <span className="text-amber-500">🥇{item.gold}</span>
                      <span className="text-slate-400">🥈{item.silver}</span>
                      <span className="text-amber-700">🥉{item.bronze}</span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Print-Only Official Signature Block */}
      <div className="print-only">
        <div className="mt-8 pt-4 border-t border-black flex justify-between">
          <div>
            <strong>Resmi tassyklama:</strong> Jogapkär wekil _______________________
          </div>
          <div>
            <strong>Senesi:</strong> {new Date().toLocaleDateString('tk-TM')} ý.
          </div>
        </div>
      </div>

      {/* Reýting Hasaplaýyş Düzgünleri Modaly */}
      <Modal
        isOpen={showFormulaModal}
        onClose={() => setShowFormulaModal(false)}
        size="lg"
        ariaLabel="Reýting Ballaryny Hasaplaýyş Kadalary"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-100 dark:border-neutral-800 shrink-0">
          <h3 className="font-bold text-lg text-neutral-900 dark:text-neutral-100 font-display flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-500" />
            Reýting Ballaryny Hasaplaýyş Kadalary
          </h3>
          <ModalCloseButton onClose={() => setShowFormulaModal(false)} />
        </div>

        <div className="overflow-y-auto flex-1 p-6 space-y-4">
          <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
            Her bir talybyň we ýolbaşçy mugallymyň reýting baly hem-de medal tertibi gazanylan resmi baýraklara görä awtomatiki hasaplanýar:
          </p>

          <div className="space-y-2 text-xs">
            <div className="p-3 bg-neutral-50 dark:bg-neutral-800 rounded-lg space-y-1">
              <div className="font-bold text-emerald-800 dark:text-emerald-300">1. Esasy Medallar we Ballar</div>
              <div className="text-neutral-600 dark:text-neutral-400">
                Gran-Pri / I orun (Altyn): 100 bal · II orun (Kümüş): 60 bal · III orun (Bürünç): 40 bal
              </div>
            </div>

            <div className="p-3 bg-neutral-50 dark:bg-neutral-800 rounded-lg space-y-1">
              <div className="font-bold text-emerald-800 dark:text-emerald-300">2. Tertipleşdiriş Kadasy</div>
              <div className="text-neutral-600 dark:text-neutral-400">
                Ilki Altyn medallaryň sany, deň bolanda Kümüş, soňra Bürünç medallaryň we jemi baýraklaryň sany esasynda orun berilýär.
              </div>
            </div>

            <div className="p-3 bg-neutral-50 dark:bg-neutral-800 rounded-lg space-y-1">
              <div className="font-bold text-emerald-800 dark:text-emerald-300">3. Ýolbaşçy Mugallymlaryň Hasaby</div>
              <div className="text-neutral-600 dark:text-neutral-400">
                Mugallymlaryň reýtingi olaryň ýolbaşçylygynda taýýarlanan ýeňiji talyplaryň gazanan ähli medallarynyň jemi boýunça awtomatiki täzelenýär.
              </div>
            </div>
          </div>

          <div className="pt-2 text-right">
            <button
              type="button"
              onClick={() => setShowFormulaModal(false)}
              className="px-4 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors cursor-pointer"
            >
              Düşnükli, ýapmak
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
