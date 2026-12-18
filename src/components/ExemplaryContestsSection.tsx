import React, { useState, useMemo, useEffect } from 'react';
import {
  Award,
  Users,
  GraduationCap,
  ListChecks,
  Download,
  Calendar,
  MapPin,
  Settings,
  Trophy,
  UserCheck,
} from 'lucide-react';
import { ExemplaryContest, ExemplaryScope } from '../types';
import { downloadExemplaryContestPdfFile } from '../lib/pdfExport';
import { TurkmenOrnamentStrip } from './TurkmenBackdrop';

interface ExemplaryContestsSectionProps {
  contests: ExemplaryContest[];
  onOpenAdminExemplary?: () => void;
}

export const ExemplaryContestsSection: React.FC<ExemplaryContestsSectionProps> = ({
  contests,
  onOpenAdminExemplary,
}) => {
  const [activeScope, setActiveScope] = useState<ExemplaryScope>('talyp');

  const scopedContests = useMemo(
    () => contests.filter((c) => c.scope === activeScope),
    [contests, activeScope]
  );

  const [selectedContestId, setSelectedContestId] = useState<string>('');

  useEffect(() => {
    if (scopedContests.length > 0) {
      const stillValid = scopedContests.some((c) => c.id === selectedContestId);
      if (!stillValid) {
        setSelectedContestId(scopedContests[0].id);
      }
    } else {
      setSelectedContestId('');
    }
  }, [scopedContests, selectedContestId]);

  const activeContest = useMemo(
    () => scopedContests.find((c) => c.id === selectedContestId) || scopedContests[0] || null,
    [scopedContests, selectedContestId]
  );

  const sortedConditions = useMemo(
    () =>
      activeContest
        ? [...(activeContest.conditions || [])].sort((a, b) => a.orderIndex - b.orderIndex)
        : [],
    [activeContest]
  );

  const sortedEntries = useMemo(
    () =>
      activeContest
        ? [...(activeContest.entries || [])].sort(
            (a, b) => b.totalPoints - a.totalPoints || a.name.localeCompare(b.name)
          )
        : [],
    [activeContest]
  );

  const maxTotalPossible = useMemo(
    () => sortedConditions.reduce((acc, c) => acc + (c.maxPoints || 0), 0),
    [sortedConditions]
  );

  const handleExportPdf = async () => {
    if (!activeContest) return;
    await downloadExemplaryContestPdfFile(activeContest);
  };

  return (
    <section id="goreldeli-yarysh" className="space-y-6 scroll-mt-36">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
            Aýratyn Bäsleşik Bölümi
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-neutral-900 dark:text-neutral-100 font-display mt-1">
            «Göreldeli Talyp» we «Göreldeli Topar» Ýaryşlary
          </h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1 max-w-3xl">
            Talyplaryň we okuw toparlarynyň arasynda kesgitlenen ýörite şertler boýunça geçirilýän
            bäsleşikleriň şertleri, gatnaşyjylary we eminler tarapyndan berlen ballar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {activeContest && (
            <button
              onClick={handleExportPdf}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors shadow-xs cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Netijeleri PDF (TNR 14/16)</span>
            </button>
          )}
          {onOpenAdminExemplary && (
            <button
              onClick={onOpenAdminExemplary}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-neutral-700 dark:text-neutral-200 bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-lg transition-colors cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5 text-emerald-600" />
              <span>Şertleri & Ballary Dolandyrmak</span>
            </button>
          )}
        </div>
      </div>

      {/* Scope Switcher + Edition Picker */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-2.5 shadow-2xs">
        <div className="flex items-center gap-1.5 bg-neutral-100 dark:bg-neutral-800 p-1 rounded-lg">
          <button
            onClick={() => setActiveScope('talyp')}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors flex items-center gap-2 cursor-pointer ${
              activeScope === 'talyp'
                ? 'bg-white dark:bg-neutral-900 text-emerald-800 dark:text-emerald-300 shadow-xs'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
            }`}
          >
            <GraduationCap className="w-4 h-4 text-emerald-600" />
            <span>Göreldeli Talyp ({contests.filter((c) => c.scope === 'talyp').length})</span>
          </button>

          <button
            onClick={() => setActiveScope('topar')}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors flex items-center gap-2 cursor-pointer ${
              activeScope === 'topar'
                ? 'bg-white dark:bg-neutral-900 text-emerald-800 dark:text-emerald-300 shadow-xs'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
            }`}
          >
            <Users className="w-4 h-4 text-amber-600" />
            <span>Göreldeli Topar ({contests.filter((c) => c.scope === 'topar').length})</span>
          </button>
        </div>

        {scopedContests.length > 1 && (
          <div className="flex items-center gap-2 px-2">
            <span className="text-xs text-neutral-500 shrink-0">Ýaryş tapgyry:</span>
            <select
              value={activeContest?.id || ''}
              onChange={(e) => setSelectedContestId(e.target.value)}
              className="text-xs px-3 py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
            >
              {scopedContests.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} ({c.academicYear})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {!activeContest ? (
        <div className="bg-white dark:bg-neutral-900 border border-dashed border-neutral-300 dark:border-neutral-800 rounded-xl p-10 text-center space-y-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Bu ugur boýunça entek bäsleşik döredilmedi. Admin panelinden täze ýaryş, şertler we ballar goşup bilersiňiz.
          </p>
          {onOpenAdminExemplary && (
            <button
              onClick={onOpenAdminExemplary}
              className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
            >
              Admin Panelinde Döretmek
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Contest Overview & Turkmen Frieze */}
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden shadow-xs">
            <TurkmenOrnamentStrip />
            <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-2 max-w-3xl">
                <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                  <span className="font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
                    {activeContest.scope === 'talyp' ? 'Göreldeli Talyp' : 'Göreldeli Topar'}
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-neutral-700 dark:text-neutral-300">
                    <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                    {activeContest.academicYear} okuw ýyly ({activeContest.date})
                  </span>
                  {activeContest.location && (
                    <>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-amber-600" />
                        {activeContest.location}
                      </span>
                    </>
                  )}
                </div>

                <h3 className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-neutral-100 font-display">
                  {activeContest.title}
                </h3>

                {activeContest.description && (
                  <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    {activeContest.description}
                  </p>
                )}
              </div>

              {/* Clean Metric Summary */}
              <div className="grid grid-cols-3 gap-4 pt-3 lg:pt-0 border-t lg:border-t-0 lg:border-l border-neutral-100 dark:border-neutral-800 lg:pl-6 shrink-0">
                <div>
                  <div className="text-[11px] text-neutral-400 uppercase tracking-wider">Şert sany</div>
                  <div className="text-2xl font-extrabold font-mono tabular-nums text-neutral-900 dark:text-neutral-100">
                    {sortedConditions.length}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-neutral-400 uppercase tracking-wider">
                    {activeContest.scope === 'talyp' ? 'Talyplar' : 'Toparlar'}
                  </div>
                  <div className="text-2xl font-extrabold font-mono tabular-nums text-neutral-900 dark:text-neutral-100">
                    {sortedEntries.length}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-neutral-400 uppercase tracking-wider">Jemi Maks.</div>
                  <div className="text-2xl font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                    {maxTotalPossible}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Dynamic Conditions List (Unlimited criteria) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                <ListChecks className="w-4 h-4 text-emerald-600" />
                <span>Ýaryşyň Şertleri we Bahalandyryş Kriteriýalary ({sortedConditions.length} şert)</span>
              </h4>
            </div>

            {sortedConditions.length === 0 ? (
              <div className="p-4 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl text-xs text-neutral-500">
                Bu bäsleşik üçin entek şert goşulmady.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {sortedConditions.map((cond, idx) => (
                  <div
                    key={cond.id}
                    className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 flex flex-col justify-between space-y-2 shadow-2xs"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                          0{idx + 1}. Şert
                        </span>
                        <span className="font-mono tabular-nums font-bold text-amber-700 dark:text-amber-400">
                          {cond.maxPoints > 0 ? `Iň köpi ${cond.maxPoints} bal` : 'Erkin bal'}
                        </span>
                      </div>
                      <h5 className="font-bold text-sm text-neutral-900 dark:text-neutral-100 leading-snug">
                        {cond.title}
                      </h5>
                    </div>
                    {cond.description && (
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                        {cond.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Score Matrix & Ranking Table */}
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden shadow-xs">
            <div className="px-5 py-4 border-b border-neutral-100 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="w-4.5 h-4.5 text-amber-500" />
                <h4 className="font-bold text-sm sm:text-base text-neutral-900 dark:text-neutral-100">
                  Gatnaşyjylaryň Şertler Boýunça Ballary we Jemleýji Reýtingi
                </h4>
              </div>
              <span className="text-xs text-neutral-500 dark:text-neutral-400">
                Jemi {sortedEntries.length} gatnaşyjy · Ballar admin tarapyndan tassyklanýar
              </span>
            </div>

            {sortedEntries.length === 0 ? (
              <div className="p-8 text-center text-xs text-neutral-500 dark:text-neutral-400">
                Bu bäsleşige entek gatnaşyjy talyp ýa-da topar goşulmady.
              </div>
            ) : (
              <>
                {/* Desktop Horizontal-Scrollable Matrix Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-neutral-50 dark:bg-neutral-800/60 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400 uppercase font-semibold">
                      <tr>
                        <th className="py-3 px-4 w-14 text-center">Orny</th>
                        <th className="py-3 px-4 min-w-[230px]">
                          {activeContest.scope === 'talyp' ? 'Talyp we Maglumaty' : 'Topar we Maglumaty'}
                        </th>
                        {sortedConditions.map((cond, idx) => (
                          <th key={cond.id} className="py-3 px-3 text-center min-w-[110px]">
                            <div>{idx + 1}-nji şert</div>
                            {cond.maxPoints > 0 && (
                              <div className="text-[10px] font-normal text-neutral-400 normal-case">
                                (max {cond.maxPoints})
                              </div>
                            )}
                          </th>
                        ))}
                        <th className="py-3 px-4 text-right min-w-[110px]">Jemi Bal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                      {sortedEntries.map((entry, idx) => {
                        const isWinner = idx === 0 && entry.totalPoints > 0;
                        return (
                          <tr
                            key={entry.id}
                            className={`transition-colors ${
                              isWinner
                                ? 'bg-amber-50/40 dark:bg-amber-950/15'
                                : 'hover:bg-neutral-50/70 dark:hover:bg-neutral-800/40'
                            }`}
                          >
                            <td className="py-3.5 px-4 text-center font-mono font-bold text-sm">
                              {idx === 0 ? (
                                <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-400 border border-amber-300 dark:border-amber-700">
                                  1
                                </span>
                              ) : idx === 1 ? (
                                <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                  2
                                </span>
                              ) : idx === 2 ? (
                                <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-900/10 dark:bg-amber-900/40 text-amber-800 dark:text-amber-500">
                                  3
                                </span>
                              ) : (
                                <span className="text-neutral-500">{idx + 1}</span>
                              )}
                            </td>

                            <td className="py-3.5 px-4">
                              <div className="flex items-start gap-3">
                                {entry.photoUrl && (
                                  <img
                                    src={entry.photoUrl}
                                    alt={entry.name}
                                    className="w-10 h-10 rounded-lg object-cover border border-neutral-200 dark:border-neutral-700 shrink-0"
                                    referrerPolicy="no-referrer"
                                  />
                                )}
                                <div className="min-w-0 space-y-0.5">
                                  <div className="font-bold text-sm text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5 flex-wrap">
                                    <span>{entry.name}</span>
                                    {isWinner && (
                                      <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400 inline-flex items-center gap-0.5">
                                        <Award className="w-3.5 h-3.5" />
                                        Ýeňiji
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                                    {entry.faculty}
                                    {entry.courseOrYear ? ` · ${entry.courseOrYear}` : ''}
                                  </div>
                                  {(entry.supervisorName || entry.memberSummary) && (
                                    <div className="text-[11px] text-emerald-700 dark:text-emerald-400 flex items-center gap-1 flex-wrap">
                                      {entry.memberSummary && <span>{entry.memberSummary}</span>}
                                      {entry.memberSummary && entry.supervisorName && <span>·</span>}
                                      {entry.supervisorName && (
                                        <span className="inline-flex items-center gap-1">
                                          <UserCheck className="w-3 h-3" />
                                          Ýolbaşçy: {entry.supervisorName}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                  {entry.notes && (
                                    <div className="text-[11px] text-neutral-400 italic">{entry.notes}</div>
                                  )}
                                </div>
                              </div>
                            </td>

                            {sortedConditions.map((cond) => {
                              const val = entry.conditionScores?.[cond.id] ?? 0;
                              return (
                                <td
                                  key={`${entry.id}-${cond.id}`}
                                  className="py-3.5 px-3 text-center font-mono tabular-nums font-semibold text-neutral-800 dark:text-neutral-200"
                                >
                                  {val}
                                  {cond.maxPoints > 0 && (
                                    <span className="text-[10px] text-neutral-400 font-normal">
                                      /{cond.maxPoints}
                                    </span>
                                  )}
                                </td>
                              );
                            })}

                            <td className="py-3.5 px-4 text-right">
                              <span className="font-mono tabular-nums font-extrabold text-base text-emerald-700 dark:text-emerald-400">
                                {entry.totalPoints}
                              </span>
                              <span className="text-[11px] text-neutral-400 ml-1">bal</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards View */}
                <div className="block md:hidden divide-y divide-neutral-100 dark:divide-neutral-800">
                  {sortedEntries.map((entry, idx) => (
                    <div key={`mob-${entry.id}`} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 font-mono font-bold text-xs shrink-0">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-neutral-900 dark:text-neutral-100 break-words">
                              {entry.name}
                            </div>
                            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                              {entry.faculty} {entry.courseOrYear ? `· ${entry.courseOrYear}` : ''}
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-mono tabular-nums font-extrabold text-base text-emerald-700 dark:text-emerald-400">
                            {entry.totalPoints}
                          </span>
                          <span className="text-[10px] text-neutral-400 block -mt-1">jemi bal</span>
                        </div>
                      </div>

                      {sortedConditions.length > 0 && (
                        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                          {sortedConditions.map((cond, cIdx) => (
                            <div
                              key={`mob-${entry.id}-${cond.id}`}
                              className="flex items-center justify-between text-xs bg-neutral-50 dark:bg-neutral-800/70 px-2.5 py-1.5 rounded-lg"
                            >
                              <span className="text-neutral-500 truncate mr-2">{cIdx + 1}-nji şert:</span>
                              <span className="font-mono tabular-nums font-bold text-neutral-800 dark:text-neutral-200 shrink-0">
                                {entry.conditionScores?.[cond.id] ?? 0}
                                {cond.maxPoints > 0 ? `/${cond.maxPoints}` : ''}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
