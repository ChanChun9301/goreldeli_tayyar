import React, { useState, useMemo, useRef, useEffect } from 'react';
import { TurkmenLogo } from './TurkmenLogo';
import { TurkmenOrnamentStrip } from './TurkmenBackdrop';
import {
  Sun,
  Moon,
  ShieldCheck,
  Award,
  Users,
  Trophy,
  TrendingUp,
  Film,
  Menu,
  X,
  Lock,
  Home,
  Sparkles,
  BookOpen,
  Search,
  FlaskConical,
  FileText,
} from 'lucide-react';
import { NotificationCenter } from './NotificationCenter';

interface NavbarProps {
  currentView: 'landing' | 'admin';
  onNavigateToSection: (sectionId: string) => void;
  onOpenAdmin: () => void;
  onBackToLanding: () => void;
  onOpenSearch: () => void;
  onOpenAnnualReport?: () => void;
  isDark: boolean;
  toggleDarkMode: () => void;
  isAdminAuthenticated?: boolean;
  onLogout?: () => void;
  onSelectCompetitionId?: (competitionId: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onNavigateToSection,
  onOpenAdmin,
  onBackToLanding,
  onOpenSearch,
  onOpenAnnualReport,
  isDark,
  toggleDarkMode,
  isAdminAuthenticated = false,
  onLogout,
  onSelectCompetitionId,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('bas-sahypa');
  const sectionButtonsRef = useRef<Record<string, HTMLButtonElement | null>>({});

  const navItems = useMemo(
    () => [
      { id: 'bas-sahypa', label: 'Baş sahypa', icon: Home },
      { id: 'analitika', label: 'Görkezijiler', icon: TrendingUp },
      { id: 'talyplar', label: 'Şahslar', icon: Users },
      { id: 'ylmy-isler', label: 'Ylmy işler', icon: FlaskConical },
      { id: 'diplom-yyllyk', label: 'Diplom & Ýyllyk', icon: BookOpen },
      { id: 'yaryslar', label: 'Bäsleşikler', icon: Trophy },
      { id: 'goreldeli-yarysh', label: 'Göreldeli Ýaryş', icon: Sparkles },
      { id: 'wideolar', label: 'Wideolar', icon: Film },
      { id: 'reyting', label: 'Reýting', icon: Award },
    ],
    []
  );

  // Track scroll position to update active section on landing view
  useEffect(() => {
    if (currentView !== 'landing') return;

    const handleScroll = () => {
      const scrollPos = window.scrollY + 165;
      let current = navItems[0].id;
      for (let i = navItems.length - 1; i >= 0; i--) {
        const item = navItems[i];
        const el = document.getElementById(item.id);
        if (el) {
          const rect = el.getBoundingClientRect();
          const absoluteTop = rect.top + window.scrollY;
          if (scrollPos >= absoluteTop) {
            current = item.id;
            break;
          }
        }
      }
      setActiveSection(current);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [currentView, navItems]);

  // Keep active section pill horizontally visible on smaller viewports without page scroll jumps
  useEffect(() => {
    const btn = sectionButtonsRef.current[activeSection];
    const container = btn?.parentElement;
    if (!btn || !container) return;
    const btnLeft = btn.offsetLeft;
    const btnRight = btnLeft + btn.offsetWidth;
    const visLeft = container.scrollLeft;
    const visRight = visLeft + container.clientWidth;
    if (btnLeft < visLeft + 16 || btnRight > visRight - 16) {
      container.scrollTo({
        left: Math.max(0, btnLeft - container.clientWidth / 2 + btn.offsetWidth / 2),
        behavior: 'smooth',
      });
    }
  }, [activeSection]);

  const handleNavClick = (sectionId: string) => {
    setActiveSection(sectionId);
    onNavigateToSection(sectionId);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-neutral-200/80 dark:border-neutral-800/80 bg-white/95 dark:bg-neutral-950/95 backdrop-blur-md transition-colors shadow-2xs">
      {/* Top Primary Brand & Actions Row */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[76px] flex items-center justify-between gap-3 sm:gap-4">
        {/* Left: Brand Logo & Title */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            onClick={onBackToLanding}
            className="flex items-center text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-xl p-1 transition-opacity hover:opacity-90 cursor-pointer"
            title="Esasy sahypa dolanmak"
          >
            <TurkmenLogo size={58} showText={true} />
          </button>
        </div>

        {/* Center: Unified Global Search Trigger (Landing & Admin) */}
        <div className="flex-1 max-w-md hidden md:flex justify-center">
          {currentView === 'landing' ? (
            <button
              type="button"
              onClick={onOpenSearch}
              className="w-full max-w-sm flex items-center justify-between gap-3 px-3.5 py-2 text-xs text-neutral-500 dark:text-neutral-400 bg-neutral-100/85 hover:bg-neutral-200/70 dark:bg-neutral-900 dark:hover:bg-neutral-800/90 border border-neutral-200/90 dark:border-neutral-800 rounded-xl transition-all cursor-pointer group"
              title="Ulgam boýunça umumy gözleg (Ctrl+K)"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="truncate font-medium group-hover:text-neutral-800 dark:group-hover:text-neutral-200">
                  Talyp, bäsleşik, diplom işi gözle...
                </span>
              </span>
              <kbd className="px-1.5 py-0.5 text-[10px] font-mono font-semibold text-neutral-500 dark:text-neutral-400 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded shadow-2xs shrink-0">
                Ctrl+K
              </kbd>
            </button>
          ) : (
            <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-3.5 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 flex items-center gap-2 shadow-2xs">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Admin Dolandyryş Portaly</span>
            </span>
          )}
        </div>

        {/* Right: Actions Cluster */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Mobile Search Icon */}
          {currentView === 'landing' && (
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Umumy gözleg"
              title="Ulgam boýunça gözleg"
              className="md:hidden p-2 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl transition-colors cursor-pointer"
            >
              <Search className="w-4.5 h-4.5 text-emerald-600 dark:text-emerald-400" />
            </button>
          )}

          {/* Public Annual Report Shortcut */}
          {currentView === 'landing' && onOpenAnnualReport && (
            <button
              type="button"
              onClick={onOpenAnnualReport}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/70 border border-emerald-200/80 dark:border-emerald-800/70 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              title="Ýokary okuw mekdebiniň ýyllyk resmi PDF hasabaty"
            >
              <FileText className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Ýyllyk Hasabat</span>
            </button>
          )}

          {/* Notification Center */}
          <NotificationCenter
            onSelectCompetitionId={onSelectCompetitionId}
            isAdminAuthenticated={isAdminAuthenticated}
          />

          {/* Dark / Light Mode Switcher */}
          <button
            onClick={toggleDarkMode}
            aria-label="Gije-gündiz rejimini çalyşmak"
            title={isDark ? 'Gündizki rejim' : 'Gijeki rejim'}
            className="p-2 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl transition-colors cursor-pointer"
          >
            {isDark ? (
              <Sun className="w-4.5 h-4.5 text-amber-400" />
            ) : (
              <Moon className="w-4.5 h-4.5 text-neutral-700" />
            )}
          </button>

          {/* Admin Page Toggle Button */}
          {currentView === 'landing' ? (
            <button
              onClick={onOpenAdmin}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 text-xs font-semibold rounded-xl transition-all shadow-xs cursor-pointer ${
                isAdminAuthenticated
                  ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
              title={isAdminAuthenticated ? 'Admin dolandyryş paneli' : 'Admin paneline girmek'}
            >
              {isAdminAuthenticated ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span className="whitespace-nowrap">Admin Paneli</span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5" />
                  <span className="whitespace-nowrap">Admin Giriş</span>
                </>
              )}
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                onClick={onBackToLanding}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-xl bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 transition-all cursor-pointer"
                title="Esasy sahypa geçmek"
              >
                <span>← Esasy Sahypa</span>
              </button>
              {isAdminAuthenticated && onLogout && (
                <button
                  onClick={onLogout}
                  className="px-2.5 py-1.5 text-xs font-semibold rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                  title="Admin ulgamyndan çykmak"
                >
                  Çykmak
                </button>
              )}
            </div>
          )}

          {/* Mobile Quick Drawer Toggle */}
          {currentView === 'landing' && (
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="sm:hidden p-2 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl transition-colors cursor-pointer"
              aria-label="Goşmaça menýuny açmak"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          )}
        </div>
      </div>

      {/* Sticky Section Navigation Bar (Single-scroll Anchor Bar) */}
      {currentView === 'landing' && (
        <div className="border-t border-neutral-100 dark:border-neutral-800/80 bg-neutral-50/90 dark:bg-neutral-900/75">
          <nav
            aria-label="Bölümler boýunça tiz geçit"
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-1.5 py-1.5 overflow-x-auto no-scrollbar"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  ref={(el) => {
                    sectionButtonsRef.current[item.id] = el;
                  }}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`relative px-3 py-1.5 text-xs rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-emerald-600 text-white font-bold shadow-xs'
                      : 'text-neutral-600 dark:text-neutral-300 hover:text-emerald-700 dark:hover:text-emerald-400 hover:bg-white dark:hover:bg-neutral-800 font-medium'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isActive ? 'text-white' : 'text-emerald-600/80 dark:text-emerald-400/80'
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      )}

      {/* Mobile Drawer for extra actions */}
      {currentView === 'landing' && mobileMenuOpen && (
        <div className="sm:hidden border-t border-neutral-200/80 dark:border-neutral-800/80 bg-white/98 dark:bg-neutral-950/98 backdrop-blur-lg px-4 py-3 space-y-2.5 shadow-lg animate-fade-in">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenSearch();
              }}
              className="flex-1 px-3 py-2 text-xs font-semibold rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 flex items-center justify-center gap-1.5"
            >
              <Search className="w-3.5 h-3.5 text-emerald-600" />
              <span>Umumy Gözleg</span>
            </button>
            {onOpenAnnualReport && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAnnualReport();
                }}
                className="flex-1 px-3 py-2 text-xs font-semibold rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5 text-emerald-600" />
                <span>Ýyllyk Hasabat</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Subtle Turkmen national carpet frieze accent */}
      <TurkmenOrnamentStrip className="h-1.5 opacity-80" />
    </header>
  );
};
