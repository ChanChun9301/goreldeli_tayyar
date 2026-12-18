import React, { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Trash2,
  Edit2,
  Save,
  Award,
  Users,
  GraduationCap,
  ListChecks,
  ArrowUp,
  ArrowDown,
  CheckCircle,
  UserPlus,
} from 'lucide-react';
import {
  ExemplaryContest,
  ExemplaryCondition,
  ExemplaryEntry,
  ExemplaryScope,
  Faculty,
  Person,
} from '../types';
import {
  saveExemplaryContest,
  deleteExemplaryContest,
  saveExemplaryEntry,
  saveExemplaryScoresBulk,
  deleteExemplaryEntry,
} from '../lib/sqlite';
import { Modal, ModalCloseButton } from './Modal';

interface ExemplaryContestsAdminTabProps {
  contests: ExemplaryContest[];
  people: Person[];
  faculties: Faculty[];
  onRefreshData: () => Promise<void>;
  onNotify: (msg: string) => void;
  onConfirm: (opts: {
    title: string;
    message: string;
    confirmButtonText?: string;
    onConfirm: () => Promise<void>;
  }) => void;
}

export const ExemplaryContestsAdminTab: React.FC<ExemplaryContestsAdminTabProps> = ({
  contests,
  people,
  faculties,
  onRefreshData,
  onNotify,
  onConfirm,
}) => {
  const [selectedContestId, setSelectedContestId] = useState<string>('');
  const [isContestModalOpen, setIsContestModalOpen] = useState(false);
  const [editingContest, setEditingContest] = useState<ExemplaryContest | null>(null);

  const [isEntryModalOpen, setIsEntryModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<ExemplaryEntry | null>(null);

  // Local draft scores for fast inline editing across the entire score matrix
  const [scoreDrafts, setScoreDrafts] = useState<Record<string, Record<string, number>>>({});
  const [savingScores, setSavingScores] = useState(false);

  useEffect(() => {
    if (contests.length > 0) {
      const exists = contests.some((c) => c.id === selectedContestId);
      if (!exists) {
        setSelectedContestId(contests[0].id);
      }
    } else {
      setSelectedContestId('');
    }
  }, [contests, selectedContestId]);

  const activeContest = useMemo(
    () => contests.find((c) => c.id === selectedContestId) || contests[0] || null,
    [contests, selectedContestId]
  );

  // Sync scoreDrafts when activeContest changes
  useEffect(() => {
    if (!activeContest) {
      setScoreDrafts({});
      return;
    }
    const next: Record<string, Record<string, number>> = {};
    for (const entry of activeContest.entries || []) {
      const map: Record<string, number> = {};
      for (const cond of activeContest.conditions || []) {
        map[cond.id] = entry.conditionScores?.[cond.id] ?? 0;
      }
      next[entry.id] = map;
    }
    setScoreDrafts(next);
  }, [activeContest]);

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
        ? [...(activeContest.entries || [])].sort((a, b) => {
            const totalA = sortedConditions.reduce(
              (acc, cond) => acc + (scoreDrafts[a.id]?.[cond.id] ?? a.conditionScores?.[cond.id] ?? 0),
              0
            );
            const totalB = sortedConditions.reduce(
              (acc, cond) => acc + (scoreDrafts[b.id]?.[cond.id] ?? b.conditionScores?.[cond.id] ?? 0),
              0
            );
            return totalB - totalA || a.name.localeCompare(b.name);
          })
        : [],
    [activeContest, sortedConditions, scoreDrafts]
  );

  const handleScoreInputChange = (entryId: string, conditionId: string, rawValue: string) => {
    const parsed = rawValue === '' ? 0 : Math.max(0, Number(rawValue) || 0);
    setScoreDrafts((prev) => ({
      ...prev,
      [entryId]: {
        ...(prev[entryId] || {}),
        [conditionId]: parsed,
      },
    }));
  };

  const handleSaveAllScores = async () => {
    if (!activeContest) return;
    setSavingScores(true);
    try {
      const updates = (activeContest.entries || []).map((entry) => ({
        entryId: entry.id,
        conditionScores: scoreDrafts[entry.id] || entry.conditionScores || {},
      }));
      await saveExemplaryScoresBulk(activeContest.id, updates);
      await onRefreshData();
      onNotify(`«${activeContest.title}» üçin ähli şertler boýunça ballar SQLite binýadyna ýazyldy!`);
    } catch (err: any) {
      onNotify(`Ýalňyşlyk: ${err?.message || 'Ballary ýatda saklap bolmady'}`);
    } finally {
      setSavingScores(false);
    }
  };

  const handleDeleteContest = (contest: ExemplaryContest) => {
    onConfirm({
      title: 'Göreldeli Ýaryşy Aýyrmak',
      message: `«${contest.title}» ýaryşyny, ähli şertlerini we gatnaşyjylarynyň ballaryny hemişelik aýyrmak isleýärsiňizmi?`,
      confirmButtonText: 'Aýyr',
      onConfirm: async () => {
        await deleteExemplaryContest(contest.id);
        await onRefreshData();
        onNotify(`«${contest.title}» aýryldy.`);
      },
    });
  };

  const handleDeleteEntry = (entry: ExemplaryEntry) => {
    if (!activeContest) return;
    onConfirm({
      title: 'Gatnaşyjymy / Topary Aýyrmak',
      message: `«${entry.name}» ýazgysyny we şertler boýunça ballaryny aýyrmak isleýärsiňizmi?`,
      confirmButtonText: 'Aýyr',
      onConfirm: async () => {
        await deleteExemplaryEntry(activeContest.id, entry.id);
        await onRefreshData();
        onNotify(`«${entry.name}» aýryldy.`);
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Control Card: Contest Selector + Create New */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-base text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-500" />
              <span>«Göreldeli Talyp» we «Göreldeli Topar» Ýaryşlaryny Dolandyrmak</span>
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Kesgitli bolmadyk sanda şertler dörediň, gatnaşyjy talyplary ýa-da okuw toparlaryny goşuň we her şert üçin ballary giriziň.
            </p>
          </div>

          <button
            onClick={() => {
              setEditingContest(null);
              setIsContestModalOpen(true);
            }}
            className="px-3.5 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-1.5 transition-colors self-start sm:self-auto cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Täze Ýaryş & Şertler Döretmek</span>
          </button>
        </div>

        {/* Contests Tabs List */}
        {contests.length === 0 ? (
          <div className="p-6 bg-neutral-50 dark:bg-neutral-800/40 border border-dashed border-neutral-300 dark:border-neutral-700 rounded-xl text-center text-xs text-neutral-500">
            Häzirlikçe döredilen Göreldeli bäsleşik ýok. Ýokardaky düwme arkaly täze ýaryş dörediň.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {contests.map((contest) => {
              const isSelected = activeContest?.id === contest.id;
              return (
                <div
                  key={contest.id}
                  onClick={() => setSelectedContestId(contest.id)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
                    isSelected
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/35 border-emerald-500 shadow-xs'
                      : 'bg-neutral-50/70 dark:bg-neutral-800/40 border-neutral-200 dark:border-neutral-800 hover:border-emerald-300'
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider">
                      {contest.scope === 'talyp' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                          <GraduationCap className="w-3.5 h-3.5" />
                          Göreldeli Talyp
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                          <Users className="w-3.5 h-3.5" />
                          Göreldeli Topar
                        </span>
                      )}
                      <span className="text-neutral-300 dark:text-neutral-700">·</span>
                      <span className="text-neutral-500 font-normal">{contest.academicYear}</span>
                    </div>

                    <div className="font-bold text-sm text-neutral-900 dark:text-neutral-100 truncate">
                      {contest.title}
                    </div>

                    <div className="text-[11px] text-neutral-500">
                      {contest.conditions?.length || 0} şert · {contest.entries?.length || 0}{' '}
                      {contest.scope === 'talyp' ? 'talyp' : 'topar'} · {contest.date}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => {
                        setEditingContest(contest);
                        setIsContestModalOpen(true);
                      }}
                      title="Ýaryşy we şertlerini düzetmek"
                      className="p-1.5 text-neutral-500 hover:text-emerald-600 rounded-lg hover:bg-white dark:hover:bg-neutral-800 cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteContest(contest)}
                      title="Ýaryşy aýyrmak"
                      className="p-1.5 text-neutral-500 hover:text-rose-600 rounded-lg hover:bg-white dark:hover:bg-neutral-800 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Active Contest Conditions & Participants Score Matrix */}
      {activeContest && (
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 shadow-xs space-y-5">
          {/* Contest Conditions Summary Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-100 dark:border-neutral-800">
            <div>
              <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                <ListChecks className="w-4 h-4" />
                <span>Saýlanan Ýaryşyň Şertleri ({sortedConditions.length} şert)</span>
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                {sortedConditions.map((cond, idx) => (
                  <span
                    key={cond.id}
                    className="inline-flex items-center gap-1.5 text-[11px] bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 px-2.5 py-1 rounded-lg border border-neutral-200 dark:border-neutral-700"
                  >
                    <strong className="text-emerald-700 dark:text-emerald-400">{idx + 1}.</strong>
                    <span className="max-w-[200px] truncate">{cond.title}</span>
                    {cond.maxPoints > 0 && (
                      <span className="text-amber-600 dark:text-amber-400 font-mono font-semibold">
                        ({cond.maxPoints})
                      </span>
                    )}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                onClick={() => {
                  setEditingContest(activeContest);
                  setIsContestModalOpen(true);
                }}
                className="px-3 py-2 text-xs font-semibold bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Şertleri Düzet ({sortedConditions.length})</span>
              </button>

              <button
                onClick={() => {
                  setEditingEntry(null);
                  setIsEntryModalOpen(true);
                }}
                className="px-3.5 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <UserPlus className="w-4 h-4" />
                <span>
                  {activeContest.scope === 'talyp' ? 'Gatnaşyjy Talyp Goşmak' : 'Gatnaşyjy Topar Goşmak'}
                </span>
              </button>
            </div>
          </div>

          {/* Inline Admin Score Matrix */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="font-bold text-sm text-neutral-900 dark:text-neutral-100">
                  Gatnaşyjylaryň Maglumatlary we Şertler Boýunça Ballar Tablisasy
                </h4>
                <p className="text-xs text-neutral-500">
                  Her şert boýunça ballary göni öýjüklere ýazyp «Ähli Ballary Ýatda Sakla» düwmesine basyň.
                </p>
              </div>

              {sortedEntries.length > 0 && (
                <button
                  onClick={handleSaveAllScores}
                  disabled={savingScores}
                  className="px-4 py-2 text-xs font-bold bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white rounded-lg flex items-center gap-1.5 cursor-pointer shadow-xs self-start sm:self-auto"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingScores ? 'Ýatda saklanýar...' : 'Ähli Ballary Ýatda Sakla'}</span>
                </button>
              )}
            </div>

            {sortedEntries.length === 0 ? (
              <div className="p-8 text-center bg-neutral-50 dark:bg-neutral-800/30 border border-dashed border-neutral-300 dark:border-neutral-700 rounded-xl text-xs text-neutral-500">
                Entek gatnaşyjy goşulmady. Ýokardaky düwme arkaly{' '}
                {activeContest.scope === 'talyp' ? 'talyp' : 'okuw toparyny'} goşuň.
              </div>
            ) : (
              <div className="overflow-x-auto border border-neutral-200 dark:border-neutral-800 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 dark:bg-neutral-800/70 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 uppercase font-semibold">
                    <tr>
                      <th className="py-2.5 px-3 w-10 text-center">№</th>
                      <th className="py-2.5 px-3 min-w-[210px]">
                        {activeContest.scope === 'talyp' ? 'Talyp' : 'Topar'}
                      </th>
                      {sortedConditions.map((cond, idx) => (
                        <th key={cond.id} className="py-2.5 px-2.5 text-center min-w-[105px]">
                          <div>{idx + 1}-nji şert</div>
                          {cond.maxPoints > 0 && (
                            <div className="text-[10px] font-normal text-neutral-400 normal-case">
                              max: {cond.maxPoints}
                            </div>
                          )}
                        </th>
                      ))}
                      <th className="py-2.5 px-3 text-center min-w-[85px]">Jemi Bal</th>
                      <th className="py-2.5 px-3 text-right w-24">Amallar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                    {sortedEntries.map((entry, idx) => {
                      const draftMap = scoreDrafts[entry.id] || entry.conditionScores || {};
                      const liveTotal = sortedConditions.reduce(
                        (acc, cond) => acc + (Number(draftMap[cond.id]) || 0),
                        0
                      );

                      return (
                        <tr key={entry.id} className="hover:bg-neutral-50/70 dark:hover:bg-neutral-800/30">
                          <td className="py-2.5 px-3 text-center font-mono font-bold text-neutral-600 dark:text-neutral-400">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-bold text-neutral-900 dark:text-neutral-100">
                              {entry.name}
                            </div>
                            <div className="text-[11px] text-neutral-500 truncate max-w-[230px]">
                              {entry.faculty} {entry.courseOrYear ? `· ${entry.courseOrYear}` : ''}
                            </div>
                          </td>
                          {sortedConditions.map((cond) => (
                            <td key={`${entry.id}-${cond.id}`} className="py-2 px-2 text-center">
                              <input
                                type="number"
                                min={0}
                                step="any"
                                value={draftMap[cond.id] ?? 0}
                                onChange={(e) =>
                                  handleScoreInputChange(entry.id, cond.id, e.target.value)
                                }
                                className="w-20 px-2 py-1.5 text-center font-mono font-bold bg-neutral-50 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                              />
                            </td>
                          ))}
                          <td className="py-2.5 px-3 text-center font-mono tabular-nums font-extrabold text-sm text-emerald-700 dark:text-emerald-400">
                            {Math.round(liveTotal * 100) / 100}
                          </td>
                          <td className="py-2.5 px-3 text-right space-x-1">
                            <button
                              onClick={() => {
                                setEditingEntry({
                                  ...entry,
                                  conditionScores: draftMap,
                                });
                                setIsEntryModalOpen(true);
                              }}
                              title="Gatnaşyjynyň maglumatlaryny düzetmek"
                              className="p-1.5 text-neutral-500 hover:text-emerald-600 rounded cursor-pointer"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteEntry(entry)}
                              title="Gatnaşyjyny aýyrmak"
                              className="p-1.5 text-neutral-500 hover:text-rose-600 rounded cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal 1: Create / Edit Contest & Unlimited Dynamic Conditions */}
      {isContestModalOpen && (
        <ExemplaryContestModal
          contest={editingContest}
          onClose={() => {
            setIsContestModalOpen(false);
            setEditingContest(null);
          }}
          onSave={async (saved) => {
            await saveExemplaryContest(saved);
            await onRefreshData();
            setSelectedContestId(saved.id);
            setIsContestModalOpen(false);
            setEditingContest(null);
            onNotify(`«${saved.title}» we ${saved.conditions.length} şerti üstünlikli ýatda saklanyldy!`);
          }}
        />
      )}

      {/* Modal 2: Create / Edit Participating Student or Group */}
      {isEntryModalOpen && activeContest && (
        <ExemplaryEntryModal
          contest={activeContest}
          entry={editingEntry}
          people={people}
          faculties={faculties}
          onClose={() => {
            setIsEntryModalOpen(false);
            setEditingEntry(null);
          }}
          onSave={async (savedEntry) => {
            await saveExemplaryEntry(activeContest.id, savedEntry);
            await onRefreshData();
            setIsEntryModalOpen(false);
            setEditingEntry(null);
            onNotify(`«${savedEntry.name}» gatnaşyjy hökmünde ýatda saklanyldy!`);
          }}
        />
      )}
    </div>
  );
};

// ==========================================
// Modal 1: Contest + Dynamic Conditions Builder
// ==========================================
interface ExemplaryContestModalProps {
  contest: ExemplaryContest | null;
  onClose: () => void;
  onSave: (contest: ExemplaryContest) => Promise<void>;
}

const ExemplaryContestModal: React.FC<ExemplaryContestModalProps> = ({
  contest,
  onClose,
  onSave,
}) => {
  const contestId = useMemo(
    () => contest?.id || `ex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    [contest]
  );

  const [title, setTitle] = useState(contest?.title || '');
  const [scope, setScope] = useState<ExemplaryScope>(contest?.scope || 'talyp');
  const [academicYear, setAcademicYear] = useState(contest?.academicYear || '2025-2026');
  const [date, setDate] = useState(contest?.date || new Date().toISOString().split('T')[0]);
  const [location, setLocation] = useState(
    contest?.location || 'Türkmenistanyň Oguz han adyndaky Inžener-tehnologiýalar uniwersiteti'
  );
  const [description, setDescription] = useState(contest?.description || '');
  const [conditions, setConditions] = useState<ExemplaryCondition[]>(() => {
    if (contest?.conditions && contest.conditions.length > 0) {
      return [...contest.conditions].sort((a, b) => a.orderIndex - b.orderIndex);
    }
    return [
      {
        id: `ex-cond-${Date.now()}-1`,
        contestId,
        orderIndex: 1,
        title: '1-nji şert: Bilim we okuw ýetişigi',
        description: '',
        maxPoints: 100,
      },
      {
        id: `ex-cond-${Date.now()}-2`,
        contestId,
        orderIndex: 2,
        title: '2-nji şert: Ylmy-döredijilik we jemgyýetçilik işjeňligi',
        description: '',
        maxPoints: 100,
      },
    ];
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAddCondition = () => {
    const nextIdx = conditions.length + 1;
    setConditions((prev) => [
      ...prev,
      {
        id: `ex-cond-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        contestId,
        orderIndex: nextIdx,
        title: `${nextIdx}-nji şert: `,
        description: '',
        maxPoints: 100,
      },
    ]);
  };

  const handleMoveCondition = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= conditions.length) return;
    const copy = [...conditions];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    setConditions(copy.map((c, i) => ({ ...c, orderIndex: i + 1 })));
  };

  const handleRemoveCondition = (index: number) => {
    setConditions((prev) =>
      prev.filter((_, idx) => idx !== index).map((c, i) => ({ ...c, orderIndex: i + 1 }))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Ýaryşyň adyny giriziň.');
      return;
    }
    const cleanConditions = conditions
      .filter((c) => c.title.trim() !== '')
      .map((c, i) => ({
        ...c,
        contestId,
        orderIndex: i + 1,
        title: c.title.trim(),
        description: c.description?.trim() || '',
        maxPoints: Math.max(0, Number(c.maxPoints) || 0),
      }));

    if (cleanConditions.length === 0) {
      setError('Iň azyndan 1 sany ýaryş şertini giriziň.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await onSave({
        id: contestId,
        title: title.trim(),
        scope,
        academicYear: academicYear.trim() || '2025-2026',
        date,
        location: location.trim(),
        description: description.trim(),
        isActive: true,
        conditions: cleanConditions,
        entries: contest?.entries || [],
        createdAt: contest?.createdAt || new Date().toISOString().split('T')[0],
      });
    } catch (err: any) {
      setError(err?.message || 'Ýaryşy ýatda saklap bolmady.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      size="2xl"
      ariaLabel={contest ? 'Göreldeli Ýaryşy we Şertlerini Düzetmek' : 'Täze Göreldeli Ýaryş Döretmek'}
    >
      <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-neutral-100 dark:border-neutral-800 shrink-0">
        <h3 className="text-xl font-bold text-neutral-900 dark:text-neutral-100 font-display">
          {contest ? 'Göreldeli Ýaryşy we Şertlerini Düzetmek' : 'Täze Göreldeli Ýaryş Döretmek'}
        </h3>
        <ModalCloseButton onClose={onClose} />
      </div>

      <div className="overflow-y-auto flex-1 p-6">
        {error && (
          <div className="mb-4 p-2.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-lg text-rose-700 dark:text-rose-300 text-xs font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Scope Selector */}
          <div className="grid grid-cols-2 gap-3">
            <label
              className={`p-3 rounded-xl border cursor-pointer flex items-center gap-2 ${
                scope === 'talyp'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-800 dark:text-emerald-300 font-bold'
                  : 'bg-neutral-50 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700'
              }`}
            >
              <input
                type="radio"
                name="scope"
                checked={scope === 'talyp'}
                onChange={() => setScope('talyp')}
              />
              <GraduationCap className="w-4 h-4 text-emerald-600" />
              <span>Göreldeli Talyp</span>
            </label>

            <label
              className={`p-3 rounded-xl border cursor-pointer flex items-center gap-2 ${
                scope === 'topar'
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-500 text-amber-800 dark:text-amber-300 font-bold'
                  : 'bg-neutral-50 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700'
              }`}
            >
              <input
                type="radio"
                name="scope"
                checked={scope === 'topar'}
                onChange={() => setScope('topar')}
              />
              <Users className="w-4 h-4 text-amber-600" />
              <span>Göreldeli Topar</span>
            </label>
          </div>

          <div>
            <label className="block text-neutral-500 mb-1">Ýaryşyň Ady *</label>
            <input
              type="text"
              required
              placeholder="Mysal: «Göreldeli Talyp — 2025–2026» bäsleşigi"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full p-2.5 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-neutral-500 mb-1">Okuw ýyly *</label>
              <input
                type="text"
                required
                placeholder="2025-2026"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full p-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
              />
            </div>
            <div>
              <label className="block text-neutral-500 mb-1">Geçirilýän senesi</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full p-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
              />
            </div>
            <div>
              <label className="block text-neutral-500 mb-1">Geçirilýän ýeri</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full p-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-neutral-500 mb-1">Bäsleşik barada gysgaça düşündiriş</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
            />
          </div>

          {/* Unlimited Dynamic Conditions Builder */}
          <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-bold text-sm text-neutral-900 dark:text-neutral-100">
                  Ýaryşyň Şertleri ({conditions.length} şert — sany çäklendirilmedik)
                </h4>
                <p className="text-[11px] text-neutral-500">
                  Islendik sanda şert goşup, tertibini üýtgedip ýa-da aýryp bilersiňiz.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddCondition}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Täze Şert Goş</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {conditions.map((cond, idx) => (
                <div
                  key={cond.id}
                  className="p-3 bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700 rounded-xl space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                      #{idx + 1} Şert
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleMoveCondition(idx, -1)}
                        disabled={idx === 0}
                        className="p-1 text-neutral-500 hover:text-neutral-800 disabled:opacity-30 cursor-pointer"
                        title="Ýokary süýşür"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveCondition(idx, 1)}
                        disabled={idx === conditions.length - 1}
                        className="p-1 text-neutral-500 hover:text-neutral-800 disabled:opacity-30 cursor-pointer"
                        title="Aşak süýşür"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveCondition(idx)}
                        className="p-1 text-neutral-500 hover:text-rose-600 cursor-pointer"
                        title="Şerti aýyr"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <div className="sm:col-span-3">
                      <input
                        type="text"
                        required
                        placeholder="Şertiň ady"
                        value={cond.title}
                        onChange={(e) => {
                          const val = e.target.value;
                          setConditions((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, title: val } : item))
                          );
                        }}
                        className="w-full p-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
                      />
                    </div>
                    <div>
                      <input
                        type="number"
                        min={0}
                        placeholder="Maks. bal"
                        title="Maksimal bal (0 = çäksiz)"
                        value={cond.maxPoints}
                        onChange={(e) => {
                          const val = Math.max(0, Number(e.target.value) || 0);
                          setConditions((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, maxPoints: val } : item))
                          );
                        }}
                        className="w-full p-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 font-mono"
                      />
                    </div>
                  </div>

                  <input
                    type="text"
                    placeholder="Şert boýunça goşmaça talap ýa-da düşündiriş (hökmany däl)"
                    value={cond.description || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setConditions((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, description: val } : item))
                      );
                    }}
                    className="w-full p-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-neutral-100 dark:border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 font-semibold text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg cursor-pointer"
            >
              Ýatyr
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle className="w-4 h-4" />
              <span>{saving ? 'Ýatda saklanýar...' : 'Ýaryşy Ýatda Sakla'}</span>
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
};

// ==========================================
// Modal 2: Participant / Group + Initial Scores
// ==========================================
interface ExemplaryEntryModalProps {
  contest: ExemplaryContest;
  entry: ExemplaryEntry | null;
  people: Person[];
  faculties: Faculty[];
  onClose: () => void;
  onSave: (entry: ExemplaryEntry) => Promise<void>;
}

const ExemplaryEntryModal: React.FC<ExemplaryEntryModalProps> = ({
  contest,
  entry,
  people,
  faculties,
  onClose,
  onSave,
}) => {
  const isStudentScope = contest.scope === 'talyp';
  const studentCandidates = useMemo(
    () => people.filter((p) => p.type === 'talyp' || p.type === 'gutaran'),
    [people]
  );

  const [personId, setPersonId] = useState(entry?.personId || '');
  const [name, setName] = useState(entry?.name || '');
  const [faculty, setFaculty] = useState(
    entry?.faculty || faculties[0]?.name || 'Kompýuter ylymlary we maglumat tehnologiýalary fakulteti'
  );
  const [courseOrYear, setCourseOrYear] = useState(entry?.courseOrYear || '3-nji kurs');
  const [supervisorName, setSupervisorName] = useState(entry?.supervisorName || '');
  const [memberSummary, setMemberSummary] = useState(entry?.memberSummary || '');
  const [photoUrl, setPhotoUrl] = useState(
    entry?.photoUrl || '/src/assets/images/hero_students_award_1791991763853.jpg'
  );
  const [notes, setNotes] = useState(entry?.notes || '');

  const sortedConditions = useMemo(
    () => [...(contest.conditions || [])].sort((a, b) => a.orderIndex - b.orderIndex),
    [contest.conditions]
  );

  const [scores, setScores] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    for (const c of contest.conditions || []) {
      init[c.id] = entry?.conditionScores?.[c.id] ?? 0;
    }
    return init;
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePickExistingStudent = (selectedId: string) => {
    setPersonId(selectedId);
    const p = studentCandidates.find((s) => s.id === selectedId);
    if (!p) return;
    setName(`${p.lastName} ${p.firstName} ${p.fatherName || ''}`.trim());
    setFaculty(p.faculty);
    setCourseOrYear(
      p.type === 'gutaran'
        ? `Uçurym (${p.graduationAcademicYear || '2023-2024'})`
        : `${p.course || 3}-nji kurs · ${p.groupName}`
    );
    setPhotoUrl(p.photoUrl);
  };

  const totalPreview = useMemo(
    () => sortedConditions.reduce((acc, c) => acc + (Number(scores[c.id]) || 0), 0),
    [sortedConditions, scores]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError(isStudentScope ? 'Talybyň adyny giriziň.' : 'Toparyň adyny giriziň.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await onSave({
        id: entry?.id || `ex-entry-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        contestId: contest.id,
        entryType: contest.scope,
        personId: personId || undefined,
        name: name.trim(),
        faculty: faculty.trim(),
        courseOrYear: courseOrYear.trim(),
        supervisorName: supervisorName.trim(),
        memberSummary: memberSummary.trim(),
        photoUrl: photoUrl.trim(),
        conditionScores: scores,
        totalPoints: totalPreview,
        notes: notes.trim(),
        createdAt: entry?.createdAt || new Date().toISOString().split('T')[0],
      });
    } catch (err: any) {
      setError(err?.message || 'Maglumat ýatda saklanmady.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      size="xl"
      ariaLabel={
        entry
          ? isStudentScope
            ? 'Gatnaşyjy Talyby Düzetmek'
            : 'Gatnaşyjy Topary Düzetmek'
          : isStudentScope
          ? 'Gatnaşyjy Talyp Goşmak'
          : 'Gatnaşyjy Topar Goşmak'
      }
    >
      <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-neutral-100 dark:border-neutral-800 shrink-0">
        <h3 className="text-xl font-bold text-neutral-900 dark:text-neutral-100 font-display">
          {entry
            ? isStudentScope
              ? 'Gatnaşyjy Talyby Düzetmek'
              : 'Gatnaşyjy Topary Düzetmek'
            : isStudentScope
            ? 'Gatnaşyjy Talyp Goşmak'
            : 'Gatnaşyjy Topar Goşmak'}
        </h3>
        <ModalCloseButton onClose={onClose} />
      </div>

      <div className="overflow-y-auto flex-1 p-6">
        {error && (
          <div className="mb-4 p-2.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-lg text-rose-700 dark:text-rose-300 text-xs font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          {isStudentScope && studentCandidates.length > 0 && (
            <div className="p-3 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 rounded-xl space-y-1.5">
              <label className="block font-semibold text-emerald-800 dark:text-emerald-300">
                Ulgamdaky talyplardan saýlamak (hökmany däl, doldurmagy ýeňilleşdirýär):
              </label>
              <select
                value={personId}
                onChange={(e) => handlePickExistingStudent(e.target.value)}
                className="w-full p-2 bg-white dark:bg-neutral-900 border border-emerald-300 dark:border-emerald-800 rounded-lg text-neutral-900 dark:text-neutral-100"
              >
                <option value="">-- Elden girizmek ýa-da sanawdan saýlamak --</option>
                {studentCandidates.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.lastName} {s.firstName} ({s.groupName} · {s.faculty})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-neutral-500 mb-1">
              {isStudentScope ? 'Talybyň Doly Ady (F.A.A) *' : 'Toparyň Ady * (mysal: 401-nji topar)'}
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full p-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-neutral-500 mb-1">Fakulteti *</label>
              <input
                type="text"
                required
                list="exemplary-faculties-list"
                value={faculty}
                onChange={(e) => setFaculty(e.target.value)}
                className="w-full p-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
              />
              <datalist id="exemplary-faculties-list">
                {faculties.map((f) => (
                  <option key={f.id} value={f.name} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-neutral-500 mb-1">
                {isStudentScope ? 'Kursy we Topary' : 'Kursy'}
              </label>
              <input
                type="text"
                placeholder={isStudentScope ? '4-nji kurs · 401-nji topar' : '4-nji kurs'}
                value={courseOrYear}
                onChange={(e) => setCourseOrYear(e.target.value)}
                className="w-full p-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-neutral-500 mb-1">
                {isStudentScope ? 'Ylmy ýolbaşçysy / Halypasy' : 'Topar ýolbaşçysy (Mugallym)'}
              </label>
              <input
                type="text"
                value={supervisorName}
                onChange={(e) => setSupervisorName(e.target.value)}
                className="w-full p-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
              />
            </div>

            <div>
              <label className="block text-neutral-500 mb-1">
                {isStudentScope ? 'Hünäri / Ugry' : 'Topar düzümi (sany, toparbaşy)'}
              </label>
              <input
                type="text"
                placeholder={isStudentScope ? 'Kiberhowpsuzlyk' : '22 talyp · Toparbaşy: ...'}
                value={memberSummary}
                onChange={(e) => setMemberSummary(e.target.value)}
                className="w-full p-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
              />
            </div>
          </div>

          {/* Dynamic Per-Condition Score Inputs */}
          <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-neutral-900 dark:text-neutral-100">
                Şertler Boýunça Ballar
              </h4>
              <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                Jemi: {totalPreview} bal
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {sortedConditions.map((cond, idx) => (
                <div
                  key={cond.id}
                  className="p-2.5 bg-neutral-50 dark:bg-neutral-800/70 border border-neutral-200 dark:border-neutral-700 rounded-lg space-y-1"
                >
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 truncate">
                    {idx + 1}. {cond.title}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={scores[cond.id] ?? 0}
                      onChange={(e) =>
                        setScores((prev) => ({
                          ...prev,
                          [cond.id]: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full p-1.5 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-600 rounded text-neutral-900 dark:text-neutral-100 font-mono font-bold"
                    />
                    {cond.maxPoints > 0 && (
                      <span className="text-[11px] text-neutral-400 shrink-0">
                        / {cond.maxPoints}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-neutral-500 mb-1">Bellik / Syn (hökmany däl)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-neutral-100 dark:border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 font-semibold text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg cursor-pointer"
            >
              Ýatyr
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle className="w-4 h-4" />
              <span>{saving ? 'Ýatda saklanýar...' : 'Ýatda Sakla'}</span>
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
};
