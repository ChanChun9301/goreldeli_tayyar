/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Person,
  Competition,
  LeaderboardStudent,
  LeaderboardSupervisor,
  Category,
  Faculty,
  ExemplaryContest,
  StudentWork,
} from './types';
import {
  getPeople,
  getCompetitions,
  getStudentLeaderboard,
  getSupervisorLeaderboard,
  getCategories,
  saveCategory,
  deleteCategory,
  getFaculties,
  saveFaculty,
  deleteFaculty,
  getMainHeroImage,
  getSystemLogo,
  DEFAULT_SYSTEM_LOGO_URL,
  getAdminAuthToken,
  logoutAdmin,
  getExemplaryContests,
  getStudentWorks,
} from './lib/sqlite';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { PeopleDirectory } from './components/PeopleDirectory';
import { CompetitionsList } from './components/CompetitionsList';
import { Leaderboard } from './components/Leaderboard';
import { AdminPanel } from './components/AdminPanel';
import { AdminLogin } from './components/AdminLogin';
import { PersonDetailModal } from './components/PersonDetailModal';
import { CompetitionDetailModal } from './components/CompetitionDetailModal';
import { ImageViewerModal } from './components/ImageViewerModal';
import { VideoGallery } from './components/VideoGallery';
import { UpcomingOlympiadAlert } from './components/UpcomingOlympiadAlert';
import { MemorialVideo } from './types';
import { Footer } from './components/Footer';
import { AppLoader } from './components/AppLoader';
import { ArchivalPdfModal } from './components/ArchivalPdfModal';
import { TurkmenBackdrop } from './components/TurkmenBackdrop';
import { ExemplaryContestsSection } from './components/ExemplaryContestsSection';
import { ScientificResearchSection } from './components/ScientificResearchSection';
import { StudentWorksSection } from './components/StudentWorksSection';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { ArrowUp } from 'lucide-react';

export default function App() {
  // 'landing' is the cohesive, full public landing page; 'admin' is the dedicated management page
  const [viewMode, setViewMode] = useState<'landing' | 'admin'>('landing');
  const [initialAdminTab, setInitialAdminTab] = useState<'people' | 'competitions' | 'exemplary' | 'student-works' | 'media'>('people');

  // Admin exclusive authentication state (token held strictly in memory)
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(() => Boolean(getAdminAuthToken()));

  useEffect(() => {
    const handleAuthExpired = () => {
      setIsAdminAuthenticated(false);
    };
    window.addEventListener('goreldeli-auth-expired', handleAuthExpired);
    return () => window.removeEventListener('goreldeli-auth-expired', handleAuthExpired);
  }, []);

  const [people, setPeople] = useState<Person[]>([]);
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [exemplaryContests, setExemplaryContests] = useState<ExemplaryContest[]>([]);
  const [studentWorks, setStudentWorks] = useState<StudentWork[]>([]);
  const [studentsLeaderboard, setStudentsLeaderboard] = useState<LeaderboardStudent[]>([]);
  const [supervisorsLeaderboard, setSupervisorsLeaderboard] = useState<LeaderboardSupervisor[]>([]);
  const [mainHeroImage, setMainHeroImage] = useState<string>('');
  const [systemLogoUrl, setSystemLogoUrl] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  // Modals & Global Search state
  const [selectedPerson, setSelectedPerson] = useState<Person | null>(null);
  const [selectedCompetition, setSelectedCompetition] = useState<Competition | null>(null);
  const [focusedStudentWork, setFocusedStudentWork] = useState<StudentWork | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [showBackToTop, setShowBackToTop] = useState<boolean>(false);

  // Lightbox Image Viewer state for viewing large photos
  const [largePhotoState, setLargePhotoState] = useState<{
    isOpen: boolean;
    imageUrl: string | null;
    title: string;
    subtitle?: string;
  }>({
    isOpen: false,
    imageUrl: null,
    title: '',
    subtitle: '',
  });

  // State for official Archival PDF Modal (Resmi Döwlet PDF bäsleşik resminamasy)
  const [archivalPdfState, setArchivalPdfState] = useState<{
    isOpen: boolean;
    competition?: Competition | null;
    mode: 'competition-participants' | 'full-archive';
  }>({
    isOpen: false,
    competition: null,
    mode: 'competition-participants',
  });

  // Dark mode state
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('goreldeli_theme');
      if (saved) return saved === 'dark';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  // Apply dark mode class to html element
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem('goreldeli_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('goreldeli_theme', 'light');
    }
  }, [isDark]);

  const toggleDarkMode = () => {
    setIsDark((prev) => !prev);
  };

  // Load database data
  const loadData = useCallback(async () => {
    try {
      const [peopleList, compsList, studRank, supRank, catsList, facsList, heroImg, exemplaryList, logoUrl, worksList] = await Promise.all([
        getPeople(),
        getCompetitions(),
        getStudentLeaderboard(),
        getSupervisorLeaderboard(),
        getCategories(),
        getFaculties(),
        getMainHeroImage(),
        getExemplaryContests(),
        getSystemLogo(),
        getStudentWorks(),
      ]);

      setPeople(peopleList);
      setCompetitions(compsList);
      setStudentsLeaderboard(studRank);
      setSupervisorsLeaderboard(supRank);
      setCategories(catsList);
      setFaculties(facsList);
      setExemplaryContests(exemplaryList);
      setStudentWorks(worksList);
      if (heroImg) {
        setMainHeroImage(heroImg);
      }
      setSystemLogoUrl(logoUrl || '');
    } catch (err) {
      console.error('Maglumatlary ýükläp bolmady:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Global keyboard shortcut (Ctrl+K / Cmd+K) for Search + Back-to-Top visibility
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    const handleScroll = () => {
      setShowBackToTop(window.scrollY > 550);
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  // Listen for database settings update (hero image and PNG system logo)
  useEffect(() => {
    const handleSettingsUpdated = () => {
      getMainHeroImage().then((img) => {
        if (img) setMainHeroImage(img);
      });
      getSystemLogo().then((url) => {
        setSystemLogoUrl(url || '');
      });
    };
    window.addEventListener('goreldeli-settings-updated', handleSettingsUpdated);
    return () => window.removeEventListener('goreldeli-settings-updated', handleSettingsUpdated);
  }, []);

  // Dynamically sync browser <link rel="icon"> with active PNG system logo
  useEffect(() => {
    let iconLink = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!iconLink) {
      iconLink = document.createElement('link');
      iconLink.rel = 'icon';
      document.head.appendChild(iconLink);
    }
    iconLink.type = 'image/png';
    iconLink.href = systemLogoUrl || DEFAULT_SYSTEM_LOGO_URL;
  }, [systemLogoUrl]);

  // Handle smooth scroll to section in landing page
  const scrollToSection = (sectionId: string) => {
    if (viewMode !== 'landing') {
      setViewMode('landing');
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    } else {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  const handleSelectPersonById = (id: string) => {
    const person = people.find((p) => p.id === id);
    if (person) {
      setSelectedPerson(person);
    }
  };

  const openLargePhoto = (photoUrl: string, name: string, subtitle?: string) => {
    setLargePhotoState({
      isOpen: true,
      imageUrl: photoUrl,
      title: name,
      subtitle: subtitle || '',
    });
  };

  const handleSaveCategory = async (cat: Category) => {
    await saveCategory(cat);
    await loadData();
  };

  const handleDeleteCategory = async (id: string) => {
    await deleteCategory(id);
    await loadData();
  };

  const handleSaveFaculty = async (fac: Faculty) => {
    await saveFaculty(fac);
    await loadData();
  };

  const handleDeleteFaculty = async (id: string) => {
    await deleteFaculty(id);
    await loadData();
  };

  const allCeremonyVideos = useMemo(() => {
    const list: MemorialVideo[] = [];
    competitions.forEach((c) => {
      c.mediaVideos?.forEach((v) => {
        list.push({
          ...v,
          competitionTitle: c.title,
          date: c.date,
          thumbnailUrl: v.thumbnailUrl || c.imageUrl || '/assets/images/hero_students_award_1791991763853.jpg',
        });
      });
    });
    return list;
  }, [competitions]);

  if (loading) {
    return <AppLoader message="Maglumatlar taýýarlanylýar..." subMessage="Zehinli Ýaşlar we Mugallymlar Binýady" />;
  }

  return (
    <div className="min-h-screen relative overflow-x-clip flex flex-col bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 transition-colors duration-200">
      {/* Subtle Turkmen National Architectural & Carpet Motifs Backdrop */}
      <TurkmenBackdrop />

      {/* Navigation Top Bar */}
      <Navbar
        currentView={viewMode}
        onNavigateToSection={scrollToSection}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenAnnualReport={() =>
          setArchivalPdfState({
            isOpen: true,
            competition: null,
            mode: 'full-archive',
          })
        }
        onOpenAdmin={() => {
          setInitialAdminTab('people');
          setViewMode('admin');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onBackToLanding={() => {
          setViewMode('landing');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        isDark={isDark}
        toggleDarkMode={toggleDarkMode}
        isAdminAuthenticated={isAdminAuthenticated}
        onLogout={async () => {
          await logoutAdmin();
          setIsAdminAuthenticated(false);
          setViewMode('landing');
        }}
        onSelectCompetitionId={(id) => {
          const comp = competitions.find((c) => c.id === id);
          if (comp) setSelectedCompetition(comp);
        }}
      />

      {/* Main Container */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6">
        {viewMode === 'landing' ? (
          /* Landing Page: Cohesive unified flow */
          <div className="space-y-16 sm:space-y-20 pb-16">
            {/* Urgent Olympiad Alert: Başlamagyna 3 gün galan olimpiadalar */}
            <UpcomingOlympiadAlert
              competitions={competitions}
              onSelectCompetition={(comp) => setSelectedCompetition(comp)}
              onNavigateToCompetitions={() => scrollToSection('yaryslar')}
            />

            {/* 1. Hero & Overview Section */}
            <HeroSection
              people={people}
              competitions={competitions}
              mainHeroImage={mainHeroImage}
              onNavigate={(section) => {
                const targetMap: Record<string, string> = {
                  analytics: 'analitika',
                  analitika: 'analitika',
                  people: 'talyplar',
                  competitions: 'yaryslar',
                  leaderboard: 'reyting',
                  admin: 'admin',
                };
                if (section === 'admin') {
                  setViewMode('admin');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                } else {
                  scrollToSection(targetMap[section] || 'talyplar');
                }
              }}
              onSelectPerson={setSelectedPerson}
              onSelectCompetition={setSelectedCompetition}
            />

            {/* 2. Visual Analytics & Success Metrics Dashboard (Recharts: Awards by Department & Growth) */}
            <AnalyticsDashboard
              people={people}
              competitions={competitions}
              studentWorks={studentWorks}
              isDark={isDark}
              onOpenAnnualReport={() =>
                setArchivalPdfState({
                  isOpen: true,
                  competition: null,
                  mode: 'full-archive',
                })
              }
            />

            {/* 3. Göreldeli Talyplar, Uçurymlar & Mugallymlar (with Large Side Photo & Lightbox Zoom) */}
            <PeopleDirectory
              people={people}
              competitions={competitions}
              faculties={faculties}
              onSelectPerson={setSelectedPerson}
              onOpenAddModal={() => {
                setInitialAdminTab('people');
                setViewMode('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onViewLargePhoto={openLargePhoto}
            />

            {/* 3a. Okuwda Ylmy Iş Alyp Barýan we Alyp Baran Şahsyýetler */}
            <ScientificResearchSection
              people={people}
              onSelectPerson={setSelectedPerson}
            />

            {/* 3b. Talyplaryň Diplom we Ýyllyk İşleri */}
            <StudentWorksSection
              works={studentWorks}
              focusedWork={focusedStudentWork}
              onClearFocusedWork={() => setFocusedStudentWork(null)}
              onOpenAdminWorks={() => {
                setInitialAdminTab('student-works');
                setViewMode('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />

            {/* 3. Bäsleşikler we Ýaryşlar */}
            <CompetitionsList
              competitions={competitions}
              categories={categories}
              onSelectCompetition={setSelectedCompetition}
              onOpenAddModal={() => {
                setInitialAdminTab('competitions');
                setViewMode('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onExportParticipantsPdf={(comp) => {
                setArchivalPdfState({
                  isOpen: true,
                  competition: comp,
                  mode: 'competition-participants',
                });
              }}
            />

            {/* 3b. Göreldeli Topar we Göreldeli Talyp Ýörite Ýaryşy */}
            <ExemplaryContestsSection
              contests={exemplaryContests}
              onOpenAdminExemplary={() => {
                setInitialAdminTab('exemplary');
                setViewMode('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />

            {/* 4. Wideo Galereýa - Sylag Gowşurylyş Dabaralarynyň Wideo Ýazgylary */}
            <div id="wideolar" className="scroll-mt-36">
              <VideoGallery
                videos={allCeremonyVideos}
                title="Sylaglandyryş & Dabara Wideo Galereýasy"
                subtitle="Olimpiadalaryň, ylmy taslama bäsleşikleriniň we çempionatlaryň sylag gowşurylyş pursatlaryndan wideo ýazgylar"
                onOpenAdminMedia={() => {
                  setInitialAdminTab('media');
                  setViewMode('admin');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </div>

            {/* 5. Animated Leaderboard with Official PDF Archival Export */}
            <Leaderboard
              students={studentsLeaderboard}
              supervisors={supervisorsLeaderboard}
              people={people}
              onSelectPersonById={handleSelectPersonById}
            />
          </div>
        ) : !isAdminAuthenticated ? (
          /* Dedicated Admin Login Gateway (Diňe Login) */
          <AdminLogin
            onLoginSuccess={() => {
              setIsAdminAuthenticated(true);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onBackToLanding={() => {
              setViewMode('landing');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : (
          /* Dedicated Authenticated Admin Page */
          <div className="py-4 space-y-6">
            <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-800">
              <button
                onClick={() => {
                  setViewMode('landing');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1.5 cursor-pointer"
              >
                ← Esasy Sahypa dolanmak
              </button>
              <div className="flex items-center gap-3">
                <span className="text-xs text-neutral-400">
                  Admin Dolandyryş Portaly
                </span>
                <button
                  onClick={async () => {
                    await logoutAdmin();
                    setIsAdminAuthenticated(false);
                    setViewMode('landing');
                  }}
                  className="text-xs text-red-600 dark:text-red-400 hover:underline font-semibold cursor-pointer"
                >
                  Ulgamdan çykmak
                </button>
              </div>
            </div>

            <AdminPanel
              people={people}
              competitions={competitions}
              categories={categories}
              faculties={faculties}
              studentsLeaderboard={studentsLeaderboard}
              supervisorsLeaderboard={supervisorsLeaderboard}
              exemplaryContests={exemplaryContests}
              studentWorks={studentWorks}
              initialTab={initialAdminTab}
              mainHeroImage={mainHeroImage}
              onRefreshData={loadData}
              onSaveCategory={handleSaveCategory}
              onDeleteCategory={handleDeleteCategory}
              onSaveFaculty={handleSaveFaculty}
              onDeleteFaculty={handleDeleteFaculty}
              onLogout={async () => {
                await logoutAdmin();
                setIsAdminAuthenticated(false);
                setViewMode('landing');
              }}
            />
          </div>
        )}
      </main>

      {/* Person Profile Modal */}
      <PersonDetailModal
        person={selectedPerson}
        competitions={competitions}
        exemplaryContests={exemplaryContests}
        onClose={() => setSelectedPerson(null)}
        onSelectCompetition={(comp) => {
          setSelectedPerson(null);
          setSelectedCompetition(comp);
        }}
        onViewLargePhoto={openLargePhoto}
      />

      {/* Competition Details Modal (Supports ceremony photos & videos) */}
      <CompetitionDetailModal
        competition={selectedCompetition}
        people={people}
        onClose={() => setSelectedCompetition(null)}
        onSelectPersonById={handleSelectPersonById}
        onViewLargePhoto={openLargePhoto}
        onExportParticipantsPdf={(comp) => {
          setArchivalPdfState({
            isOpen: true,
            competition: comp,
            mode: 'competition-participants',
          });
        }}
      />

      {/* Official Archival PDF Document Modal */}
      <ArchivalPdfModal
        isOpen={archivalPdfState.isOpen}
        onClose={() => setArchivalPdfState((prev) => ({ ...prev, isOpen: false }))}
        competition={archivalPdfState.competition}
        people={people}
        mode={archivalPdfState.mode}
        students={studentsLeaderboard}
        supervisors={supervisorsLeaderboard}
        competitions={competitions}
        studentWorks={studentWorks}
        exemplaryContests={exemplaryContests}
      />

      {/* Global Search Modal (Ctrl+K) */}
      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        people={people}
        competitions={competitions}
        studentWorks={studentWorks}
        exemplaryContests={exemplaryContests}
        videos={allCeremonyVideos}
        onSelectPerson={(person) => {
          setViewMode('landing');
          setSelectedPerson(person);
        }}
        onSelectCompetition={(comp) => {
          setViewMode('landing');
          setSelectedCompetition(comp);
        }}
        onSelectStudentWork={(work) => {
          setFocusedStudentWork(work);
          scrollToSection('diplom-yyllyk');
        }}
        onNavigateToSection={scrollToSection}
      />

      {/* Large Photo Lightbox Viewer Modal - Rendered on TOP of all other modals */}
      <ImageViewerModal
        isOpen={largePhotoState.isOpen}
        imageUrl={largePhotoState.imageUrl}
        title={largePhotoState.title}
        subtitle={largePhotoState.subtitle}
        onClose={() => setLargePhotoState((prev) => ({ ...prev, isOpen: false }))}
      />

      {/* Subtle Floating Back-to-Top Button */}
      {viewMode === 'landing' && showBackToTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Ýokaryk çykmak"
          title="Baş sahypa"
          className="fixed bottom-6 right-5 z-40 p-3 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/25 border border-emerald-500/40 transition-all hover:scale-105 cursor-pointer"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      )}

      {/* Institutional Footer */}
      <Footer
        onNavigateToSection={scrollToSection}
        onOpenAdmin={() => {
          setInitialAdminTab('people');
          setViewMode('admin');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
}
