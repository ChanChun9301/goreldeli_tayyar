import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Search,
  X,
  Users,
  Trophy,
  BookOpen,
  Sparkles,
  Film,
  ArrowRight,
  GraduationCap,
  FlaskConical,
  CornerDownLeft,
} from 'lucide-react';
import {
  Person,
  Competition,
  StudentWork,
  ExemplaryContest,
  MemorialVideo,
} from '../types';
import { ModalPortal, useModalBehavior } from './Modal';

type SearchScope = 'all' | 'people' | 'competitions' | 'works' | 'exemplary' | 'videos';

interface SearchResultItem {
  id: string;
  scope: Exclude<SearchScope, 'all'>;
  title: string;
  subtitle: string;
  meta?: string;
  badge: string;
  onSelect: () => void;
}

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  people: Person[];
  competitions: Competition[];
  studentWorks: StudentWork[];
  exemplaryContests: ExemplaryContest[];
  videos: MemorialVideo[];
  onSelectPerson: (person: Person) => void;
  onSelectCompetition: (comp: Competition) => void;
  onSelectStudentWork: (work: StudentWork) => void;
  onNavigateToSection: (sectionId: string) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  people,
  competitions,
  studentWorks,
  exemplaryContests,
  videos,
  onSelectPerson,
  onSelectCompetition,
  onSelectStudentWork,
  onNavigateToSection,
}) => {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<SearchScope>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useModalBehavior(isOpen, onClose);

  useEffect(() => {
    if (isOpen) {
      setActiveIndex(0);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 30);
    } else {
      setQuery('');
      setScope('all');
    }
  }, [isOpen]);

  const allItems = useMemo<SearchResultItem[]>(() => {
    const q = query.trim().toLowerCase();
    const results: SearchResultItem[] = [];

    if (scope === 'all' || scope === 'people') {
      people.forEach((p) => {
        const fullName = `${p.lastName} ${p.firstName} ${p.fatherName || ''}`.trim();
        const hay = [
          fullName,
          p.groupName,
          p.faculty,
          p.university,
          p.scientificDegree || '',
          p.academicTitle || '',
          p.researchTopic || '',
          p.currentWorkplace || '',
          p.graduationAcademicYear || '',
        ]
          .join(' ')
          .toLowerCase();

        if (!q || hay.includes(q)) {
          const badge =
            p.type === 'gutaran'
              ? 'Uçurym'
              : p.type === 'isgar'
              ? 'Ylmy işgär'
              : p.type === 'mugallym'
              ? 'Mugallym'
              : 'Talyp';

          const subtitle =
            p.type === 'isgar'
              ? `${p.scientificDegree || p.academicTitle || 'Ylmy işgär'} · ${p.faculty}`
              : p.type === 'gutaran'
              ? `${p.graduationAcademicYear || p.graduationYear || 'Uçurym'} · ${p.currentWorkplace || p.faculty}`
              : `${p.faculty} · ${p.groupName}`;

          results.push({
            id: `person-${p.id}`,
            scope: 'people',
            title: fullName,
            subtitle,
            meta: p.type === 'isgar' ? `${p.publicationsCount ?? 0} makala` : `${p.points} bal`,
            badge,
            onSelect: () => {
              onClose();
              onSelectPerson(p);
            },
          });
        }
      });
    }

    if (scope === 'all' || scope === 'competitions') {
      competitions.forEach((c) => {
        const hay = [
          c.title,
          c.category,
          c.level,
          c.date,
          c.location,
          c.organizer,
          c.supervisorName,
          c.mainAward,
        ]
          .join(' ')
          .toLowerCase();

        if (!q || hay.includes(q)) {
          results.push({
            id: `comp-${c.id}`,
            scope: 'competitions',
            title: c.title,
            subtitle: `${c.level} · ${c.category} · ${c.location}`,
            meta: c.date,
            badge: 'Bäsleşik',
            onSelect: () => {
              onClose();
              onSelectCompetition(c);
            },
          });
        }
      });
    }

    if (scope === 'all' || scope === 'works') {
      studentWorks.forEach((w) => {
        const hay = [
          w.topic,
          w.subject,
          w.studentName,
          w.supervisorName,
          w.academicYear,
          w.faculty || '',
          w.summary,
        ]
          .join(' ')
          .toLowerCase();

        if (!q || hay.includes(q)) {
          results.push({
            id: `work-${w.id}`,
            scope: 'works',
            title: w.topic,
            subtitle: `${w.studentName} · Ýolbaşçy: ${w.supervisorName}`,
            meta: `${w.academicYear} · ${w.grade}`,
            badge: w.workType === 'diplom' ? 'Diplom işi' : 'Ýyllyk işi',
            onSelect: () => {
              onClose();
              onSelectStudentWork(w);
            },
          });
        }
      });
    }

    if (scope === 'all' || scope === 'exemplary') {
      exemplaryContests.forEach((ec) => {
        const entriesText = (ec.entries || []).map((e) => `${e.name} ${e.faculty}`).join(' ');
        const hay = [ec.title, ec.academicYear, ec.location, ec.description, entriesText]
          .join(' ')
          .toLowerCase();

        if (!q || hay.includes(q)) {
          results.push({
            id: `ex-${ec.id}`,
            scope: 'exemplary',
            title: ec.title,
            subtitle: `${ec.scope === 'talyp' ? 'Göreldeli Talyp' : 'Göreldeli Topar'} · ${ec.entries.length} gatnaşyjy`,
            meta: ec.academicYear,
            badge: 'Göreldeli Ýaryş',
            onSelect: () => {
              onClose();
              onNavigateToSection('goreldeli-yarysh');
            },
          });
        }
      });
    }

    if (scope === 'all' || scope === 'videos') {
      videos.forEach((v, i) => {
        const hay = [v.title, v.competitionTitle || '', v.description || '', v.date || '']
          .join(' ')
          .toLowerCase();

        if (!q || hay.includes(q)) {
          results.push({
            id: `vid-${v.id || i}`,
            scope: 'videos',
            title: v.title,
            subtitle: v.competitionTitle || v.description || 'Sylaglandyryş dabarasyndan wideo',
            meta: v.duration || v.date || '',
            badge: 'Wideo',
            onSelect: () => {
              onClose();
              onNavigateToSection('wideolar');
            },
          });
        }
      });
    }

    return results.slice(0, q ? 30 : 12);
  }, [
    query,
    scope,
    people,
    competitions,
    studentWorks,
    exemplaryContests,
    videos,
    onClose,
    onSelectPerson,
    onSelectCompetition,
    onSelectStudentWork,
    onNavigateToSection,
  ]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, scope]);

  if (!isOpen) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (allItems.length > 0 ? (prev + 1) % allItems.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        allItems.length > 0 ? (prev - 1 + allItems.length) % allItems.length : 0
      );
    } else if (e.key === 'Enter' && allItems[activeIndex]) {
      e.preventDefault();
      allItems[activeIndex].onSelect();
    }
  };

  const scopeTabs: { id: SearchScope; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'all', label: 'Ählisi', icon: Search },
    { id: 'people', label: 'Şahslar', icon: Users },
    { id: 'competitions', label: 'Bäsleşikler', icon: Trophy },
    { id: 'works', label: 'Diplom & Ýyllyk', icon: BookOpen },
    { id: 'exemplary', label: 'Göreldeli Ýaryş', icon: Sparkles },
    { id: 'videos', label: 'Wideolar', icon: Film },
  ];

  const getScopeIcon = (itemScope: Exclude<SearchScope, 'all'>, badge: string) => {
    if (badge === 'Ylmy işgär') return FlaskConical;
    if (badge === 'Uçurym') return GraduationCap;
    if (itemScope === 'people') return Users;
    if (itemScope === 'competitions') return Trophy;
    if (itemScope === 'works') return BookOpen;
    if (itemScope === 'exemplary') return Sparkles;
    return Film;
  };

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Ulgam boýunça umumy gözleg"
        onClick={onClose}
        className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-start justify-center pt-12 sm:pt-20 px-3 sm:px-4"
        style={{ zIndex: 1000010 }}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          onKeyDown={handleKeyDown}
          className="w-full max-w-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh] animate-fade-in"
        >
          {/* Search Input Bar */}
          <div className="flex items-center gap-3 px-4 py-3.5 border-b border-neutral-200 dark:border-neutral-800">
            <Search className="w-5 h-5 text-emerald-600 shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Talyp, mugallym, olimpiada, diplom işi ýa-da wideo gözläň..."
              aria-label="Umumy gözleg meýdany"
              className="flex-1 bg-transparent text-sm sm:text-base text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-xs text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 px-2 py-1 rounded-md cursor-pointer"
              >
                Arassala
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
              title="Ýapmak (ESC)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Scope Tabs */}
          <div className="flex items-center gap-1.5 px-4 py-2 bg-neutral-50 dark:bg-neutral-950/60 border-b border-neutral-100 dark:border-neutral-800 overflow-x-auto">
            {scopeTabs.map((tab) => {
              const Icon = tab.icon;
              const active = scope === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setScope(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/60 dark:hover:bg-neutral-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Results List */}
          <div className="flex-1 overflow-y-auto divide-y divide-neutral-100 dark:divide-neutral-800/80">
            {allItems.length === 0 ? (
              <div className="py-12 px-6 text-center space-y-2">
                <Search className="w-8 h-8 text-neutral-300 dark:text-neutral-700 mx-auto" />
                <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">
                  «{query}» boýunça hiç hili netije tapylmady
                </p>
                <p className="text-xs text-neutral-400">
                  Başga söz ýa-da kategoriýa saýlap barlap görüň.
                </p>
              </div>
            ) : (
              allItems.map((item, idx) => {
                const Icon = getScopeIcon(item.scope, item.badge);
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={item.onSelect}
                    className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-50/90 dark:bg-emerald-950/40'
                        : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/50'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-emerald-600 text-white'
                            : 'bg-neutral-100 dark:bg-neutral-800 text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs sm:text-sm text-neutral-900 dark:text-neutral-100 truncate">
                            {item.title}
                          </span>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 shrink-0">
                            · {item.badge}
                          </span>
                        </div>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {item.meta && (
                        <span className="hidden sm:inline text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                          {item.meta}
                        </span>
                      )}
                      <ArrowRight
                        className={`w-4 h-4 transition-transform ${
                          isSelected ? 'text-emerald-600 translate-x-0.5' : 'text-neutral-300 dark:text-neutral-700'
                        }`}
                      />
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Footer Hints */}
          <div className="px-4 py-2.5 bg-neutral-50 dark:bg-neutral-950/70 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-[11px] text-neutral-400">
            <span>
              {query.trim()
                ? `${allItems.length} netije görkezilýär`
                : 'Maslahat berilýän çalt geçitler'}
            </span>
            <div className="hidden sm:flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded text-[10px]">↑↓</kbd>
                saýla
              </span>
              <span className="inline-flex items-center gap-1">
                <CornerDownLeft className="w-3 h-3" />
                aç
              </span>
              <span className="inline-flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded text-[10px]">ESC</kbd>
                ýap
              </span>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
