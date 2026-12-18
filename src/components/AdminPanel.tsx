import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Person,
  Competition,
  AwardType,
  CompetitionLevel,
  CompetitionFormat,
  CompetitionParticipant,
  Category,
  Faculty,
  MemorialVideo,
  AppNotification,
  NotificationType,
  LeaderboardStudent,
  LeaderboardSupervisor,
  StaticFileRecord,
  ExemplaryContest,
  StudentWork,
} from '../types';
import {
  savePerson,
  deletePerson,
  saveCompetition,
  deleteCompetition,
  exportSqliteBinaryFile,
  importSqliteBinaryFile,
  resetDatabaseToDefault,
  getMainHeroImage,
  setMainHeroImage,
  resetMainHeroImage,
  getSystemLogo,
  setSystemLogo,
  resetSystemLogo,
  DEFAULT_SYSTEM_LOGO_URL,
  getStaticFiles,
  deleteStaticFile,
  uploadStaticFile,
} from '../lib/sqlite';
import {
  dispatchCompetitionNotification,
  getNotifications,
  deleteNotification,
  createCustomNotification,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from '../lib/notifications';
import { printCompetitionParticipantsPdf, downloadArchivalPdfFile, downloadPeoplePdfFile } from '../lib/pdfExport';
import { exportPeopleDatabaseToCsv } from '../lib/csvExport';
import { validateVideoSource, validateUploadFile } from '../lib/mediaValidation';
import { ArchivalPdfModal } from './ArchivalPdfModal';
import { ExemplaryContestsAdminTab } from './ExemplaryContestsAdminTab';
import { StudentWorksAdminTab } from './StudentWorksAdminTab';
import { TurkmenLogo } from './TurkmenLogo';
import { Modal, ModalCloseButton } from './Modal';
import {
  Plus,
  Trash2,
  Edit2,
  Download,
  Upload,
  RotateCcw,
  Users,
  Trophy,
  Award,
  CheckCircle,
  UserPlus,
  FolderPlus,
  Tag,
  Building,
  X,
  Image,
  Video,
  LogOut,
  ShieldCheck,
  Camera,
  Bell,
  Send,
  Megaphone,
  AlertCircle,
  Eye,
  EyeOff,
  Sparkles,
  Filter,
  CheckCheck,
  Film,
  Play,
  AlertTriangle,
  FileText,
  Printer,
  Calendar,
  FolderArchive,
  HardDrive,
  FileCheck,
  FileSpreadsheet,
  FlaskConical,
  BookOpen,
} from 'lucide-react';

interface AdminPanelProps {
  people: Person[];
  competitions: Competition[];
  categories: Category[];
  faculties: Faculty[];
  studentsLeaderboard?: LeaderboardStudent[];
  supervisorsLeaderboard?: LeaderboardSupervisor[];
  exemplaryContests?: ExemplaryContest[];
  studentWorks?: StudentWork[];
  initialTab?:
    | 'people'
    | 'competitions'
    | 'exemplary'
    | 'student-works'
    | 'categories'
    | 'faculties'
    | 'notifications'
    | 'media'
    | 'hero-image'
    | 'academic-report'
    | 'static-files';
  mainHeroImage?: string;
  onRefreshData: () => Promise<void>;
  onSaveCategory: (cat: Category) => Promise<void>;
  onDeleteCategory: (id: string) => Promise<void>;
  onSaveFaculty: (faculty: Faculty) => Promise<void>;
  onDeleteFaculty: (id: string) => Promise<void>;
  onLogout?: () => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  people,
  competitions,
  categories,
  faculties,
  studentsLeaderboard,
  supervisorsLeaderboard,
  exemplaryContests = [],
  studentWorks = [],
  initialTab,
  mainHeroImage,
  onRefreshData,
  onSaveCategory,
  onDeleteCategory,
  onSaveFaculty,
  onDeleteFaculty,
  onLogout,
}) => {
  const [activeAdminTab, setActiveAdminTab] = useState<
    'people' | 'competitions' | 'exemplary' | 'student-works' | 'categories' | 'faculties' | 'notifications' | 'media' | 'hero-image' | 'academic-report' | 'static-files'
  >(initialTab || 'people');

  useEffect(() => {
    if (initialTab) {
      setActiveAdminTab(initialTab);
    }
  }, [initialTab]);
  const [notification, setNotification] = useState<string | null>(null);

  // Notifications management state (loaded from SQLite via /api/notifications)
  const [notificationsList, setNotificationsList] = useState<AppNotification[]>([]);
  const [notifFilter, setNotifFilter] = useState<'all' | 'unread' | 'talyp' | 'mugallym'>('all');
  const [isCreatingNotif, setIsCreatingNotif] = useState(false);

  // New notification form state
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [notifImageUrl, setNotifImageUrl] = useState('');
  const [notifTargetRole, setNotifTargetRole] = useState<'all' | 'talyp' | 'mugallym'>('all');
  const [notifType, setNotifType] = useState<NotificationType>('announcement');
  const [notifPriority, setNotifPriority] = useState<'normal' | 'high'>('normal');
  const [notifCompId, setNotifCompId] = useState('');
  const notifImageFileRef = useRef<HTMLInputElement>(null);

  // Media Tab state for Admin Video & Photo Management
  const [newVideoTitle, setNewVideoTitle] = useState('');
  const [newVideoUrl, setNewVideoUrl] = useState('');
  const [newVideoDuration, setNewVideoDuration] = useState('05:30');
  const [newVideoDesc, setNewVideoDesc] = useState('');
  const [newVideoThumb, setNewVideoThumb] = useState('');
  const [newVideoCompId, setNewVideoCompId] = useState('');
  const [isAddingVideo, setIsAddingVideo] = useState(false);
  const mediaVideoFileRef = useRef<HTMLInputElement>(null);
  const mediaThumbFileRef = useRef<HTMLInputElement>(null);

  // Photo management state in Media Tab
  const [isAddingPhoto, setIsAddingPhoto] = useState(false);
  const [newPhotoCompId, setNewPhotoCompId] = useState('');
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [showPhotoUrlField, setShowPhotoUrlField] = useState(false);
  const [showVideoUrlField, setShowVideoUrlField] = useState(false);
  const mediaPhotoFileRef = useRef<HTMLInputElement>(null);

  // Keep notificationsList synced with SQLite backend and event updates
  useEffect(() => {
    let active = true;
    const refresh = async () => {
      const list = await getNotifications();
      if (active) setNotificationsList(list);
    };
    void refresh();
    window.addEventListener('goreldeli-notifications-updated', refresh);
    return () => {
      active = false;
      window.removeEventListener('goreldeli-notifications-updated', refresh);
    };
  }, []);

  // Category State (Add & Edit)
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [editingCat, setEditingCat] = useState<Category | null>(null);

  // Faculty State
  const [newFacName, setNewFacName] = useState('');
  const [newFacCode, setNewFacCode] = useState('');
  const [newFacDesc, setNewFacDesc] = useState('');
  const [editingFac, setEditingFac] = useState<Faculty | null>(null);

  // Person modal state
  const [isPersonModalOpen, setIsPersonModalOpen] = useState(false);
  const [editingPerson, setEditingPerson] = useState<Person | null>(null);

  // Competition modal state
  const [isCompModalOpen, setIsCompModalOpen] = useState(false);
  const [editingComp, setEditingComp] = useState<Competition | null>(null);

  // Checkbox selection state
  const [selectedPersonIds, setSelectedPersonIds] = useState<string[]>([]);
  const [selectedCompIds, setSelectedCompIds] = useState<string[]>([]);

  // In-app Confirmation Dialog state (replaces window.confirm for 100% reliable execution in iframes)
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmButtonText?: string;
    onConfirm: () => Promise<void> | void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    confirmButtonText: 'Aýyrmak',
    onConfirm: () => {},
  });

  // Institutional Official PDF Achievement Report modal state
  const [isInstitutionalPdfModalOpen, setIsInstitutionalPdfModalOpen] = useState(false);

  // Main Hero Image state (stored in SQLite3 `app_settings` table)
  const [currentHeroImage, setCurrentHeroImage] = useState<string>(mainHeroImage || '');
  const [heroImagePreview, setHeroImagePreview] = useState<string>('');
  const [newHeroImageInput, setNewHeroImageInput] = useState<string>('');
  const [isSavingHeroImage, setIsSavingHeroImage] = useState(false);
  const heroImageFileRef = useRef<HTMLInputElement>(null);

  // Sync current hero image from prop or direct SQLite3 read
  useEffect(() => {
    if (mainHeroImage) {
      setCurrentHeroImage(mainHeroImage);
    } else {
      getMainHeroImage().then((img) => {
        if (img) setCurrentHeroImage(img);
      });
    }
  }, [mainHeroImage]);

  // System PNG Logo state (stored in SQLite3 `app_settings` table as `system_logo_url`)
  const [currentSystemLogo, setCurrentSystemLogo] = useState<string>('');
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const logoFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    const syncLogo = () => {
      getSystemLogo().then((url) => {
        if (active) setCurrentSystemLogo(url || '');
      });
    };
    syncLogo();
    window.addEventListener('goreldeli-settings-updated', syncLogo);
    return () => {
      active = false;
      window.removeEventListener('goreldeli-settings-updated', syncLogo);
    };
  }, []);

  // Compute effective student and supervisor achievement ranks for official reporting
  const effectiveStudents: LeaderboardStudent[] = useMemo(() => {
    if (studentsLeaderboard && studentsLeaderboard.length > 0) return studentsLeaderboard;
    return people
      .filter((p) => p.type === 'talyp' || p.type === 'gutaran')
      .sort((a, b) => b.points - a.points)
      .map((s, idx) => ({
        rank: idx + 1,
        id: s.id,
        type: s.type,
        fullName: `${s.lastName} ${s.firstName} ${s.fatherName || ''}`.trim(),
        groupName: s.groupName,
        course: s.course,
        graduationYear: s.graduationYear,
        graduationAcademicYear: s.graduationAcademicYear,
        faculty: s.faculty,
        photoUrl: s.photoUrl,
        goldCount: s.goldMedals,
        silverCount: s.silverMedals,
        bronzeCount: s.bronzeMedals,
        totalCompetitions: s.totalAwards,
        points: s.points,
        highestAward: s.goldMedals > 0 ? 'Altyn medal' : s.silverMedals > 0 ? 'Kümüş medal' : 'Bürünç medal',
      }));
  }, [people, studentsLeaderboard]);

  const effectiveSupervisors: LeaderboardSupervisor[] = useMemo(() => {
    if (supervisorsLeaderboard && supervisorsLeaderboard.length > 0) return supervisorsLeaderboard;
    return people
      .filter((p) => p.type === 'mugallym')
      .sort((a, b) => b.points - a.points)
      .map((sup, idx) => ({
        rank: idx + 1,
        id: sup.id,
        fullName: `${sup.lastName} ${sup.firstName} ${sup.fatherName || ''}`.trim(),
        academicTitle: sup.academicTitle,
        department: sup.groupName || sup.faculty,
        photoUrl: sup.photoUrl,
        mentoredStudentsCount: sup.totalAwards,
        goldCount: sup.goldMedals,
        silverCount: sup.silverMedals,
        bronzeCount: sup.bronzeMedals,
        points: sup.points,
      }));
  }, [people, supervisorsLeaderboard]);

  // File input ref for SQLite import
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showNotify = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  // Handle local image file selection for the main hero image (immediately uploaded & persisted)
  const handleHeroImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsSavingHeroImage(true);
    try {
      const res = await uploadStaticFile(file, 'hero');
      const targetUrl = res.url || `/uploads/${res.file?.filename}`;
      await setMainHeroImage(targetUrl);
      setCurrentHeroImage(targetUrl);
      setHeroImagePreview('');
      setNewHeroImageInput('');
      await onRefreshData();
      showNotify(`«${file.name}» baş sahypanyň esasy suraty hökmünde üstünlikli çalşyryldy we ýatda saklanyldy!`);
    } catch (err: any) {
      console.warn('Serwere ýüklemekde bökdençlik, faýl göni okalýar:', err);
      const reader = new FileReader();
      reader.onload = async () => {
        const result = reader.result as string;
        setHeroImagePreview(result);
        setNewHeroImageInput('');
        try {
          await setMainHeroImage(result);
          setCurrentHeroImage(result);
          setHeroImagePreview('');
          await onRefreshData();
          showNotify('Baş sahypanyň esasy suraty SQLite binýadyna ýazyldy we täzelendi!');
        } catch {
          showNotify('Suraty tassyklamak üçin aşakdaky «Suraty Ýazdyr» düwmesine basyň.');
        }
      };
      reader.readAsDataURL(file);
    } finally {
      setIsSavingHeroImage(false);
      if (heroImageFileRef.current) heroImageFileRef.current.value = '';
    }
  };

  // Handle saving the selected hero image into SQLite3 `app_settings`
  const handleSaveHeroImage = async () => {
    const target = heroImagePreview || newHeroImageInput.trim();
    if (!target) {
      showNotify('Ilki bilen surat saýlaň ýa-da URL salgysyny ýazyň.');
      return;
    }
    setIsSavingHeroImage(true);
    try {
      await setMainHeroImage(target);
      setCurrentHeroImage(target);
      setHeroImagePreview('');
      setNewHeroImageInput('');
      await onRefreshData();
      showNotify('Baş sahypanyň esasy suraty SQLite3 binýadyna üstünlikli ýazyldy!');
    } catch (err: any) {
      showNotify(`Ýalňyşlyk: ${err?.message || 'Ýatda saklap bolmady'}`);
    } finally {
      setIsSavingHeroImage(false);
    }
  };

  // Handle resetting hero image to institutional default
  const handleResetHeroImage = () => {
    setConfirmDialog({
      isOpen: true,
      title: 'Baş Suraty Asyl Nusga Gaýtarmak',
      message: 'Baş sahypanyň esasy dabaraly suratyny başlangyç nusgasyna dikeltmek isleýärsiňizmi?',
      confirmButtonText: 'Başlangyja Gaýtar',
      onConfirm: async () => {
        await resetMainHeroImage();
        const def = await getMainHeroImage();
        setCurrentHeroImage(def);
        setHeroImagePreview('');
        setNewHeroImageInput('');
        await onRefreshData();
        showNotify('Esasy dabaraly surat başlangyç nusga dikeldildi.');
      },
    });
  };

  // Handle strict PNG file upload for System Logo
  const handleLogoPngFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isPngMime = file.type === 'image/png';
    const isPngExt = file.name.toLowerCase().endsWith('.png');
    if (!isPngMime && !isPngExt) {
      showNotify('Ýalňyşlyk: Ulgam logosy hökmünde diňe hakyky .png faýl saýlamaly!');
      if (logoFileRef.current) logoFileRef.current.value = '';
      return;
    }

    setIsUploadingLogo(true);
    try {
      const res = await uploadStaticFile(file, 'logo');
      const targetUrl = res.url || `/uploads/${res.file?.filename}`;
      if (!targetUrl) {
        throw new Error('Serwerden logo salgysy alynmady.');
      }
      await setSystemLogo(targetUrl);
      setCurrentSystemLogo(targetUrl);
      await onRefreshData();
      showNotify(`«${file.name}» ulgamyň täze PNG logosy hökmünde üstünlikli bellendi!`);
    } catch (err: any) {
      showNotify(`PNG logo ýüklenende ýalňyşlyk: ${err?.message || 'Faýly tassyklap bolmady'}`);
    } finally {
      setIsUploadingLogo(false);
      if (logoFileRef.current) logoFileRef.current.value = '';
    }
  };

  const handleResetSystemLogo = () => {
    setConfirmDialog({
      isOpen: true,
      title: 'Asyl PNG Logony Dikeltmek',
      message: 'Ulgamyň ýörite ýüklenen logosyny aýryp, başlangyç resmi PNG logony dikeltmek isleýärsiňizmi?',
      confirmButtonText: 'Asyl PNG Logony Dikelt',
      onConfirm: async () => {
        await resetSystemLogo();
        setCurrentSystemLogo(DEFAULT_SYSTEM_LOGO_URL);
        await onRefreshData();
        showNotify('Ulgamyň asyl PNG logosy üstünlikli dikeldildi.');
      },
    });
  };

  // Direct export of complete institutional achievement report in official PDF format (TNR 14/16pt)
  const handleDownloadInstitutionalPdf = async () => {
    await downloadArchivalPdfFile({
      students: effectiveStudents,
      supervisors: effectiveSupervisors,
      competitions,
    });
    showNotify('Resmi ýyllyk hasabat PDF resminamasy (TNR 14/16pt) taýýarlanyldy we ýüklendi!');
  };

  // Export complete student, alumni, and supervisor database to UTF-8 BOM CSV
  const handleExportPeopleCsv = (targetPeople?: Person[]) => {
    const sourcePeople = targetPeople && targetPeople.length > 0 ? targetPeople : people;
    if (sourcePeople.length === 0) {
      showNotify('Eksport etmek üçin maglumat binýadynda talyp ýa-da mugallym tapylmady.');
      return;
    }
    const stats = exportPeopleDatabaseToCsv({
      people: sourcePeople,
      competitions,
      fileNamePrefix: targetPeople ? 'Goreldeli_Saylanan_Sahslar' : 'Goreldeli_Talyplar_Mugallymlar_Baza',
    });
    showNotify(
      `CSV faýly ýüklendi (${stats.totalCount} ýazgy: ${stats.studentCount} talyp, ${stats.alumniCount} uçurym, ${stats.supervisorCount} mugallym, ${stats.researcherCount} ylmy işgär).`
    );
  };

  // Export complete student and supervisor list in Official Times New Roman 14/16pt PDF format
  const handleDownloadPeopleReportPdf = async () => {
    if (people.length === 0) {
      showNotify('Resmi PDF hasabat üçin maglumat tapylmady.');
      return;
    }
    await downloadPeoplePdfFile({
      people,
      filterSummary: 'Ähli talyplar, uçurymlar we ýolbaşçy mugallymlar (Doly baza)',
      reportTitle: 'TALYPLARYŇ WE ÝOLBAŞÇY MUGALLYMLARYŇ DOLY RESMI SANAWY',
    });
    showNotify('Talyplaryň we mugallymlaryň resmi PDF sanawy (TNR 14/16pt) ýüklendi!');
  };

  // Dedicated Academic Year Performance Report State
  const [selectedAcademicYear, setSelectedAcademicYear] = useState<string>('2025-2026');
  const [isAcademicYearPdfModalOpen, setIsAcademicYearPdfModalOpen] = useState(false);

  // Helper to determine academic year for competition dates (Sept 1 to Aug 31)
  const getAcademicYearFromDate = (dateStr: string): string => {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return '2025-2026';
      const year = d.getFullYear();
      const month = d.getMonth() + 1; // 1-12
      return month >= 9 ? `${year}-${year + 1}` : `${year - 1}-${year}`;
    } catch {
      return '2025-2026';
    }
  };

  // Competitions filtered by selected academic year
  const academicYearCompetitions = useMemo(() => {
    if (selectedAcademicYear === 'all') return competitions;
    return competitions.filter((c) => getAcademicYearFromDate(c.date) === selectedAcademicYear);
  }, [competitions, selectedAcademicYear]);

  // Students achievements for the selected academic year (Strictly medal-based, no scores)
  const academicYearStudents: LeaderboardStudent[] = useMemo(() => {
    const studentMap = new Map<
      string,
      { gold: number; silver: number; bronze: number; total: number; highest: string }
    >();

    academicYearCompetitions.forEach((c) => {
      (c.participants || []).forEach((p) => {
        const cur = studentMap.get(p.studentId) || {
          gold: 0,
          silver: 0,
          bronze: 0,
          total: 0,
          highest: p.award,
        };
        cur.total += 1;
        if (p.award.includes('Altyn') || p.award === 'I orun (Altyn)' || p.award === 'Gran-Pri') {
          cur.gold += 1;
        } else if (p.award.includes('Kümüş') || p.award === 'II orun (Kümüş)') {
          cur.silver += 1;
        } else if (p.award.includes('Bürünç') || p.award === 'III orun (Bürünç)') {
          cur.bronze += 1;
        }
        studentMap.set(p.studentId, cur);
      });
    });

    return people
      .filter((p) => (p.type === 'talyp' || p.type === 'gutaran') && studentMap.has(p.id))
      .map((s, idx) => {
        const stats = studentMap.get(s.id)!;
        return {
          rank: idx + 1,
          id: s.id,
          type: s.type,
          fullName: `${s.lastName} ${s.firstName} ${s.fatherName || ''}`.trim(),
          groupName: s.groupName,
          course: s.course,
          graduationYear: s.graduationYear,
          graduationAcademicYear: s.graduationAcademicYear,
          faculty: s.faculty,
          photoUrl: s.photoUrl,
          goldCount: stats.gold,
          silverCount: stats.silver,
          bronzeCount: stats.bronze,
          totalCompetitions: stats.total,
          points: 0,
          highestAward:
            stats.gold > 0
              ? 'Altyn medal'
              : stats.silver > 0
              ? 'Kümüş medal'
              : stats.bronze > 0
              ? 'Bürünç medal'
              : 'Sylagly',
        };
      })
      .sort((a, b) => b.goldCount - a.goldCount || b.silverCount - a.silverCount || b.bronzeCount - a.bronzeCount);
  }, [academicYearCompetitions, people]);

  // Supervisors achievements for the selected academic year
  const academicYearSupervisors: LeaderboardSupervisor[] = useMemo(() => {
    const supervisorMap = new Map<
      string,
      { gold: number; silver: number; bronze: number; total: number }
    >();

    academicYearCompetitions.forEach((c) => {
      const supId = c.supervisorId;
      if (supId) {
        const cur = supervisorMap.get(supId) || { gold: 0, silver: 0, bronze: 0, total: 0 };
        cur.total += 1;
        if (c.mainAward?.includes('Altyn') || c.mainAward === 'I orun (Altyn)' || c.mainAward === 'Gran-Pri') {
          cur.gold += 1;
        } else if (c.mainAward?.includes('Kümüş') || c.mainAward === 'II orun (Kümüş)') {
          cur.silver += 1;
        } else if (c.mainAward?.includes('Bürünç') || c.mainAward === 'III orun (Bürünç)') {
          cur.bronze += 1;
        }
        supervisorMap.set(supId, cur);
      }
    });

    return people
      .filter((p) => p.type === 'mugallym' && supervisorMap.has(p.id))
      .map((sup, idx) => {
        const stats = supervisorMap.get(sup.id)!;
        return {
          rank: idx + 1,
          id: sup.id,
          fullName: `${sup.lastName} ${sup.firstName} ${sup.fatherName || ''}`.trim(),
          academicTitle: sup.academicTitle,
          department: sup.groupName || sup.faculty,
          photoUrl: sup.photoUrl,
          mentoredStudentsCount: stats.total,
          goldCount: stats.gold,
          silverCount: stats.silver,
          bronzeCount: stats.bronze,
          points: 0,
        };
      })
      .sort((a, b) => b.goldCount - a.goldCount || b.silverCount - a.silverCount || b.bronzeCount - a.bronzeCount);
  }, [academicYearCompetitions, people]);

  // Direct export of selected Academic Year performance report in official PDF
  const handleDownloadAcademicYearPdf = () => {
    const label = selectedAcademicYear === 'all' ? 'Ähli Okuw Ýyllary' : `${selectedAcademicYear} okuw ýyly`;
    const scopedWorks =
      selectedAcademicYear === 'all'
        ? studentWorks
        : studentWorks.filter((w) => (w.academicYear || '').trim() === selectedAcademicYear);
    const scopedExemplary =
      selectedAcademicYear === 'all'
        ? exemplaryContests
        : exemplaryContests.filter((ec) => (ec.academicYear || '').trim() === selectedAcademicYear);
    const scopedResearchers = people.filter(
      (p) =>
        p.type === 'isgar' ||
        (p.type !== 'talyp' &&
          (p.isResearcher || Boolean(p.scientificDegree?.trim()) || Boolean(p.researchTopic?.trim())))
    );

    downloadArchivalPdfFile({
      students: academicYearStudents,
      supervisors: academicYearSupervisors,
      competitions: academicYearCompetitions,
      researchers: scopedResearchers,
      studentWorks: scopedWorks,
      exemplaryContests: scopedExemplary,
      academicYear: selectedAcademicYear === 'all' ? undefined : `${selectedAcademicYear} okuw ýyly`,
      reportTitle: `TÜRKMENISTANYŇ ÝOKARY OKUW MEKDEBINIŇ ${label.toUpperCase()} BOÝUNÇA ÝYLLYK INSTITUSIONAL HASABATY`,
    });
    showNotify(`${label} boýunça Resmi PDF hasabaty ýüklendi!`);
  };

  // Static Files management state (stored persistently in ./uploads and SQLite static_files table)
  const [staticFilesList, setStaticFilesList] = useState<StaticFileRecord[]>([]);
  const [isLoadingStaticFiles, setIsLoadingStaticFiles] = useState(false);
  const [isUploadingStaticFile, setIsUploadingStaticFile] = useState(false);
  const [isUploadingMediaVideo, setIsUploadingMediaVideo] = useState(false);
  const [staticFileCategory, setStaticFileCategory] = useState<string>('general');
  const staticFileInputRef = useRef<HTMLInputElement>(null);

  const refreshStaticFiles = async () => {
    setIsLoadingStaticFiles(true);
    try {
      const list = await getStaticFiles();
      setStaticFilesList(list);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingStaticFiles(false);
    }
  };

  useEffect(() => {
    if (activeAdminTab === 'static-files') {
      refreshStaticFiles();
    }
  }, [activeAdminTab]);

  const handleUploadNewStaticFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = validateUploadFile(file, [], 50);
    if (!validation.valid) {
      showNotify(`Ýalňyşlyk: ${validation.error || 'Faýl kabul edilmedi'}`);
      if (staticFileInputRef.current) staticFileInputRef.current.value = '';
      return;
    }
    setIsUploadingStaticFile(true);
    try {
      const res = await uploadStaticFile(file, staticFileCategory);
      showNotify(`«${file.name}» faýly SQLite binýadyna we serwere üstünlikli ýüklenildi!`);
      await refreshStaticFiles();

      // If category is 'hero', also immediately apply it as main hero image!
      if (staticFileCategory === 'hero') {
        const targetUrl = res.url || `/uploads/${res.file?.filename}`;
        await setMainHeroImage(targetUrl);
        setCurrentHeroImage(targetUrl);
        await onRefreshData();
        showNotify(`«${file.name}» baş sahypanyň esasy suraty hökmünde bellendi we täzelendi!`);
      }
    } catch (err: any) {
      showNotify(`Ýalňyşlyk: ${err.message || 'Faýly ýükläp bolmady'}`);
    } finally {
      setIsUploadingStaticFile(false);
      if (staticFileInputRef.current) staticFileInputRef.current.value = '';
    }
  };

  const handleDeleteStaticFileRecord = (file: StaticFileRecord) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Statiki Faýly Aýyrmak',
      message: `«${file.original_name}» (${(file.size_bytes / 1024).toFixed(1)} KB) faýlyny SQLite maglumat binýadyndan hemişelik aýyrmak isleýärsiňizmi?`,
      confirmButtonText: 'Aýyr',
      onConfirm: async () => {
        await deleteStaticFile(file.id);
        await refreshStaticFiles();
        showNotify(`«${file.original_name}» faýly serwerden aýryldy.`);
      },
    });
  };

  // Notification handlers (persisted in SQLite via /api/notifications)
  const handleCreateNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifTitle.trim() || !notifMessage.trim()) {
      showNotify('Bildirişiň adyny we mazmunyny dolduryň.');
      return;
    }

    const linkedComp = competitions.find((c) => c.id === notifCompId);

    try {
      await createCustomNotification({
        title: notifTitle.trim(),
        message: notifMessage.trim(),
        type: notifType,
        targetRole: notifTargetRole,
        priority: notifPriority,
        competitionId: linkedComp ? linkedComp.id : undefined,
        competitionTitle: linkedComp ? linkedComp.title : undefined,
        imageUrl: notifImageUrl.trim() || undefined,
      });

      setNotifTitle('');
      setNotifMessage('');
      setNotifImageUrl('');
      setNotifTargetRole('all');
      setNotifType('announcement');
      setNotifPriority('normal');
      setNotifCompId('');
      setIsCreatingNotif(false);

      showNotify('Täze bildiriş üstünlikli çap edildi we SQLite binýadyna ýazyldy!');
    } catch (err: any) {
      showNotify(`Bildiriş çap edilmedi: ${err?.message || 'Serwer ýalňyşlygy'}`);
    }
  };

  const handleDeleteNotif = (id: string, title: string) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Bildirişi Aýyrmak',
      message: `«${title}» bildirişini maglumat binýadyndan aýyrmak isleýärsiňizmi?`,
      confirmButtonText: 'Aýyr',
      onConfirm: async () => {
        try {
          await deleteNotification(id);
          showNotify('Bildiriş aýryldy.');
        } catch (err: any) {
          showNotify(`Bildiriş aýrylmady: ${err?.message || 'Ýalňyşlyk'}`);
        }
      },
    });
  };

  const handleToggleReadNotif = async (id: string, currentRead: boolean) => {
    try {
      await markNotificationAsRead(id, !currentRead);
    } catch (err: any) {
      showNotify(`Ýagdaý üýtgedilmedi: ${err?.message || 'Ýalňyşlyk'}`);
    }
  };

  const handleMarkAllNotifsRead = async () => {
    try {
      await markAllNotificationsAsRead();
      showNotify('Ähli bildirişler okalan diýlip bellendi.');
    } catch (err: any) {
      showNotify(`Bildirişleri belläp bolmady: ${err?.message || 'Ýalňyşlyk'}`);
    }
  };

  const applyNotifTemplate = (templateKey: 'olympiad' | 'award' | 'ranking' | 'project') => {
    setIsCreatingNotif(true);
    if (templateKey === 'olympiad') {
      setNotifTitle('Döwlet we Halkara Olimpiadalaryna Hasaba Alyş Başlandy');
      setNotifMessage(
        'Hormatly talyplar we mugallymlar! Halkara we döwlet derejesindäki olimpiadalara gatnaşjak talyplaryň sanawyny tassyklamak we taýýarlyk okuwlaryna başlamak üçin degişli kafedralara ýüz tutmagyňyzy haýyş edýäris.'
      );
      setNotifType('competition_added');
      setNotifTargetRole('all');
      setNotifPriority('high');
    } else if (templateKey === 'award') {
      setNotifTitle('Ýeňijileri Sylaglamak we Hormat Hatlaryny Gowşurmak Dabarasy');
      setNotifMessage(
        'Bäsleşiklerde üstünlikli çykyş edip, altyn, kümüş we bürünç medallara mynasyp bolan zehinli talyplary we olaryň ýolbaşçy mugallymlaryny sylaglamak dabarasy ýokary okuw mekdebiniň mejlisler zalynda dabaraly ýagdaýda geçiriler.'
      );
      setNotifType('award_ceremony');
      setNotifTargetRole('all');
      setNotifPriority('high');
    } else if (templateKey === 'ranking') {
      setNotifTitle('Fakultetleriň we Mugallymlaryň Jemleýji Reýting Sanawy Täzelendi');
      setNotifMessage(
        'Iň soňky ylmy bäsleşikleriň we olimpiadalaryň netijeleri boýunça ýolbaşçy mugallymlaryň hem-de talyplaryň gazanan ballary täzelendi. Hasabaty Reýting bölüminde görüp bilersiňiz.'
      );
      setNotifType('ranking_update');
      setNotifTargetRole('mugallym');
      setNotifPriority('normal');
    } else if (templateKey === 'project') {
      setNotifTitle('«Sanly Innowasiýalar» Talyplaryň Ylmy Taslamalar Bäsleşigi');
      setNotifMessage(
        'Robototehnika, kiberfiziki ulgamlar we maglumat howpsuzlygy ugurlary boýunça innowasion taslamalary taýýarlaýan talyplar üçin bäsleşik yglan edilýär. Taslamalary tabşyrmagyň soňky möhletine çenli arzalaryňyzy ugradyň.'
      );
      setNotifType('announcement');
      setNotifTargetRole('talyp');
      setNotifPriority('normal');
    }
  };

  // Media Tab Video Handlers
  const handleAddMediaVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVideoTitle.trim() || !newVideoUrl.trim()) {
      showNotify('Wideo adyny we salgysyny giriziň.');
      return;
    }

    const validation = validateVideoSource(newVideoUrl);
    if (!validation.isValid) {
      showNotify(validation.error || 'Wideo salgysy nädogry!');
      return;
    }

    const targetComp = competitions.find((c) => c.id === newVideoCompId) || competitions[0];
    if (!targetComp) {
      showNotify('Bäsleşik tapylmady.');
      return;
    }

    const newVid: MemorialVideo = {
      id: `vid-${Date.now()}`,
      title: newVideoTitle.trim(),
      url: validation.normalizedUrl,
      thumbnailUrl: newVideoThumb.trim() || validation.autoThumbnailUrl || undefined,
      duration: newVideoDuration.trim() || '05:30',
      description: newVideoDesc.trim() || undefined,
      date: new Date().toISOString().split('T')[0],
      competitionTitle: targetComp.title,
    };

    const updatedComp: Competition = {
      ...targetComp,
      mediaVideos: [...(targetComp.mediaVideos || []), newVid],
    };

    await saveCompetition(updatedComp);
    await onRefreshData();

    setNewVideoTitle('');
    setNewVideoUrl('');
    setNewVideoDuration('05:30');
    setNewVideoDesc('');
    setNewVideoThumb('');
    setIsAddingVideo(false);

    showNotify(`«${newVid.title}» wideosy «${targetComp.title}» bäsleşigine üstünlikli goşuldy!`);
  };

  const handleDeleteMediaVideo = (compId: string, vidId?: string) => {
    if (!vidId) return;
    const targetComp = competitions.find((c) => c.id === compId);
    if (!targetComp) return;

    setConfirmDialog({
      isOpen: true,
      title: 'Wideony Aýyrmak',
      message: 'Bu wideony galereýadan aýyrmak isleýärsiňizmi?',
      confirmButtonText: 'Aýyr',
      onConfirm: async () => {
        const updatedComp: Competition = {
          ...targetComp,
          mediaVideos: (targetComp.mediaVideos || []).filter((v) => v.id !== vidId),
        };
        await saveCompetition(updatedComp);
        await onRefreshData();
        showNotify('Wideo üstünlikli aýryldy.');
      },
    });
  };

  const handleAddMediaPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhotoCompId || !newPhotoUrl.trim()) {
      showNotify('Bäsleşigi saýlaň we surat salgysyny ýa-da faýlyny giriziň.');
      return;
    }
    const targetComp = competitions.find((c) => c.id === newPhotoCompId);
    if (!targetComp) return;

    const updatedComp: Competition = {
      ...targetComp,
      mediaPhotos: [...(targetComp.mediaPhotos || []), newPhotoUrl.trim()],
    };

    await saveCompetition(updatedComp);
    await onRefreshData();

    setNewPhotoUrl('');
    setIsAddingPhoto(false);
    showNotify(`Surat «${targetComp.title}» bäsleşigine üstünlikli goşuldy!`);
  };

  const handleDeleteMediaPhoto = (compId: string, photoIndex: number) => {
    const targetComp = competitions.find((c) => c.id === compId);
    if (!targetComp) return;

    setConfirmDialog({
      isOpen: true,
      title: 'Suraty Aýyrmak',
      message: 'Bu suraty galereýadan aýyrmak isleýärsiňizmi?',
      confirmButtonText: 'Aýyr',
      onConfirm: async () => {
        const photos = [...(targetComp.mediaPhotos || [])];
        photos.splice(photoIndex, 1);
        const updatedComp: Competition = {
          ...targetComp,
          mediaPhotos: photos,
        };
        await saveCompetition(updatedComp);
        await onRefreshData();
        showNotify('Surat üstünlikli aýryldy.');
      },
    });
  };

  // Toggle select individual person
  const handleToggleSelectPerson = (id: string) => {
    setSelectedPersonIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Toggle select all people
  const handleToggleSelectAllPeople = () => {
    if (selectedPersonIds.length === people.length) {
      setSelectedPersonIds([]);
    } else {
      setSelectedPersonIds(people.map((p) => p.id));
    }
  };

  // Bulk delete selected people
  const handleBulkDeletePeople = () => {
    if (selectedPersonIds.length === 0) return;
    const count = selectedPersonIds.length;
    setConfirmDialog({
      isOpen: true,
      title: 'Saýlanan Şahslary Aýyrmak',
      message: `Saýlanan ${count} sany şahsy maglumat binýadyndan hemişelik aýyrmak isleýärsiňizmi?`,
      confirmButtonText: `Aýyr (${count})`,
      onConfirm: async () => {
        for (const id of selectedPersonIds) {
          await deletePerson(id);
        }
        setSelectedPersonIds([]);
        await onRefreshData();
        showNotify(`Saýlanan ${count} sany şahs üstünlikli aýryldy.`);
      },
    });
  };

  // Toggle select individual competition
  const handleToggleSelectComp = (id: string) => {
    setSelectedCompIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Toggle select all competitions
  const handleToggleSelectAllComps = () => {
    if (selectedCompIds.length === competitions.length) {
      setSelectedCompIds([]);
    } else {
      setSelectedCompIds(competitions.map((c) => c.id));
    }
  };

  // Bulk delete selected competitions
  const handleBulkDeleteComps = () => {
    if (selectedCompIds.length === 0) return;
    const count = selectedCompIds.length;
    setConfirmDialog({
      isOpen: true,
      title: 'Saýlanan Bäsleşikleri Aýyrmak',
      message: `Saýlanan ${count} sany bäsleşigi maglumat binýadyndan hemişelik aýyrmak isleýärsiňizmi?`,
      confirmButtonText: `Aýyr (${count})`,
      onConfirm: async () => {
        for (const id of selectedCompIds) {
          await deleteCompetition(id);
        }
        setSelectedCompIds([]);
        await onRefreshData();
        showNotify(`Saýlanan ${count} sany bäsleşik üstünlikli aýryldy.`);
      },
    });
  };

  // Export .sqlite binary file
  const handleDownloadSqlite = async () => {
    try {
      const blob = await exportSqliteBinaryFile();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `goreldeli_baza_${new Date().toISOString().split('T')[0]}.sqlite`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showNotify('SQLite3 maglumat binýady faýly (.sqlite) üstünlikli ýüklendi!');
    } catch (err: any) {
      showNotify(`Ýalňyşlyk: ${err?.message || 'Eksport edip bolmady'}`);
    }
  };

  // Import .sqlite binary file
  const handleUploadSqlite = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      await importSqliteBinaryFile(file);
      await onRefreshData();
      showNotify(`«${file.name}» SQLite faýlyndan maglumatlar üstünlikli dikeldildi!`);
    } catch (err: any) {
      showNotify(`SQLite faýly ýüklenende ýalňyşlyk: ${err?.message || 'Dikeldip bolmady'}`);
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  // Reset to sample data
  const handleResetData = () => {
    setConfirmDialog({
      isOpen: true,
      title: 'Maglumat Binýadyny Gaýtadan Dikeltmek',
      message: 'Hakykatdan hem maglumat binýadyny başlangyç nusga gaýtarmak isleýärsiňizmi? Ähli maglumatlar asyl nusga dikeldiler.',
      confirmButtonText: 'Başlangyja Gaýtar',
      onConfirm: async () => {
        await resetDatabaseToDefault();
        await onRefreshData();
        showNotify('Maglumat binýady başlangyç nusga dikeldildi.');
      },
    });
  };

  // Handle Delete Person
  const handleDeletePerson = (id: string, name: string) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Şahsy Aýyrmak',
      message: `«${name}» atly şahsy maglumat binýadyndan aýyrmak isleýärsiňizmi?`,
      confirmButtonText: 'Aýyr',
      onConfirm: async () => {
        await deletePerson(id);
        await onRefreshData();
        showNotify('Şahs üstünlikli aýryldy.');
      },
    });
  };

  // Handle Delete Competition
  const handleDeleteComp = (id: string, title: string) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Bäsleşigi Aýyrmak',
      message: `«${title}» bäsleşigini maglumat binýadyndan aýyrmak isleýärsiňizmi?`,
      confirmButtonText: 'Aýyr',
      onConfirm: async () => {
        await deleteCompetition(id);
        await onRefreshData();
        showNotify('Bäsleşik üstünlikli aýryldy.');
      },
    });
  };

  // Handle Add / Edit Category
  const handleAddOrUpdateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const cat: Category = {
      id: editingCat ? editingCat.id : `cat-${Date.now()}`,
      name: newCatName.trim(),
      description: newCatDesc.trim() || undefined,
    };
    await onSaveCategory(cat);
    setNewCatName('');
    setNewCatDesc('');
    setEditingCat(null);
    showNotify(editingCat ? `«${cat.name}» kategoriýasy täzelendi!` : `«${cat.name}» kategoriýasy goşuldy!`);
  };

  const handleStartEditCategory = (cat: Category) => {
    setEditingCat(cat);
    setNewCatName(cat.name);
    setNewCatDesc(cat.description || '');
  };

  const handleCancelEditCategory = () => {
    setEditingCat(null);
    setNewCatName('');
    setNewCatDesc('');
  };

  // Handle Add/Edit Faculty
  const handleAddOrUpdateFaculty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFacName.trim()) return;
    const fac: Faculty = {
      id: editingFac ? editingFac.id : `fac-${Date.now()}`,
      name: newFacName.trim(),
      shortCode: newFacCode.trim() || undefined,
      description: newFacDesc.trim() || undefined,
    };
    await onSaveFaculty(fac);
    setNewFacName('');
    setNewFacCode('');
    setNewFacDesc('');
    setEditingFac(null);
    showNotify(editingFac ? `«${fac.name}» fakulteti täzelendi!` : `«${fac.name}» fakulteti üstünlikli goşuldy!`);
  };

  const handleStartEditFaculty = (fac: Faculty) => {
    setEditingFac(fac);
    setNewFacName(fac.name);
    setNewFacCode(fac.shortCode || '');
    setNewFacDesc(fac.description || '');
  };

  const handleCancelEditFaculty = () => {
    setEditingFac(null);
    setNewFacName('');
    setNewFacCode('');
    setNewFacDesc('');
  };

  const handleDeleteFac = (id: string, name: string) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Fakulteti Aýyrmak',
      message: `«${name}» fakultetini maglumat binýadyndan aýyrmak isleýärsiňizmi?`,
      confirmButtonText: 'Aýyr',
      onConfirm: async () => {
        await onDeleteFaculty(id);
        showNotify(`«${name}» fakulteti aýryldy.`);
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Notification Toast */}
      {notification && (
        <div className="p-3 bg-emerald-600 text-white text-xs font-semibold rounded-lg shadow-md flex items-center justify-between animate-fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4" />
            <span>{notification}</span>
          </div>
          <button onClick={() => setNotification(null)}>✕</button>
        </div>
      )}

      {/* Admin Header & Backup Toolbar */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>Maglumatlary Dolandyryş Binýady</span>
              <span className="inline-flex items-center gap-1 ml-2 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 text-[10px] font-bold">
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                Baş Administrator
              </span>
            </div>
            <h2 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100 font-display mt-1">
              Admin Dolandyryş Paneli
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Talyplary, uçurymlary, mugallymlary, ylmy işgärleri, diplom/ýyllyk işlerini we bäsleşikleri dolandyrmak
            </p>
          </div>

          {/* Backup & Actions */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Institutional Official PDF Achievement Report */}
            <button
              onClick={() => setIsInstitutionalPdfModalOpen(true)}
              className="px-3.5 py-2 text-xs font-bold bg-neutral-900 hover:bg-black text-white dark:bg-neutral-100 dark:hover:bg-white dark:text-neutral-900 rounded-lg transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              title="Ýokary okuw mekdebiniň resmi ýyllyk üstünlikler hasabatyny barlamak we çap etmek"
            >
              <Printer className="w-3.5 h-3.5 text-amber-400 dark:text-amber-600" />
              <span>Resmi Hasabat (PDF Gör)</span>
            </button>

            {/* Direct Download Official PDF */}
            <button
              onClick={handleDownloadInstitutionalPdf}
              className="px-3.5 py-2 text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Resmi hasabat faýlyny TNR 14/16pt şriftde ýüklemek"
            >
              <FileText className="w-3.5 h-3.5 text-emerald-600" />
              <span>PDF Ýükle (TNR 14/16)</span>
            </button>

            {/* Export Complete Student & Supervisor Database to CSV */}
            <button
              onClick={() => handleExportPeopleCsv()}
              className="px-3.5 py-2 text-xs font-semibold bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/60 dark:hover:bg-teal-900 text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-teal-800 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Ähli talyplaryň we ýolbaşçy mugallymlaryň doly maglumat bazasyny CSV görnüşinde ýüklemek"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span>CSV Eksport</span>
            </button>

            {/* Download backup */}
            <button
              onClick={handleDownloadSqlite}
              className="px-3.5 py-2 text-xs font-semibold bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Maglumatlary ätiýaçlyk faýly hökmünde ýüklemek"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" />
              <span>Ätiýaçlyk (.sqlite)</span>
            </button>

            {/* Import backup */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleUploadSqlite}
              accept=".sqlite,.db"
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-3.5 py-2 text-xs font-semibold bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Ätiýaçlyk faýlyndan maglumatlary dikeltmek"
            >
              <Upload className="w-3.5 h-3.5 text-blue-600" />
              <span>Dikelt</span>
            </button>

            {/* Reset Defaults */}
            <button
              onClick={handleResetData}
              className="px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Maglumatlary başlangyç ýagdaýa getirmek"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Täzele</span>
            </button>

            {/* Explicit Logout Button */}
            {onLogout && (
              <button
                onClick={onLogout}
                className="px-3.5 py-2 text-xs font-semibold text-red-600 dark:text-red-400 bg-red-50 hover:bg-red-100 dark:bg-red-950/40 dark:hover:bg-red-900/60 border border-red-200 dark:border-red-900/50 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                title="Admin ulgamyndan çykmak"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Çykmak</span>
              </button>
            )}
          </div>
        </div>

        {/* Admin Alert for Upcoming Competitions within 3 days */}
        {(() => {
          const upcoming = competitions.filter((c) => {
            try {
              const target = new Date(c.date);
              target.setHours(0, 0, 0, 0);
              const now = new Date();
              now.setHours(0, 0, 0, 0);
              const diff = Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
              return diff >= 0 && diff <= 3;
            } catch {
              return false;
            }
          });

          if (upcoming.length === 0) return null;
          return (
            <div className="p-4 bg-gradient-to-r from-amber-500/15 via-rose-500/10 to-amber-500/15 border-2 border-amber-500/40 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-5 h-5 text-rose-600 animate-bounce shrink-0" />
                <div>
                  <h4 className="text-xs font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                    <span>Administrator dykgatyna: Başlamagyna 3 gün galan bäsleşik bar!</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-600 text-white animate-pulse">
                      3 GÜN GALDY
                    </span>
                  </h4>
                  <p className="text-[11px] text-neutral-600 dark:text-neutral-400 mt-0.5">
                    {upcoming.map((u) => `«${u.title}» (${u.date})`).join(', ')}. Gatnaşyjy toparlary we wideo/surat resminamalaryny barlaň.
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setEditingComp(upcoming[0]);
                  setIsCompModalOpen(true);
                }}
                className="px-3.5 py-1.5 text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white rounded-lg shrink-0 transition-colors cursor-pointer shadow-xs"
              >
                Maglumatlary barlamak
              </button>
            </div>
          );
        })()}

        {/* Tab Switcher: People / Competitions / Categories / Faculties / Notifications / Media */}
        <div className="flex items-center gap-2 border-t border-neutral-100 dark:border-neutral-800 pt-4 flex-wrap">
          <button
            onClick={() => setActiveAdminTab('people')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 ${
              activeAdminTab === 'people'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Talyplar & Mugallymlar ({people.length})</span>
          </button>

          <button
            onClick={() => setActiveAdminTab('competitions')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 ${
              activeAdminTab === 'competitions'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200'
            }`}
          >
            <Trophy className="w-4 h-4" />
            <span>Bäsleşikler ({competitions.length})</span>
          </button>

          <button
            onClick={() => setActiveAdminTab('exemplary')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 cursor-pointer ${
              activeAdminTab === 'exemplary'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200'
            }`}
          >
            <Award className="w-4 h-4 text-amber-500" />
            <span>Göreldeli Talyp & Topar ({exemplaryContests.length})</span>
          </button>

          <button
            onClick={() => setActiveAdminTab('student-works')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 cursor-pointer ${
              activeAdminTab === 'student-works'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200'
            }`}
          >
            <BookOpen className="w-4 h-4 text-emerald-500" />
            <span>Diplom & Ýyllyk İşleri ({studentWorks.length})</span>
          </button>

          <button
            onClick={() => setActiveAdminTab('categories')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 ${
              activeAdminTab === 'categories'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200'
            }`}
          >
            <Tag className="w-4 h-4" />
            <span>Kategoriýalar ({categories.length})</span>
          </button>

          <button
            onClick={() => setActiveAdminTab('faculties')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 ${
              activeAdminTab === 'faculties'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200'
            }`}
          >
            <Building className="w-4 h-4" />
            <span>Fakultetler ({faculties.length})</span>
          </button>

          <button
            onClick={() => setActiveAdminTab('notifications')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 ${
              activeAdminTab === 'notifications'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200'
            }`}
          >
            <Bell className="w-4 h-4" />
            <span>Bildirişler ({notificationsList.length})</span>
            {notificationsList.filter((n) => !n.isRead).length > 0 && (
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
            )}
          </button>

          <button
            onClick={() => setActiveAdminTab('media')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 ${
              activeAdminTab === 'media'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200'
            }`}
          >
            <Film className="w-4 h-4" />
            <span>
              Wideolar & Media ({competitions.reduce((acc, c) => acc + (c.mediaVideos?.length || 0), 0)})
            </span>
          </button>

          <button
            onClick={() => setActiveAdminTab('hero-image')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeAdminTab === 'hero-image'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200'
            }`}
          >
            <Image className="w-4 h-4" />
            <span>Baş Surat & Logo (PNG)</span>
          </button>

          <button
            onClick={() => setActiveAdminTab('academic-report')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 cursor-pointer ${
              activeAdminTab === 'academic-report'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200'
            }`}
          >
            <Calendar className="w-4 h-4 text-amber-500" />
            <span>Ýyllyk Hasabat (Akademiki Ýyl)</span>
          </button>

          <button
            onClick={() => setActiveAdminTab('static-files')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 cursor-pointer ${
              activeAdminTab === 'static-files'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200'
            }`}
          >
            <FolderArchive className="w-4 h-4 text-blue-500" />
            <span>Statiki Faýllar (Baza)</span>
          </button>
        </div>
      </div>

      {/* People CRUD Management */}
      {activeAdminTab === 'people' && (
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden shadow-xs space-y-4 p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-base text-neutral-900 dark:text-neutral-100">
                Şahslaryň Sanawy (Talyplar, Uçurymlar, Mugallymlar, Ylmy işgärler)
              </h3>
              <p className="text-xs text-neutral-500">
                Tablisadaky checkbox-lar arkaly şahslary saýlap, köpçülikleýin amallary ýerine ýetirip bilersiňiz ({people.length} şahs)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
              <button
                onClick={() => handleExportPeopleCsv()}
                className="px-3.5 py-2 text-xs font-semibold bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/60 dark:hover:bg-teal-900 text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-teal-800 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                title="Ähli talyplar, uçurymlar we mugallymlar bazasyny Excel/Tablisa (CSV) faýlyna eksport etmek"
              >
                <FileSpreadsheet className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>CSV Eksport (Doly Baza)</span>
              </button>
              <button
                onClick={handleDownloadPeopleReportPdf}
                className="px-3.5 py-2 text-xs font-semibold bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                title="Şahslaryň doly sanawyny resmi Times New Roman 14/16pt PDF hasabaty hökmünde ýüklemek"
              >
                <FileText className="w-4 h-4 text-emerald-600" />
                <span>Resmi PDF (TNR 14/16)</span>
              </button>
              <button
                onClick={() => {
                  setEditingPerson(null);
                  setIsPersonModalOpen(true);
                }}
                className="px-3.5 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              >
                <UserPlus className="w-4 h-4" />
                <span>Täze Şahs Goşmak</span>
              </button>
            </div>
          </div>

          {/* Bulk Selection Action Bar for People */}
          {selectedPersonIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 rounded-xl text-xs animate-fade-in">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span className="font-bold text-emerald-900 dark:text-emerald-200">
                  Saýlanan: {selectedPersonIds.length} sany şahs
                </span>
                <span className="text-neutral-400">|</span>
                <button
                  onClick={() => setSelectedPersonIds([])}
                  className="text-xs text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 underline cursor-pointer"
                >
                  Saýlamany aýyr
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    handleExportPeopleCsv(people.filter((p) => selectedPersonIds.includes(p.id)))
                  }
                  className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                  title="Saýlanan şahslary CSV faýlyna eksport etmek"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Saýlananlary CSV Eksport ({selectedPersonIds.length})</span>
                </button>
                <button
                  onClick={handleBulkDeletePeople}
                  className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                  title="Saýlanan ähli şahslary aýyrmak"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Saýlananlary Aýyrmak ({selectedPersonIds.length})</span>
                </button>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 dark:bg-neutral-800/60 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 font-semibold uppercase">
                <tr>
                  <th className="py-2.5 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={people.length > 0 && selectedPersonIds.length === people.length}
                      onChange={handleToggleSelectAllPeople}
                      className="w-4 h-4 rounded border-neutral-300 dark:border-neutral-700 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                      title="Hemmesini saýla"
                    />
                  </th>
                  <th className="py-2.5 px-3">Suraty</th>
                  <th className="py-2.5 px-3">Ady, Familiýasy</th>
                  <th className="py-2.5 px-3">Statusy</th>
                  <th className="py-2.5 px-3">Kurs / Wezipe / Ýyly</th>
                  <th className="py-2.5 px-3">Fakulteti & ÝOJ</th>
                  <th className="py-2.5 px-3 text-center">Baly</th>
                  <th className="py-2.5 px-3 text-right">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {people.map((p) => {
                  const isSelected = selectedPersonIds.includes(p.id);
                  return (
                    <tr
                      key={p.id}
                      className={`transition-colors ${
                        isSelected
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/30'
                          : 'hover:bg-neutral-50/60 dark:hover:bg-neutral-800/40'
                      }`}
                    >
                      <td className="py-2.5 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelectPerson(p.id)}
                          className="w-4 h-4 rounded border-neutral-300 dark:border-neutral-700 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <img
                          src={p.photoUrl}
                          alt=""
                          className="w-8 h-8 rounded-md object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </td>
                      <td className="py-2.5 px-3 font-bold text-neutral-900 dark:text-neutral-100">
                        <div>{p.lastName} {p.firstName} {p.fatherName || ''}</div>
                        {p.isResearcher && (
                          <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 mt-0.5 flex items-center gap-1">
                            <FlaskConical className="w-3 h-3 shrink-0" />
                            <span>{p.scientificDegree || 'Ylmy işgär'}</span>
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-emerald-700 dark:text-emerald-400">
                        {p.type === 'gutaran'
                          ? 'Uçurym'
                          : p.type === 'talyp'
                          ? 'Talyp'
                          : p.type === 'isgar'
                          ? 'Ylmy işgär'
                          : 'Mugallym'}
                      </td>
                      <td className="py-2.5 px-3 text-neutral-600 dark:text-neutral-300">
                        {p.type === 'gutaran' ? (
                          <div>
                            <div className="font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
                              {p.graduationAcademicYear
                                ? `${p.graduationAcademicYear} okuw ýyly`
                                : `${p.graduationYear || 2023}-nji ýyl uçurymy`}
                            </div>
                            {p.graduationYear && (
                              <div className="text-[10px] text-neutral-400 tabular-nums">
                                Tamamlan ýyly: {p.graduationYear}
                              </div>
                            )}
                          </div>
                        ) : p.type === 'talyp' ? (
                          `${p.course}-nji kurs · ${p.groupName}`
                        ) : p.type === 'isgar' ? (
                          p.scientificDegree || p.academicTitle || p.groupName
                        ) : (
                          p.academicTitle || p.groupName
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-neutral-500 truncate max-w-[200px]">
                        {p.faculty}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-bold text-neutral-800 dark:text-neutral-200">
                        {p.type === 'isgar' ? '—' : p.points}
                      </td>
                      <td className="py-2.5 px-3 text-right space-x-1">
                        <button
                          onClick={() => {
                            setEditingPerson(p);
                            setIsPersonModalOpen(true);
                          }}
                          className="p-1.5 text-neutral-500 hover:text-emerald-600 rounded cursor-pointer"
                          title="Düzetmek"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeletePerson(p.id, `${p.firstName} ${p.lastName}`)}
                          className="p-1.5 text-neutral-500 hover:text-rose-600 rounded cursor-pointer"
                          title="Aýyrmak"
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
        </div>
      )}

      {/* Competitions CRUD Management */}
      {activeAdminTab === 'competitions' && (
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden shadow-xs space-y-4 p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-base text-neutral-900 dark:text-neutral-100">
                Bäsleşikleriň Sanawy
              </h3>
              <p className="text-xs text-neutral-500">
                Tablisadaky checkbox-lar arkaly bäsleşikleri saýlap bilersiňiz ({competitions.length} bäsleşik)
              </p>
            </div>
            <button
              onClick={() => {
                setEditingComp(null);
                setIsCompModalOpen(true);
              }}
              className="px-3.5 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-1.5 transition-colors self-start sm:self-auto cursor-pointer shadow-xs"
            >
              <FolderPlus className="w-4 h-4" />
              <span>Täze Bäsleşik Goşmak</span>
            </button>
          </div>

          {/* Bulk Selection Action Bar for Competitions */}
          {selectedCompIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 rounded-xl text-xs animate-fade-in">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span className="font-bold text-emerald-900 dark:text-emerald-200">
                  Saýlanan: {selectedCompIds.length} sany bäsleşik
                </span>
                <span className="text-neutral-400">|</span>
                <button
                  onClick={() => setSelectedCompIds([])}
                  className="text-xs text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 underline cursor-pointer"
                >
                  Saýlamany aýyr
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleBulkDeleteComps}
                  className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                  title="Saýlanan ähli bäsleşikleri aýyrmak"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Saýlanan Bäsleşikleri Aýyrmak ({selectedCompIds.length})</span>
                </button>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 dark:bg-neutral-800/60 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 font-semibold uppercase">
                <tr>
                  <th className="py-2.5 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={competitions.length > 0 && selectedCompIds.length === competitions.length}
                      onChange={handleToggleSelectAllComps}
                      className="w-4 h-4 rounded border-neutral-300 dark:border-neutral-700 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                      title="Hemmesini saýla"
                    />
                  </th>
                  <th className="py-2.5 px-3">Bäsleşigiň Ady</th>
                  <th className="py-2.5 px-3">Derejesi</th>
                  <th className="py-2.5 px-3">Senesi</th>
                  <th className="py-2.5 px-3">Ýolbaşçy</th>
                  <th className="py-2.5 px-3">Esasy Sylag</th>
                  <th className="py-2.5 px-3 text-center">Gatnaşyjy</th>
                  <th className="py-2.5 px-3 text-center">Ýadygärlik</th>
                  <th className="py-2.5 px-3 text-right">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {competitions.map((c) => {
                  const isSelected = selectedCompIds.includes(c.id);
                  return (
                    <tr
                      key={c.id}
                      className={`transition-colors ${
                        isSelected
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/30'
                          : 'hover:bg-neutral-50/60 dark:hover:bg-neutral-800/40'
                      }`}
                    >
                      <td className="py-2.5 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelectComp(c.id)}
                          className="w-4 h-4 rounded border-neutral-300 dark:border-neutral-700 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                        />
                      </td>
                      <td className="py-2.5 px-3 font-bold text-neutral-900 dark:text-neutral-100 max-w-[240px] truncate">
                        {c.title}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex flex-wrap items-center gap-1">
                          <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                            c.level === 'Döwlet'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : c.level === 'Halkara'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                              : 'bg-neutral-100 text-neutral-800 dark:bg-neutral-800 dark:text-neutral-300'
                          }`}>
                            {c.level}
                          </span>
                          {c.format === 'Toparlaýyn' && (
                            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                              Toparlaýyn
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-neutral-500">{c.date}</td>
                      <td className="py-2.5 px-3 text-neutral-700 dark:text-neutral-300">
                        {c.supervisorName}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-amber-600 dark:text-amber-400">
                        {c.hasOverallAward === false || c.mainAward === 'Umumy orun ýok (Diňe şahsy baýraklar)'
                          ? 'Diňe talyplar'
                          : c.mainAward}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono">
                        {c.participants.length} talyp
                      </td>
                      <td className="py-2.5 px-3 text-center text-[11px] text-neutral-500">
                        {(c.mediaPhotos?.length || 0) > 0 && `📸 ${c.mediaPhotos?.length}`}
                        {(c.mediaVideos?.length || 0) > 0 && ` 🎥`}
                      </td>
                      <td className="py-2.5 px-3 text-right space-x-1">
                        <button
                          onClick={() => {
                            printCompetitionParticipantsPdf({ competition: c, people });
                          }}
                          className="p-1.5 text-neutral-500 hover:text-emerald-600 rounded cursor-pointer"
                          title="Gatnaşyjylary resmi PDF görnüşinde eksport etmek"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            setEditingComp(c);
                            setIsCompModalOpen(true);
                          }}
                          className="p-1.5 text-neutral-500 hover:text-emerald-600 rounded cursor-pointer"
                          title="Düzetmek"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteComp(c.id, c.title)}
                          className="p-1.5 text-neutral-500 hover:text-rose-600 rounded cursor-pointer"
                          title="Aýyrmak"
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
        </div>
      )}

      {/* Categories Management Tab */}
      {activeAdminTab === 'categories' && (
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden shadow-xs space-y-6 p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-base text-neutral-900 dark:text-neutral-100">
                Ýaryş Kategoriýalaryny Dolandyrmak
              </h3>
              <p className="text-xs text-neutral-500">
                Täze bäsleşik ugurlaryny goşuň we bar bolanlary redaktirläň
              </p>
            </div>
            {editingCat && (
              <button
                type="button"
                onClick={handleCancelEditCategory}
                className="text-xs font-semibold text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300 underline self-start sm:self-auto cursor-pointer"
              >
                Düzetmegi ýatyrmak
              </button>
            )}
          </div>

          {/* Add / Edit Category Form */}
          <form onSubmit={handleAddOrUpdateCategory} className="p-4 bg-neutral-50 dark:bg-neutral-800/60 rounded-xl border border-neutral-200 dark:border-neutral-700/60 space-y-3">
            <h4 className="font-semibold text-xs text-neutral-800 dark:text-neutral-200">
              {editingCat ? `«${editingCat.name}» Kategoriýasyny Düzetmek` : 'Täze Kategoriýa Goşmak'}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="sm:col-span-1">
                <label className="block text-neutral-500 mb-1">Kategoriýanyň ady *</label>
                <input
                  type="text"
                  required
                  placeholder="Mysal: Nanotehnologiýa"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="w-full p-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
                />
              </div>
              <div className="sm:col-span-2 flex items-end gap-2">
                <div className="flex-1">
                  <label className="block text-neutral-500 mb-1">Gysgaça düşündiriş (hökman däl)</label>
                  <input
                    type="text"
                    placeholder="Ugur barada gysgaça maglumat"
                    value={newCatDesc}
                    onChange={(e) => setNewCatDesc(e.target.value)}
                    className="w-full p-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg shrink-0 transition-colors cursor-pointer"
                >
                  {editingCat ? 'Täzele' : 'Goşmak'}
                </button>
              </div>
            </div>
          </form>

          {/* Categories List */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="p-3.5 bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200 dark:border-neutral-800 rounded-xl flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="font-bold text-xs text-neutral-900 dark:text-neutral-100 truncate">
                    {cat.name}
                  </div>
                  {cat.description && (
                    <div className="text-[11px] text-neutral-500 truncate max-w-[200px]">
                      {cat.description}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleStartEditCategory(cat)}
                    className="p-1.5 text-neutral-400 hover:text-emerald-600 rounded transition-colors cursor-pointer"
                    title="Düzetmek"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDialog({
                        isOpen: true,
                        title: 'Kategoriýany Aýyrmak',
                        message: `«${cat.name}» kategoriýasyny aýyrmak isleýärsiňizmi?`,
                        confirmButtonText: 'Aýyr',
                        onConfirm: async () => {
                          await onDeleteCategory(cat.id);
                          if (editingCat?.id === cat.id) handleCancelEditCategory();
                          showNotify('Kategoriýa aýryldy.');
                        },
                      });
                    }}
                    className="p-1.5 text-neutral-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                    title="Aýyrmak"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. FACULTIES TAB (Fakultetleri girizmek we dolandyrmak) */}
      {activeAdminTab === 'faculties' && (
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-xs space-y-6 animate-fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-100 dark:border-neutral-800 pb-4">
            <div>
              <h3 className="text-lg font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                <Building className="w-5 h-5 text-emerald-600" />
                <span>Fakultetleri Dolandyrmak</span>
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                Ýokary okuw mekdepleriniň fakultetlerini we bölümlerini goşmak, üýtgetmek ýa-da aýyrmak ({faculties.length} fakultet)
              </p>
            </div>
            {editingFac && (
              <button
                onClick={handleCancelEditFaculty}
                className="text-xs font-semibold text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300 underline self-start sm:self-auto cursor-pointer"
              >
                Düzetmegi ýatyrmak
              </button>
            )}
          </div>

          {/* Add / Edit Faculty Form */}
          <form onSubmit={handleAddOrUpdateFaculty} className="p-4 bg-neutral-50 dark:bg-neutral-800/60 rounded-xl border border-neutral-200 dark:border-neutral-700/60 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
              <FolderPlus className="w-4 h-4 text-emerald-600" />
              <span>{editingFac ? 'Fakultetiň Maglumatlaryny Düzetmek' : 'Täze Fakultet Goşmak'}</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
              <div className="sm:col-span-5">
                <label className="block text-neutral-500 dark:text-neutral-400 mb-1 font-medium">Fakultetiň doly ady *</label>
                <input
                  type="text"
                  required
                  placeholder="Mysal: Kiberhowpsuzlyk fakulteti"
                  value={newFacName}
                  onChange={(e) => setNewFacName(e.target.value)}
                  className="w-full p-2.5 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-neutral-500 dark:text-neutral-400 mb-1 font-medium">Gysga kody</label>
                <input
                  type="text"
                  placeholder="KHF"
                  value={newFacCode}
                  onChange={(e) => setNewFacCode(e.target.value)}
                  className="w-full p-2.5 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 uppercase focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
              <div className="sm:col-span-5 flex items-end gap-2">
                <div className="flex-1">
                  <label className="block text-neutral-500 dark:text-neutral-400 mb-1 font-medium">Kafedralar / Düşündiriş</label>
                  <input
                    type="text"
                    placeholder="Maglumat goragy, amaly kriptografiýa"
                    value={newFacDesc}
                    onChange={(e) => setNewFacDesc(e.target.value)}
                    className="w-full p-2.5 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg shrink-0 transition-colors shadow-xs cursor-pointer"
                >
                  {editingFac ? 'Täzele' : 'Goşmak'}
                </button>
              </div>
            </div>
          </form>

          {/* Faculties Grid List */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {faculties.map((fac) => {
              const enrolledPeople = people.filter((p) => p.faculty === fac.name);
              const studentsCount = enrolledPeople.filter((p) => p.type === 'talyp' || p.type === 'gutaran').length;
              const teachersCount = enrolledPeople.filter((p) => p.type === 'mugallym').length;
              const researchersCount = enrolledPeople.filter((p) => p.type === 'isgar').length;

              return (
                <div
                  key={fac.id}
                  className="p-4 bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200 dark:border-neutral-800 rounded-xl flex flex-col justify-between space-y-3 hover:border-emerald-500/50 transition-colors"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-bold text-xs text-neutral-900 dark:text-neutral-100">
                        {fac.name}
                      </div>
                      {fac.shortCode && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 shrink-0">
                          {fac.shortCode}
                        </span>
                      )}
                    </div>
                    {fac.description && (
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400 line-clamp-2">
                        {fac.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-2 border-t border-neutral-200/60 dark:border-neutral-700/60 flex items-center justify-between text-[11px]">
                    <span className="text-neutral-500 dark:text-neutral-400 font-medium">
                      👥 {studentsCount} talyp · {teachersCount} mugallym
                      {researchersCount > 0 ? ` · ${researchersCount} ylmy işgär` : ''}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleStartEditFaculty(fac)}
                        className="p-1.5 text-neutral-400 hover:text-emerald-600 dark:hover:text-emerald-400 rounded transition-colors cursor-pointer"
                        title="Düzetmek"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteFac(fac.id, fac.name)}
                        className="p-1.5 text-neutral-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                        title="Aýyrmak"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. NOTIFICATIONS TAB (Bildirişler we Habarnamalar Merkezi) */}
      {activeAdminTab === 'notifications' && (
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-xs space-y-6 animate-fade-in">
          {/* Header & Quick Action Buttons */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-100 dark:border-neutral-800 pb-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                <Bell className="w-4 h-4 text-emerald-600 animate-bounce" />
                <span>Bildirişler & Habarnamalar Merkezi</span>
              </div>
              <h3 className="text-xl font-bold text-neutral-900 dark:text-neutral-100 font-display mt-0.5">
                Admin Bildiriş Goşmak we Dolandyrmak
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                Talyplara we ýolbaşçy mugallymlara gönükdirilen bildirişleri, bäsleşik habarlaryny we dabaraly duýduryşlary çap etmek
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => setIsCreatingNotif(!isCreatingNotif)}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-xs flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{isCreatingNotif ? 'Formany Ýapmak' : '+ Täze Bildiriş Goşmak'}</span>
              </button>

              <button
                onClick={handleMarkAllNotifsRead}
                className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 transition-colors flex items-center gap-1.5 cursor-pointer"
                title="Ähli bildirişleri okalan diýip bellemek"
              >
                <CheckCheck className="w-4 h-4 text-emerald-600" />
                <span>Ählisini okalan bellemek</span>
              </button>
            </div>
          </div>

          {/* KPI Mini-Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/80 dark:border-neutral-800 rounded-xl">
              <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">Jemi bildirişler</span>
              <div className="text-xl font-bold text-neutral-900 dark:text-neutral-100 mt-0.5">
                {notificationsList.length}
              </div>
            </div>

            <div className="p-3.5 bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200/60 dark:border-rose-900/40 rounded-xl">
              <span className="text-[11px] font-medium text-rose-700 dark:text-rose-400">Okalmadyk täze</span>
              <div className="text-xl font-bold text-rose-700 dark:text-rose-300 mt-0.5">
                {notificationsList.filter((n) => !n.isRead).length}
              </div>
            </div>

            <div className="p-3.5 bg-sky-50/60 dark:bg-sky-950/30 border border-sky-200/60 dark:border-sky-900/40 rounded-xl">
              <span className="text-[11px] font-medium text-sky-700 dark:text-sky-400">Talyplar üçin</span>
              <div className="text-xl font-bold text-sky-700 dark:text-sky-300 mt-0.5">
                {notificationsList.filter((n) => n.targetRole === 'talyp' || n.targetRole === 'all').length}
              </div>
            </div>

            <div className="p-3.5 bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-900/40 rounded-xl">
              <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400">Mugallymlar üçin</span>
              <div className="text-xl font-bold text-amber-700 dark:text-amber-300 mt-0.5">
                {notificationsList.filter((n) => n.targetRole === 'mugallym' || n.targetRole === 'all').length}
              </div>
            </div>
          </div>

          {/* Add Notification Form Card (Expandable / Toggleable) */}
          {isCreatingNotif && (
            <div className="p-5 bg-gradient-to-br from-emerald-500/5 via-neutral-50 to-neutral-50 dark:from-emerald-950/30 dark:via-neutral-900/80 dark:to-neutral-900 border border-emerald-500/30 rounded-2xl space-y-5 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-200 dark:border-neutral-800 pb-3">
                <div className="flex items-center gap-2">
                  <Megaphone className="w-5 h-5 text-emerald-600" />
                  <h4 className="font-bold text-sm text-neutral-900 dark:text-neutral-100">
                    Täze Bildiriş Goşmak we Ugratmak
                  </h4>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] text-neutral-500 font-medium">Taýýar şablonlar:</span>
                  <button
                    type="button"
                    onClick={() => applyNotifTemplate('olympiad')}
                    className="px-2 py-1 text-[11px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 rounded-lg hover:opacity-80 transition-opacity cursor-pointer"
                  >
                    🏆 Olimpiada
                  </button>
                  <button
                    type="button"
                    onClick={() => applyNotifTemplate('award')}
                    className="px-2 py-1 text-[11px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 rounded-lg hover:opacity-80 transition-opacity cursor-pointer"
                  >
                    🎖️ Sylag dabarasy
                  </button>
                  <button
                    type="button"
                    onClick={() => applyNotifTemplate('ranking')}
                    className="px-2 py-1 text-[11px] font-semibold bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300 rounded-lg hover:opacity-80 transition-opacity cursor-pointer"
                  >
                    📊 Reýting
                  </button>
                  <button
                    type="button"
                    onClick={() => applyNotifTemplate('project')}
                    className="px-2 py-1 text-[11px] font-semibold bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 rounded-lg hover:opacity-80 transition-opacity cursor-pointer"
                  >
                    💡 Ylmy taslama
                  </button>
                </div>
              </div>

              <form onSubmit={handleCreateNotification} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-xs">
                  {/* Title */}
                  <div className="md:col-span-8">
                    <label className="block text-neutral-600 dark:text-neutral-300 font-semibold mb-1">
                      Bildirişiň Temasy / Ady *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Mysal: Halkara Matematika Olimpiadasyna taýýarlyk okuwlary"
                      value={notifTitle}
                      onChange={(e) => setNotifTitle(e.target.value)}
                      className="w-full p-2.5 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                    />
                  </div>

                  {/* Notification Type */}
                  <div className="md:col-span-4">
                    <label className="block text-neutral-600 dark:text-neutral-300 font-semibold mb-1">
                      Bildirişiň Görnüşi
                    </label>
                    <select
                      value={notifType}
                      onChange={(e) => setNotifType(e.target.value as NotificationType)}
                      className="w-full p-2.5 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium cursor-pointer"
                    >
                      <option value="announcement">📢 Umumy Habarnama</option>
                      <option value="competition_added">🏆 Bäsleşik / Olimpiada Habary</option>
                      <option value="award_ceremony">🎖️ Sylaglandyryş Dabarasy</option>
                      <option value="ranking_update">📈 Reýting Baly Täzelendi</option>
                    </select>
                  </div>

                  {/* Target Audience */}
                  <div className="md:col-span-4">
                    <label className="block text-neutral-600 dark:text-neutral-300 font-semibold mb-1">
                      Kim üçin niýetlenen?
                    </label>
                    <select
                      value={notifTargetRole}
                      onChange={(e) => setNotifTargetRole(e.target.value as 'all' | 'talyp' | 'mugallym')}
                      className="w-full p-2.5 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium cursor-pointer"
                    >
                      <option value="all">👥 Ähli ulanyjylar (Talyplar & Mugallymlar)</option>
                      <option value="talyp">🎓 Diňe talyplar üçin</option>
                      <option value="mugallym">👨‍🏫 Diňe ýolbaşçy mugallymlar üçin</option>
                    </select>
                  </div>

                  {/* Priority */}
                  <div className="md:col-span-3">
                    <label className="block text-neutral-600 dark:text-neutral-300 font-semibold mb-1">
                      Derejesi (Wajyplygy)
                    </label>
                    <select
                      value={notifPriority}
                      onChange={(e) => setNotifPriority(e.target.value as 'normal' | 'high')}
                      className="w-full p-2.5 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium cursor-pointer"
                    >
                      <option value="normal">Adaty bildiriş</option>
                      <option value="high">🔴 Ýokary / Howlukmaç</option>
                    </select>
                  </div>

                  {/* Linked Competition */}
                  <div className="md:col-span-5">
                    <label className="block text-neutral-600 dark:text-neutral-300 font-semibold mb-1">
                      Baglanyşykly bäsleşik (hökman däl)
                    </label>
                    <select
                      value={notifCompId}
                      onChange={(e) => setNotifCompId(e.target.value)}
                      className="w-full p-2.5 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium cursor-pointer"
                    >
                      <option value="">Baglanyşyksyz umumy bildiriş</option>
                      {competitions.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title} ({c.level})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Message body */}
                  <div className="md:col-span-12">
                    <label className="block text-neutral-600 dark:text-neutral-300 font-semibold mb-1">
                      Bildirişiň Doly Mazmuny *
                    </label>
                    <textarea
                      required
                      rows={3}
                      placeholder="Bildirişiň anyk tekstini we möhletlerini ýazyň..."
                      value={notifMessage}
                      onChange={(e) => setNotifMessage(e.target.value)}
                      className="w-full p-3 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs font-normal"
                    />
                  </div>

                  {/* Notification Photo Attachment via File Picker */}
                  <div className="md:col-span-12 space-y-2 p-3 bg-neutral-50/70 dark:bg-neutral-800/50 rounded-xl border border-neutral-200 dark:border-neutral-700">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 font-semibold text-neutral-700 dark:text-neutral-300">
                        <Camera className="w-4 h-4 text-emerald-600" />
                        <span>Bildiriş üçin Surat (Faýldan saýlamak)</span>
                      </div>
                      {notifImageUrl && (
                        <button
                          type="button"
                          onClick={() => setNotifImageUrl('')}
                          className="text-[11px] text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Suraty aýyr</span>
                        </button>
                      )}
                    </div>

                    <input
                      type="file"
                      ref={notifImageFileRef}
                      accept="image/*"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const res = await uploadStaticFile(file, 'notification');
                          const targetUrl = res.url || `/uploads/${res.file?.filename}`;
                          setNotifImageUrl(targetUrl);
                        } catch {
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            setNotifImageUrl(event.target?.result as string);
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                      className="hidden"
                    />

                    {notifImageUrl ? (
                      <div className="flex items-center gap-3.5 p-2 bg-white dark:bg-neutral-900 rounded-xl border border-emerald-500/30">
                        <img
                          src={notifImageUrl}
                          alt="Bildiriş suraty"
                          className="w-20 h-16 rounded-lg object-cover border border-emerald-500 shadow-2xs shrink-0"
                        />
                        <div className="text-xs space-y-1">
                          <span className="font-bold text-emerald-700 dark:text-emerald-400 block">Surat üstünlikli saýlandy</span>
                          <button
                            type="button"
                            onClick={() => notifImageFileRef.current?.click()}
                            className="text-[11px] text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer font-semibold"
                          >
                            Başga surat saýlaň
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div
                        onClick={() => notifImageFileRef.current?.click()}
                        className="flex flex-col sm:flex-row items-center justify-center gap-2.5 p-3.5 border-2 border-dashed border-emerald-500/30 hover:border-emerald-500/60 rounded-xl bg-white/60 dark:bg-neutral-900/60 cursor-pointer transition-colors text-center sm:text-left"
                      >
                        <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                          <Upload className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-bold text-xs text-neutral-800 dark:text-neutral-200">
                            Surat faýlyny saýlaň (Kompýuterden / Telefondan)
                          </p>
                          <p className="text-[10px] text-neutral-400">
                            JPG, PNG, WebP formatyndaky suratlary göni faýldan goşuň
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Form Actions */}
                <div className="flex items-center justify-between pt-2">
                  <div className="text-[11px] text-neutral-500 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>Bildiriş çap edilenden soň ulanyjylaryň «Bildirişler Merkezinde» derrew peýda bolar</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsCreatingNotif(false)}
                      className="px-4 py-2 text-xs font-semibold text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 rounded-xl transition-colors cursor-pointer"
                    >
                      Ýatyr
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Çap Etmek we Ugratmak</span>
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}

          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-semibold text-neutral-500 mr-1 flex items-center gap-1">
                <Filter className="w-3.5 h-3.5" />
                <span>Süzgüç:</span>
              </span>
              <button
                onClick={() => setNotifFilter('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  notifFilter === 'all'
                    ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200'
                }`}
              >
                Ählisi ({notificationsList.length})
              </button>
              <button
                onClick={() => setNotifFilter('unread')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  notifFilter === 'unread'
                    ? 'bg-rose-600 text-white'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200'
                }`}
              >
                Täze / Okalmadyklar ({notificationsList.filter((n) => !n.isRead).length})
              </button>
              <button
                onClick={() => setNotifFilter('talyp')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  notifFilter === 'talyp'
                    ? 'bg-sky-600 text-white'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200'
                }`}
              >
                Talyplar üçin ({notificationsList.filter((n) => n.targetRole === 'talyp' || n.targetRole === 'all').length})
              </button>
              <button
                onClick={() => setNotifFilter('mugallym')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  notifFilter === 'mugallym'
                    ? 'bg-amber-600 text-white'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200'
                }`}
              >
                Mugallymlar üçin ({notificationsList.filter((n) => n.targetRole === 'mugallym' || n.targetRole === 'all').length})
              </button>
            </div>

            <div className="text-xs text-neutral-500">
              Görkezilýär: {
                notificationsList.filter((n) => {
                  if (notifFilter === 'unread') return !n.isRead;
                  if (notifFilter === 'talyp') return n.targetRole === 'talyp' || n.targetRole === 'all';
                  if (notifFilter === 'mugallym') return n.targetRole === 'mugallym' || n.targetRole === 'all';
                  return true;
                }).length
              } bildiriş
            </div>
          </div>

          {/* Announcements Table / List */}
          <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden shadow-2xs">
            {notificationsList
              .filter((n) => {
                if (notifFilter === 'unread') return !n.isRead;
                if (notifFilter === 'talyp') return n.targetRole === 'talyp' || n.targetRole === 'all';
                if (notifFilter === 'mugallym') return n.targetRole === 'mugallym' || n.targetRole === 'all';
                return true;
              })
              .length === 0 ? (
              <div className="p-12 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-400 mx-auto flex items-center justify-center">
                  <Bell className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-bold text-neutral-800 dark:text-neutral-200">
                  Bu süzgüçde bildiriş tapylmady
                </h4>
                <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                  Täze bildiriş çap etmek üçin ýokardaky «+ Täze Bildiriş Goşmak» düwmesine basyň.
                </p>
                <button
                  onClick={() => setIsCreatingNotif(true)}
                  className="px-4 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors cursor-pointer"
                >
                  Bildiriş döretmek
                </button>
              </div>
            ) : (
              <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
                {notificationsList
                  .filter((n) => {
                    if (notifFilter === 'unread') return !n.isRead;
                    if (notifFilter === 'talyp') return n.targetRole === 'talyp' || n.targetRole === 'all';
                    if (notifFilter === 'mugallym') return n.targetRole === 'mugallym' || n.targetRole === 'all';
                    return true;
                  })
                  .map((notif) => {
                    return (
                      <div
                        key={notif.id}
                        className={`p-4 transition-colors flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${
                          notif.isRead
                            ? 'bg-white dark:bg-neutral-900 hover:bg-neutral-50 dark:hover:bg-neutral-800/40'
                            : 'bg-emerald-50/40 dark:bg-emerald-950/20 hover:bg-emerald-50/70 dark:hover:bg-emerald-950/30'
                        }`}
                      >
                        <div className="flex items-start gap-3 flex-1">
                          {/* Type Icon */}
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                              notif.type === 'competition_added'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                : notif.type === 'award_ceremony'
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                : notif.type === 'ranking_update'
                                ? 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300'
                                : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300'
                            }`}
                          >
                            {notif.type === 'competition_added' && <Trophy className="w-4 h-4" />}
                            {notif.type === 'award_ceremony' && <Award className="w-4 h-4" />}
                            {notif.type === 'ranking_update' && <Sparkles className="w-4 h-4" />}
                            {notif.type === 'announcement' && <Megaphone className="w-4 h-4" />}
                          </div>

                          <div className="space-y-1.5 flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4
                                className={`text-xs font-bold ${
                                  notif.isRead
                                    ? 'text-neutral-800 dark:text-neutral-200'
                                    : 'text-neutral-900 dark:text-neutral-50'
                                }`}
                              >
                                {notif.title}
                              </h4>

                              {/* Priority Badge */}
                              {notif.priority === 'high' && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-200 dark:border-rose-800 flex items-center gap-1">
                                  <AlertCircle className="w-3 h-3" />
                                  <span>Ýokary</span>
                                </span>
                              )}

                              {/* Target Role Badge */}
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                  notif.targetRole === 'talyp'
                                    ? 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300'
                                    : notif.targetRole === 'mugallym'
                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                    : 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'
                                }`}
                              >
                                {notif.targetRole === 'talyp'
                                  ? '🎓 Talyplar'
                                  : notif.targetRole === 'mugallym'
                                  ? '👨‍🏫 Mugallymlar'
                                  : '👥 Hemmeler'}
                              </span>

                              {/* Status Badge */}
                              <span
                                className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                  notif.isRead
                                    ? 'text-neutral-400 bg-neutral-100 dark:bg-neutral-800'
                                    : 'text-emerald-700 bg-emerald-100 dark:bg-emerald-950 dark:text-emerald-300 font-bold'
                                }`}
                              >
                                {notif.isRead ? 'Okalan' : 'Täze'}
                              </span>
                            </div>

                            <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed font-normal">
                              {notif.message}
                            </p>

                            {/* Notification Photo */}
                            {notif.imageUrl && (
                              <div className="mt-1.5 mb-1 rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-700 max-w-xs shadow-2xs">
                                <img
                                  src={notif.imageUrl}
                                  alt={notif.title}
                                  className="w-full h-24 object-cover"
                                />
                              </div>
                            )}

                            <div className="flex items-center gap-3 text-[11px] text-neutral-400 pt-0.5">
                              <span>
                                {new Date(notif.createdAt).toLocaleDateString('tk-TM', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>

                              {notif.competitionTitle && (
                                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold truncate max-w-xs">
                                  <Trophy className="w-3 h-3 shrink-0" />
                                  <span>{notif.competitionTitle}</span>
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center gap-1 self-end sm:self-center shrink-0">
                          <button
                            onClick={() => handleToggleReadNotif(notif.id, notif.isRead)}
                            className="p-1.5 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                            title={notif.isRead ? 'Täze (okalman) diýip bellemek' : 'Okalan diýip bellemek'}
                          >
                            {notif.isRead ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4 text-emerald-600" />}
                          </button>

                          <button
                            onClick={() => handleDeleteNotif(notif.id, notif.title)}
                            className="p-1.5 text-neutral-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                            title="Bildirişi öçürmek"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 6. MEDIA TAB (Wideolar & Suratlary Dolandyrmak) */}
      {activeAdminTab === 'media' && (
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-xs space-y-6 animate-fade-in">
          {/* Header & Quick Action */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-100 dark:border-neutral-800 pb-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                <Film className="w-4 h-4" />
                <span>Wideo & Surat Media Dolandyryşy</span>
              </div>
              <h3 className="text-xl font-bold text-neutral-900 dark:text-neutral-100 font-display mt-0.5">
                Dabaraly Wideo Ýazgylar we Ýadygärlik Suratlary
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                Bäsleşikleriň sylaglandyryş pursatlarynyň wideo ýazgylaryny, YouTube salgylaryny we ýadygärlik suratlaryny dolandyrmak
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
              <button
                onClick={() => {
                  setIsAddingPhoto(!isAddingPhoto);
                  setIsAddingVideo(false);
                }}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-xs flex items-center gap-2 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>{isAddingPhoto ? 'Formany Ýap' : '+ Täze Surat Goşmak'}</span>
              </button>

              <button
                onClick={() => {
                  setIsAddingVideo(!isAddingVideo);
                  setIsAddingPhoto(false);
                }}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-rose-600 hover:bg-rose-700 text-white transition-all shadow-xs flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{isAddingVideo ? 'Formany Ýap' : '+ Täze Wideo Goşmak'}</span>
              </button>
            </div>
          </div>

          {/* Add Photo Form Card */}
          {isAddingPhoto && (
            <div className="p-5 bg-gradient-to-br from-emerald-500/5 via-neutral-50 to-neutral-50 dark:from-emerald-950/30 dark:via-neutral-900/80 dark:to-neutral-900 border border-emerald-500/30 rounded-2xl space-y-4 animate-fade-in">
              <div className="flex items-center gap-2 border-b border-neutral-200 dark:border-neutral-800 pb-3">
                <Camera className="w-5 h-5 text-emerald-600" />
                <h4 className="font-bold text-sm text-neutral-900 dark:text-neutral-100">
                  Bäsleşige Täze Ýadygärlik Suraty Goşmak
                </h4>
              </div>

              <form onSubmit={handleAddMediaPhoto} className="space-y-4 text-xs">
                {/* Hidden File Input */}
                <input
                  type="file"
                  ref={mediaPhotoFileRef}
                  accept="image/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const res = await uploadStaticFile(file, 'media');
                      const targetUrl = res.url || `/uploads/${res.file?.filename}`;
                      setNewPhotoUrl(targetUrl);
                    } catch {
                      const reader = new FileReader();
                      reader.onload = (event) => {
                        setNewPhotoUrl(event.target?.result as string);
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                  className="hidden"
                />

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
                  {/* Select Competition */}
                  <div className="md:col-span-6">
                    <label className="block text-neutral-600 dark:text-neutral-300 font-semibold mb-1">
                      Degişli Bäsleşik *
                    </label>
                    <select
                      value={newPhotoCompId}
                      onChange={(e) => setNewPhotoCompId(e.target.value)}
                      required
                      className="w-full p-2.5 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-neutral-100 font-medium cursor-pointer"
                    >
                      <option value="">Bäsleşigi saýlaň...</option>
                      {competitions.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title} ({c.level})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Photo File Selector (Primary) */}
                  <div className="md:col-span-6 space-y-2">
                    <label className="block text-neutral-600 dark:text-neutral-300 font-semibold mb-1">
                      Ýadygärlik Suraty (Faýl Saýlamak) *
                    </label>

                    <div
                      onClick={() => mediaPhotoFileRef.current?.click()}
                      className="border-2 border-dashed border-emerald-500/40 hover:border-emerald-600 rounded-xl p-3 bg-white dark:bg-neutral-900 cursor-pointer transition-all flex items-center justify-between gap-3 hover:bg-emerald-50/20"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                          <Camera className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <span className="font-bold text-xs text-neutral-900 dark:text-neutral-100 block truncate">
                            {newPhotoUrl ? 'Surat saýlandy (çalyşmak üçin basyň)' : 'Kompýuterden surat faýlyny saýlaň'}
                          </span>
                          <span className="text-[10px] text-neutral-400 block truncate">
                            {newPhotoUrl ? 'Faýl taýýar' : 'PNG, JPG, WebP formatlar'}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          mediaPhotoFileRef.current?.click();
                        }}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shrink-0 cursor-pointer shadow-2xs"
                      >
                        Faýl Saýla
                      </button>
                    </div>
                  </div>

                  {/* Optional URL Toggle */}
                  <div className="md:col-span-12 flex justify-between items-center text-[11px] pt-1">
                    <span className="text-neutral-400">Surat faýly göni ulgama ýüklenilýär</span>
                    <button
                      type="button"
                      onClick={() => setShowPhotoUrlField(!showPhotoUrlField)}
                      className="text-neutral-500 hover:text-emerald-600 dark:hover:text-emerald-400 underline cursor-pointer"
                    >
                      {showPhotoUrlField ? 'Salgy meýdanyny ýap' : 'Ýa-da internet salgysy (URL) girizmek'}
                    </button>
                  </div>

                  {showPhotoUrlField && (
                    <div className="md:col-span-12">
                      <input
                        type="text"
                        placeholder="https://... ýa-da surat internet salgysy"
                        value={newPhotoUrl}
                        onChange={(e) => setNewPhotoUrl(e.target.value)}
                        className="w-full p-2.5 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-neutral-100 text-xs font-mono"
                      />
                    </div>
                  )}
                </div>

                {/* Live Preview if photo is selected */}
                {newPhotoUrl && (
                  <div className="flex items-center justify-between p-3 bg-white dark:bg-neutral-800 rounded-xl border border-emerald-500/30">
                    <div className="flex items-center gap-3">
                      <img
                        src={newPhotoUrl}
                        alt="Öňünden syn"
                        className="w-16 h-16 rounded-lg object-cover border border-emerald-500/50 shadow-xs"
                      />
                      <div className="text-xs text-neutral-600 dark:text-neutral-300">
                        <span className="font-bold text-emerald-700 dark:text-emerald-400 block">Surat saýlandy</span>
                        <span className="text-[11px] text-neutral-400">«Suraty Ýatda Sakla» düwmesine basyp bäsleşige goşuň.</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNewPhotoUrl('')}
                      className="text-xs text-rose-600 hover:underline font-semibold cursor-pointer"
                    >
                      Aýyr
                    </button>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2 border-t border-neutral-200 dark:border-neutral-800">
                  <button
                    type="button"
                    onClick={() => setIsAddingPhoto(false)}
                    className="px-4 py-2 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-800 rounded-xl font-semibold"
                  >
                    Ýatyr
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-xs flex items-center gap-2 cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Suraty Ýatda Sakla</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Mini Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="p-3.5 bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200/60 dark:border-rose-900/40 rounded-xl">
              <span className="text-[11px] font-medium text-rose-700 dark:text-rose-400">Jemi wideo ýazgylar</span>
              <div className="text-xl font-bold text-rose-700 dark:text-rose-300 mt-0.5">
                {competitions.reduce((acc, c) => acc + (c.mediaVideos?.length || 0), 0)}
              </div>
            </div>

            <div className="p-3.5 bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-900/40 rounded-xl">
              <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">Jemi ýadygärlik suratlary</span>
              <div className="text-xl font-bold text-emerald-700 dark:text-emerald-300 mt-0.5">
                {competitions.reduce((acc, c) => acc + (c.mediaPhotos?.length || 0), 0)}
              </div>
            </div>

            <div className="p-3.5 bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/80 dark:border-neutral-800 rounded-xl col-span-2 sm:col-span-1">
              <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">Media-ly bäsleşikler</span>
              <div className="text-xl font-bold text-neutral-900 dark:text-neutral-100 mt-0.5">
                {competitions.filter((c) => (c.mediaVideos?.length || 0) > 0 || (c.mediaPhotos?.length || 0) > 0).length}
              </div>
            </div>
          </div>

          {/* Add Video Form Card */}
          {isAddingVideo && (
            <div className="p-5 bg-gradient-to-br from-rose-500/5 via-neutral-50 to-neutral-50 dark:from-rose-950/30 dark:via-neutral-900/80 dark:to-neutral-900 border border-rose-500/30 rounded-2xl space-y-4 animate-fade-in">
              <div className="flex items-center gap-2 border-b border-neutral-200 dark:border-neutral-800 pb-3">
                <Video className="w-5 h-5 text-rose-600" />
                <h4 className="font-bold text-sm text-neutral-900 dark:text-neutral-100">
                  Täze Wideo Ýazgy Goşmak
                </h4>
              </div>

              <form onSubmit={handleAddMediaVideo} className="space-y-4 text-xs">
                {/* Hidden File Inputs (Uploads directly to ./uploads via /api/upload) */}
                <input
                  type="file"
                  ref={mediaVideoFileRef}
                  accept="video/mp4,video/webm,video/quicktime,video/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const check = validateUploadFile(file, ['.mp4', '.webm', '.mov', '.m4v', '.ogg', '.ogv'], 50);
                    if (!check.valid) {
                      showNotify(`Wideo kabul edilmedi: ${check.error}`);
                      e.target.value = '';
                      return;
                    }
                    if (!newVideoTitle) {
                      setNewVideoTitle(file.name.replace(/\.[^/.]+$/, ''));
                    }
                    setIsUploadingMediaVideo(true);
                    try {
                      const res = await uploadStaticFile(file, 'video');
                      const targetUrl = res.url || `/uploads/${res.file?.filename}`;
                      setNewVideoUrl(targetUrl);
                      showNotify(`«${file.name}» wideo faýly serwere ýüklenildi!`);
                    } catch (err: any) {
                      showNotify(`Wideo ýüklenende ýalňyşlyk: ${err?.message || 'Faýl kabul edilmedi'}`);
                    } finally {
                      setIsUploadingMediaVideo(false);
                      e.target.value = '';
                    }
                  }}
                  className="hidden"
                />

                <input
                  type="file"
                  ref={mediaThumbFileRef}
                  accept="image/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const res = await uploadStaticFile(file, 'media');
                      const targetUrl = res.url || `/uploads/${res.file?.filename}`;
                      setNewVideoThumb(targetUrl);
                    } catch {
                      const reader = new FileReader();
                      reader.onload = (event) => {
                        setNewVideoThumb(event.target?.result as string);
                      };
                      reader.readAsDataURL(file);
                    } finally {
                      e.target.value = '';
                    }
                  }}
                  className="hidden"
                />

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
                  {/* Select Competition */}
                  <div className="md:col-span-6">
                    <label className="block text-neutral-600 dark:text-neutral-300 font-semibold mb-1">
                      Degişli Bäsleşik *
                    </label>
                    <select
                      value={newVideoCompId}
                      onChange={(e) => setNewVideoCompId(e.target.value)}
                      className="w-full p-2.5 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-neutral-100 font-medium cursor-pointer"
                    >
                      <option value="">Bäsleşigi saýlaň...</option>
                      {competitions.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title} ({c.level})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Video Title */}
                  <div className="md:col-span-6">
                    <label className="block text-neutral-600 dark:text-neutral-300 font-semibold mb-1">
                      Wideo Ýazgynyň Ady *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Mysal: Dabaraly Altyn Medallary Gowşurylyş Pursatlary"
                      value={newVideoTitle}
                      onChange={(e) => setNewVideoTitle(e.target.value)}
                      className="w-full p-2.5 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-neutral-100 font-medium"
                    />
                  </div>

                  {/* Video File Selector (Primary) */}
                  <div className="md:col-span-8 space-y-2">
                    <label className="block text-neutral-600 dark:text-neutral-300 font-semibold mb-1">
                      Wideo Faýlyny Saýlamak (Kompýuterden) *
                    </label>

                    <div
                      onClick={() => mediaVideoFileRef.current?.click()}
                      className="border-2 border-dashed border-rose-500/40 hover:border-rose-600 rounded-xl p-3 bg-white dark:bg-neutral-900 cursor-pointer transition-all flex items-center justify-between gap-3 hover:bg-rose-50/20"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 flex items-center justify-center shrink-0">
                          <Video className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <span className="font-bold text-xs text-neutral-900 dark:text-neutral-100 block truncate">
                            {isUploadingMediaVideo
                              ? 'Wideo serwere ýüklenilýär...'
                              : newVideoUrl
                              ? 'Wideo faýly saýlandy (çalyşmak üçin basyň)'
                              : 'Kompýuterden wideo faýlyny saýlaň'}
                          </span>
                          <span className="text-[10px] text-neutral-400 block truncate">
                            {newVideoUrl ? 'Faýl taýýar' : 'MP4, WebM, MOV formatlar'}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={isUploadingMediaVideo}
                        onClick={(e) => {
                          e.stopPropagation();
                          mediaVideoFileRef.current?.click();
                        }}
                        className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white rounded-lg text-xs font-semibold shrink-0 cursor-pointer shadow-2xs"
                      >
                        {isUploadingMediaVideo ? 'Ýüklenýär...' : 'Wideo Saýla'}
                      </button>
                    </div>
                  </div>

                  {/* Duration */}
                  <div className="md:col-span-4">
                    <label className="block text-neutral-600 dark:text-neutral-300 font-semibold mb-1">
                      Dowamlylygy (minut:sekunt)
                    </label>
                    <input
                      type="text"
                      placeholder="06:45"
                      value={newVideoDuration}
                      onChange={(e) => setNewVideoDuration(e.target.value)}
                      className="w-full p-2.5 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-neutral-100 text-xs font-mono"
                    />
                  </div>

                  {/* Thumbnail Image File Picker (Primary) */}
                  <div className="md:col-span-6 space-y-1.5">
                    <label className="block text-neutral-600 dark:text-neutral-300 font-semibold mb-1">
                      Örtük Suraty (Thumbnail Faýly)
                    </label>
                    <div
                      onClick={() => mediaThumbFileRef.current?.click()}
                      className="border-2 border-dashed border-neutral-300 dark:border-neutral-700 hover:border-emerald-500 rounded-xl p-2.5 bg-white dark:bg-neutral-900 cursor-pointer transition-all flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                          <Camera className="w-4 h-4" />
                        </div>
                        <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300 truncate">
                          {newVideoThumb ? 'Örtük suraty saýlandy' : 'Surat faýlyny saýlaň'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          mediaThumbFileRef.current?.click();
                        }}
                        className="px-2.5 py-1 bg-neutral-200 dark:bg-neutral-700 hover:bg-neutral-300 text-neutral-800 dark:text-neutral-200 rounded-lg text-xs font-semibold shrink-0 cursor-pointer"
                      >
                        Surat Saýla
                      </button>
                    </div>
                  </div>

                  {/* Description */}
                  <div className="md:col-span-6">
                    <label className="block text-neutral-600 dark:text-neutral-300 font-semibold mb-1">
                      Wideo barada gysgaça maglumat
                    </label>
                    <input
                      type="text"
                      placeholder="Ýeňijileri sylaglamak dabarasyndan pursatlar"
                      value={newVideoDesc}
                      onChange={(e) => setNewVideoDesc(e.target.value)}
                      className="w-full p-2.5 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-neutral-100 text-xs"
                    />
                  </div>

                  {/* Optional URL input toggle */}
                  <div className="md:col-span-12 flex justify-between items-center text-[11px] pt-1">
                    <span className="text-neutral-400">Wideo faýly göni ulgama ýüklenilýär</span>
                    <button
                      type="button"
                      onClick={() => setShowVideoUrlField(!showVideoUrlField)}
                      className="text-neutral-500 hover:text-rose-600 dark:hover:text-rose-400 underline cursor-pointer"
                    >
                      {showVideoUrlField ? 'Salgy meýdanyny ýap' : 'Ýa-da YouTube / internet URL salgysy girizmek'}
                    </button>
                  </div>

                  {showVideoUrlField && (
                    <div className="md:col-span-12 space-y-2">
                      <input
                        type="text"
                        placeholder="https://www.youtube.com/watch?v=... ýa-da Vimeo / MP4 salgysy"
                        value={newVideoUrl}
                        onChange={(e) => setNewVideoUrl(e.target.value)}
                        className="w-full p-2 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-neutral-100 font-mono text-xs"
                      />
                      {newVideoUrl.trim() && (() => {
                        const check = validateVideoSource(newVideoUrl);
                        return (
                          <div className={`text-[11px] font-semibold flex items-center gap-1.5 ${check.isValid ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                            <span>{check.isValid ? `✓ ${check.label} tassyklandy` : `✕ ${check.error || check.label}`}</span>
                          </div>
                        );
                      })()}
                      <input
                        type="text"
                        placeholder="Örtük suraty salgysy (hökman däl — YouTube üçin awtomatiki alynýar)"
                        value={newVideoThumb}
                        onChange={(e) => setNewVideoThumb(e.target.value)}
                        className="w-full p-2 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-neutral-100 text-xs"
                      />
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-neutral-200 dark:border-neutral-800">
                  <button
                    type="button"
                    onClick={() => setIsAddingVideo(false)}
                    className="px-4 py-2 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-800 rounded-xl font-semibold"
                  >
                    Ýatyr
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold shadow-xs flex items-center gap-2"
                  >
                    <Film className="w-4 h-4" />
                    <span>Wideony Ýatda Sakla</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Videos Grid */}
          <div className="space-y-3">
            <h4 className="font-bold text-sm text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              <Film className="w-4 h-4 text-rose-600" />
              <span>Ähli Bäsleşikleriň Wideo Ýazgylary</span>
            </h4>

            {competitions.every((c) => !c.mediaVideos || c.mediaVideos.length === 0) ? (
              <div className="p-8 text-center bg-neutral-50 dark:bg-neutral-800/40 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-800">
                <Video className="w-8 h-8 text-neutral-400 mx-auto mb-2 opacity-60" />
                <p className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                  Heniz wideo ýazgy girizilmedi.
                </p>
                <button
                  onClick={() => setIsAddingVideo(true)}
                  className="mt-3 px-3 py-1.5 text-xs font-bold bg-rose-600 text-white rounded-lg hover:bg-rose-700"
                >
                  Täze wideo goşmak
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {competitions.flatMap((comp) =>
                  (comp.mediaVideos || []).map((vid) => (
                    <div
                      key={vid.id || vid.url}
                      className="bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden flex flex-col justify-between group shadow-2xs hover:border-rose-500/50 transition-all"
                    >
                      {/* Video Thumbnail / Preview */}
                      <div className="relative aspect-video bg-neutral-900 overflow-hidden">
                        <img
                          src={vid.thumbnailUrl || comp.imageUrl || '/src/assets/images/hero_students_award_1791991763853.jpg'}
                          alt={vid.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                          <div className="w-10 h-10 rounded-full bg-rose-600/90 text-white flex items-center justify-center shadow-lg">
                            <Play className="w-5 h-5 ml-0.5 fill-white" />
                          </div>
                        </div>

                        {vid.duration && (
                          <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 text-white text-[10px] font-mono font-bold">
                            {vid.duration}
                          </span>
                        )}
                      </div>

                      <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 truncate">
                            {comp.title}
                          </div>
                          <h5 className="font-bold text-xs text-neutral-900 dark:text-neutral-100 line-clamp-2 mt-0.5">
                            {vid.title}
                          </h5>
                          {vid.description && (
                            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 line-clamp-2 mt-1">
                              {vid.description}
                            </p>
                          )}
                        </div>

                        <div className="pt-2 border-t border-neutral-200/60 dark:border-neutral-700/60 flex items-center justify-between text-xs">
                          <a
                            href={vid.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1 font-semibold text-[11px]"
                          >
                            <span>Görmek</span>
                            <Play className="w-3 h-3" />
                          </a>

                          <button
                            onClick={() => handleDeleteMediaVideo(comp.id, vid.id)}
                            className="p-1.5 text-neutral-400 hover:text-rose-600 transition-colors cursor-pointer"
                            title="Wideony aýyrmak"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Photo Gallery Highlights */}
          <div className="space-y-3 pt-4 border-t border-neutral-200 dark:border-neutral-800">
            <h4 className="font-bold text-sm text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              <Camera className="w-4 h-4 text-emerald-600" />
              <span>Bäsleşikleriň Ýadygärlik Suratlary Galereýasy</span>
            </h4>

            {competitions.every((c) => !c.mediaPhotos || c.mediaPhotos.length === 0) ? (
              <div className="p-8 text-center bg-neutral-50 dark:bg-neutral-800/40 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-800">
                <Camera className="w-8 h-8 text-neutral-400 mx-auto mb-2 opacity-60" />
                <p className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                  Heniz ýadygärlik suraty girizilmedi.
                </p>
                <button
                  onClick={() => setIsAddingPhoto(true)}
                  className="mt-3 px-3 py-1.5 text-xs font-bold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 cursor-pointer"
                >
                  Täze surat goşmak
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
                {competitions.flatMap((comp) =>
                  (comp.mediaPhotos || []).map((photo, pIdx) => (
                    <div
                      key={`${comp.id}-${pIdx}`}
                      className="group relative aspect-square rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 shadow-2xs"
                    >
                      <img
                        src={photo}
                        alt={comp.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                      />

                      {/* Delete button */}
                      <button
                        type="button"
                        onClick={() => handleDeleteMediaPhoto(comp.id, pIdx)}
                        className="absolute top-1.5 right-1.5 p-1.5 rounded-lg bg-rose-600 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-rose-700 shadow-md cursor-pointer z-10"
                        title="Suraty aýyrmak"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>

                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-2 flex flex-col justify-end pointer-events-none">
                        <span className="text-[10px] text-white font-medium truncate">
                          {comp.title}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 7. HERO IMAGE TAB (Baş Sahypanyň Esasy Suraty - SQLite3 Bazasyna Ýazdyrmak) */}
      {activeAdminTab === 'hero-image' && (
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-xs space-y-6 animate-fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-100 dark:border-neutral-800 pb-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                <Image className="w-4 h-4 text-emerald-600" />
                <span>SQLite3 Bazasynyň Esasy Sazlamalary</span>
              </div>
              <h3 className="text-xl font-bold text-neutral-900 dark:text-neutral-100 font-display mt-0.5">
                Baş Sahypanyň Esasy Suraty (Main Hero Image)
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                Baş sahypanyň ýokarky dabaraly bannerinde ýerleşýän esasy suraty çalyşmak we SQLite3 maglumat binýadynda («app_settings» tablisasynda) hemişelik ýatda saklamak
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetHeroImage}
                className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 transition-colors flex items-center gap-1.5 cursor-pointer"
                title="Başlangyç nusga dikeltmek"
              >
                <RotateCcw className="w-3.5 h-3.5 text-neutral-500" />
                <span>Asyl Surata Gaýtar</span>
              </button>
            </div>
          </div>

          {/* Grid: Left is Image Preview & Status, Right is Selector Form */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Current Active Image in SQLite3 */}
            <div className="lg:col-span-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                  <span>Häzirki Bazardaky Esasy Surat</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                </span>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400">
                  app_settings: main_hero_image
                </span>
              </div>

              <div className="relative aspect-16/10 rounded-2xl overflow-hidden border-2 border-emerald-500/30 bg-neutral-950 shadow-md group">
                <img
                  src={heroImagePreview || currentHeroImage || '/src/assets/images/hero_students_award_1791991763853.jpg'}
                  alt="Baş sahypanyň esasy dabaraly suraty"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-102"
                />
                {heroImagePreview && (
                  <div className="absolute top-3 left-3 px-3 py-1 bg-amber-500 text-white text-[11px] font-bold rounded-lg shadow-sm flex items-center gap-1.5 animate-pulse">
                    <span>⚠️ Saýlanan Täze Surat (Ýatda saklanmadyk)</span>
                  </div>
                )}
                <div className="absolute bottom-0 inset-x-0 p-4 bg-gradient-to-t from-black/90 via-black/40 to-transparent flex items-center justify-between">
                  <div className="text-white">
                    <p className="text-xs font-bold">Baş Sahypa Dabaraly Banneri</p>
                    <p className="text-[10px] text-neutral-300 truncate max-w-xs">
                      {heroImagePreview ? 'Täze saýlanan surat' : currentHeroImage ? 'SQLite3 bazasyndan ýüklenen' : 'Asyl başlangyç surat'}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-600/90 text-white text-[10px] font-bold">
                    Aktiw
                  </span>
                </div>
              </div>

              <div className="p-3.5 bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/80 dark:border-neutral-800 rounded-xl space-y-1.5 text-xs text-neutral-600 dark:text-neutral-400">
                <div className="flex items-center gap-2 font-semibold text-neutral-800 dark:text-neutral-200">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>SQLite3 Binýadynda Saklanyş Düzgüni</span>
                </div>
                <p className="text-[11px] leading-relaxed">
                  Bu surat gös-göni brauzerdäki SQLite3 maglumat binýadyna («app_settings» tablisasyna) ýazylýar. Şeýle hem «Ätiýaçlyk (.sqlite)» düwmesine basyp alan faýlyňyzyň içine hem awtomatiki girýär.
                </p>
              </div>
            </div>

            {/* Right: Upload & URL controls */}
            <div className="lg:col-span-6 space-y-4">
              <div className="space-y-2">
                <label className="block text-xs font-bold text-neutral-800 dark:text-neutral-200">
                  1. Kompýuterden Faýl Saýlamak (Iň Amatly Usul) *
                </label>
                <input
                  type="file"
                  ref={heroImageFileRef}
                  onChange={handleHeroImageFileChange}
                  accept="image/*"
                  className="hidden"
                />
                <div
                  onClick={() => heroImageFileRef.current?.click()}
                  className="border-2 border-dashed border-emerald-500/40 hover:border-emerald-600 rounded-2xl p-5 bg-neutral-50/50 dark:bg-neutral-800/30 cursor-pointer transition-all flex flex-col items-center justify-center text-center gap-2.5 hover:bg-emerald-50/30 dark:hover:bg-emerald-950/20"
                >
                  <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
                    <Camera className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                      {heroImagePreview ? 'Täze faýl saýlandy (çalyşmak üçin basyň)' : 'Kompýuteriňizden suraty saýlaň'}
                    </p>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                      PNG, JPG, JPEG, WEBP formatlar (öňki suratyň üstüne ýazylar)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      heroImageFileRef.current?.click();
                    }}
                    className="mt-1 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Faýly Saýla</span>
                  </button>
                </div>
              </div>

              {/* Alternative URL Input */}
              <div className="space-y-1.5 pt-2">
                <label className="block text-xs font-bold text-neutral-800 dark:text-neutral-200">
                  2. Ýa-da Surat Salgysy (URL) Görkezmek
                </label>
                <input
                  type="url"
                  placeholder="https://... ýa-da /src/assets/images/..."
                  value={newHeroImageInput}
                  onChange={(e) => {
                    setNewHeroImageInput(e.target.value);
                    if (e.target.value.trim()) {
                      setHeroImagePreview(e.target.value.trim());
                    }
                  }}
                  className="w-full p-2.5 bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-300 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-neutral-100 text-xs font-mono"
                />
              </div>

              {/* Actions: Save & Cancel preview */}
              <div className="pt-3 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleSaveHeroImage}
                  disabled={isSavingHeroImage || (!heroImagePreview && !newHeroImageInput.trim())}
                  className={`flex-1 py-3 px-5 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer ${
                    heroImagePreview || newHeroImageInput.trim()
                      ? 'bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800'
                      : 'bg-neutral-300 dark:bg-neutral-800 text-neutral-500 cursor-not-allowed'
                  }`}
                >
                  <Image className="w-4 h-4" />
                  <span>{isSavingHeroImage ? 'SQLite3 Bazasyna Ýazylýar...' : '💾 Suraty SQLite3 Bazasyna Ýazdyr'}</span>
                </button>

                {heroImagePreview && (
                  <button
                    type="button"
                    onClick={() => {
                      setHeroImagePreview('');
                      setNewHeroImageInput('');
                    }}
                    className="px-4 py-3 bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 text-xs font-semibold rounded-xl cursor-pointer"
                  >
                    Ýatyr
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* System PNG Logo Upload Card */}
          <div className="pt-6 border-t border-neutral-200 dark:border-neutral-800 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>Ulgamyň Resmi Nyşany (PNG Logo)</span>
                </div>
                <h4 className="text-lg font-bold text-neutral-900 dark:text-neutral-100 font-display mt-0.5">
                  Ulgamyň Logosy (Diňe .PNG Faýl)
                </h4>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                  Ýokary menýuda, baş sahypada, aşaky bölekde we brauzer ikonynda görkezilýän resmi ulgam logosyny PNG faýly hökmünde ýükläň.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                <a
                  href={currentSystemLogo || DEFAULT_SYSTEM_LOGO_URL}
                  download="goreldeli_logo.png"
                  className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PNG Logony Göçür</span>
                </a>

                {currentSystemLogo && currentSystemLogo !== DEFAULT_SYSTEM_LOGO_URL && (
                  <button
                    type="button"
                    onClick={handleResetSystemLogo}
                    className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-neutral-500" />
                    <span>Asyl PNG Logony Dikelt</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              {/* Preview in Light & Dark swatches */}
              <div className="lg:col-span-6 grid grid-cols-2 gap-3">
                <div className="p-4 rounded-xl border border-neutral-200 bg-white flex flex-col items-center justify-center gap-2 text-center">
                  <TurkmenLogo size={96} showText={false} logoUrl={currentSystemLogo || DEFAULT_SYSTEM_LOGO_URL} />
                  <span className="text-[11px] font-medium text-neutral-500">Açyk fonda (PNG)</span>
                </div>
                <div className="p-4 rounded-xl border border-neutral-800 bg-neutral-950 flex flex-col items-center justify-center gap-2 text-center">
                  <TurkmenLogo size={96} showText={false} logoUrl={currentSystemLogo || DEFAULT_SYSTEM_LOGO_URL} />
                  <span className="text-[11px] font-medium text-neutral-400">Garaňky fonda (PNG)</span>
                </div>
                <div className="col-span-2 text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center justify-between px-1">
                  <span>Häzirki PNG faýl:</span>
                  <span className="font-mono text-emerald-700 dark:text-emerald-400 truncate max-w-[260px]">
                    {currentSystemLogo || DEFAULT_SYSTEM_LOGO_URL}
                  </span>
                </div>
              </div>

              {/* PNG Upload Control */}
              <div className="lg:col-span-6 space-y-3">
                <input
                  type="file"
                  ref={logoFileRef}
                  accept=".png,image/png"
                  onChange={handleLogoPngFileChange}
                  className="hidden"
                />
                <div
                  onClick={() => !isUploadingLogo && logoFileRef.current?.click()}
                  className="border-2 border-dashed border-emerald-500/40 hover:border-emerald-600 rounded-2xl p-5 bg-neutral-50/50 dark:bg-neutral-800/30 cursor-pointer transition-all flex flex-col items-center justify-center text-center gap-2 hover:bg-emerald-50/30 dark:hover:bg-emerald-950/20"
                >
                  <Upload className="w-6 h-6 text-emerald-600" />
                  <p className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                    {isUploadingLogo ? 'PNG logo ýüklenilýär...' : 'Täze PNG Logo Faýlyny Saýlaň'}
                  </p>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Diňe dury fonuny goldaýan .png format kabul edilýär (serwerde barlanýar)
                  </p>
                  <button
                    type="button"
                    disabled={isUploadingLogo}
                    onClick={(e) => {
                      e.stopPropagation();
                      logoFileRef.current?.click();
                    }}
                    className="mt-1 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isUploadingLogo ? 'Ýüklenilýär...' : 'PNG Logo Ýüklemek'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Academic Year Performance Report (Official PDF) */}
      {activeAdminTab === 'academic-report' && (
        <div className="space-y-6">
          {/* Top Control Bar */}
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  <Calendar className="w-4 h-4" />
                  <span>Ýyllyk Döwlet Hasabaty</span>
                </div>
                <h3 className="text-xl font-bold text-neutral-900 dark:text-neutral-100 font-display mt-1">
                  Akademiki Ýyl Boýunça Hasabat Dolandyryşy
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Okuw ýylyny saýlap, şol döwürde geçirilen ähli bäsleşikleriň, gazanylan medallaryň we ýeňijileriň resmi döwlet hasabatyny taýýarlaň
                </p>
              </div>

              {/* Year Selector & Action Buttons */}
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-1.5 bg-neutral-100 dark:bg-neutral-800 p-1 rounded-xl border border-neutral-200 dark:border-neutral-700">
                  <span className="text-xs font-semibold px-2 text-neutral-600 dark:text-neutral-300">
                    Okuw ýyly:
                  </span>
                  <select
                    value={selectedAcademicYear}
                    onChange={(e) => setSelectedAcademicYear(e.target.value)}
                    className="p-1.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs font-bold text-neutral-900 dark:text-neutral-100 cursor-pointer shadow-2xs"
                  >
                    <option value="2025-2026">2025-2026 okuw ýyly</option>
                    <option value="2024-2025">2024-2025 okuw ýyly</option>
                    <option value="2023-2024">2023-2024 okuw ýyly</option>
                    <option value="all">Ähli okuw ýyllary (Jemi)</option>
                  </select>
                </div>

                <button
                  onClick={() => setIsAcademicYearPdfModalOpen(true)}
                  className="px-4 py-2 text-xs font-bold bg-neutral-900 hover:bg-black text-white dark:bg-neutral-100 dark:hover:bg-white dark:text-neutral-900 rounded-xl transition-all shadow-xs flex items-center gap-2 cursor-pointer"
                  title="Resmi Döwlet PDF Resminamasyny barlamak we çap etmek"
                >
                  <Printer className="w-4 h-4 text-amber-400 dark:text-amber-600" />
                  <span>Resmi Hasabaty Gör</span>
                </button>

                <button
                  onClick={handleDownloadAcademicYearPdf}
                  className="px-4 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition-all shadow-xs flex items-center gap-2 cursor-pointer"
                  title="Saýlanan okuw ýyly boýunça resmi PDF faýlyny gös-göni ýüklemek"
                >
                  <FileText className="w-4 h-4" />
                  <span>Ýyllyk Hasabaty PDF Ýükle</span>
                </button>
              </div>
            </div>

            {/* KPI Summary Cards for Selected Year */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2 border-t border-neutral-100 dark:border-neutral-800">
              <div className="p-3 bg-neutral-50 dark:bg-neutral-800/60 rounded-xl border border-neutral-200/80 dark:border-neutral-800 text-center">
                <span className="text-[10px] uppercase font-bold text-neutral-500">Jemi Bäsleşik</span>
                <p className="text-xl font-black text-neutral-900 dark:text-neutral-100 mt-0.5">
                  {academicYearCompetitions.length}
                </p>
                <span className="text-[10px] text-neutral-400">
                  {selectedAcademicYear === 'all' ? 'Ähli ýyllar' : `${selectedAcademicYear} ý.`}
                </span>
              </div>

              <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200/60 dark:border-amber-900/40 text-center">
                <span className="text-[10px] uppercase font-bold text-amber-700 dark:text-amber-400">Altyn Medallar</span>
                <p className="text-xl font-black text-amber-600 dark:text-amber-400 mt-0.5">
                  {academicYearCompetitions.reduce(
                    (acc, c) =>
                      acc +
                      (c.participants || []).filter((p) => p.award.includes('Altyn') || p.award === 'I orun (Altyn)').length,
                    0
                  )}
                </p>
                <span className="text-[10px] text-amber-600/80">I orun</span>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 text-center">
                <span className="text-[10px] uppercase font-bold text-slate-600 dark:text-slate-400">Kümüş Medallar</span>
                <p className="text-xl font-black text-slate-700 dark:text-slate-300 mt-0.5">
                  {academicYearCompetitions.reduce(
                    (acc, c) =>
                      acc +
                      (c.participants || []).filter((p) => p.award.includes('Kümüş') || p.award === 'II orun (Kümüş)').length,
                    0
                  )}
                </p>
                <span className="text-[10px] text-slate-500">II orun</span>
              </div>

              <div className="p-3 bg-orange-50 dark:bg-orange-950/40 rounded-xl border border-orange-200/60 dark:border-orange-900/40 text-center">
                <span className="text-[10px] uppercase font-bold text-orange-700 dark:text-orange-400">Bürünç Medallar</span>
                <p className="text-xl font-black text-orange-600 dark:text-orange-400 mt-0.5">
                  {academicYearCompetitions.reduce(
                    (acc, c) =>
                      acc +
                      (c.participants || []).filter((p) => p.award.includes('Bürünç') || p.award === 'III orun (Bürünç)').length,
                    0
                  )}
                </p>
                <span className="text-[10px] text-orange-600/80">III orun</span>
              </div>

              <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-xl border border-blue-200/60 dark:border-blue-900/40 text-center">
                <span className="text-[10px] uppercase font-bold text-blue-700 dark:text-blue-400">Ýeňiji Talyplar</span>
                <p className="text-xl font-black text-blue-600 dark:text-blue-400 mt-0.5">
                  {academicYearStudents.length}
                </p>
                <span className="text-[10px] text-blue-600/80">Zehinli talyp</span>
              </div>

              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200/60 dark:border-emerald-900/40 text-center">
                <span className="text-[10px] uppercase font-bold text-emerald-700 dark:text-emerald-400">Ýolbaşçylar</span>
                <p className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {academicYearSupervisors.length}
                </p>
                <span className="text-[10px] text-emerald-600/80">Mugallym</span>
              </div>
            </div>
          </div>

          {/* Competitions in Selected Academic Year */}
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden shadow-xs space-y-4 p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="font-bold text-base text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-500" />
                  <span>
                    {selectedAcademicYear === 'all'
                      ? 'Ähli Okuw Ýyllarynyň Bäsleşikler Sanawy'
                      : `${selectedAcademicYear} Okuw Ýylynda Geçirilen Bäsleşikler`}
                  </span>
                  <span className="text-xs px-2 py-0.5 bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 rounded-full font-mono font-bold">
                    {academicYearCompetitions.length} bäsleşik
                  </span>
                </h4>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Bäsleşikleriň senesi, derejesi, gazanylan medallary we ýolbaşçy mugallymlary
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsAcademicYearPdfModalOpen(true)}
                  className="px-3 py-1.5 bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Resminamany Gör</span>
                </button>
              </div>
            </div>

            {/* Competitions Table */}
            <div className="overflow-x-auto border border-neutral-200 dark:border-neutral-800 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-50 dark:bg-neutral-800/80 text-neutral-700 dark:text-neutral-300 font-semibold border-b border-neutral-200 dark:border-neutral-800">
                  <tr>
                    <th className="p-3 w-10 text-center">№</th>
                    <th className="p-3">Bäsleşigiň Ady</th>
                    <th className="p-3">Derejesi</th>
                    <th className="p-3">Senesi</th>
                    <th className="p-3">Ýolbaşçy Mugallym</th>
                    <th className="p-3">Gatnaşan Talyplar & Sylaglar</th>
                    <th className="p-3 text-right">Amal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                  {academicYearCompetitions.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-neutral-500">
                        Saýlanan {selectedAcademicYear} okuw ýylynda hiç hili bäsleşik hasaba alynmandyr.
                      </td>
                    </tr>
                  ) : (
                    academicYearCompetitions.map((comp, idx) => (
                      <tr key={comp.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors">
                        <td className="p-3 text-center font-mono text-neutral-400">{idx + 1}</td>
                        <td className="p-3 font-semibold text-neutral-900 dark:text-neutral-100">
                          <div>{comp.title}</div>
                          <span className="text-[10px] text-neutral-500">{comp.category} • {comp.location}</span>
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              comp.level === 'Halkara'
                                ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/80 dark:text-indigo-300'
                                : comp.level === 'Döwlet'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
                                : 'bg-neutral-100 text-neutral-800 dark:bg-neutral-800 dark:text-neutral-300'
                            }`}
                          >
                            {comp.level}
                          </span>
                        </td>
                        <td className="p-3 font-mono text-neutral-600 dark:text-neutral-400 whitespace-nowrap">
                          {comp.date}
                        </td>
                        <td className="p-3 text-neutral-800 dark:text-neutral-200">
                          {comp.supervisorName}
                        </td>
                        <td className="p-3">
                          <div className="flex flex-wrap gap-1">
                            {(comp.participants || []).slice(0, 3).map((p, pIdx) => (
                              <span
                                key={pIdx}
                                className="px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-[10px] text-neutral-700 dark:text-neutral-300"
                              >
                                {p.studentName} ({p.award})
                              </span>
                            ))}
                            {(comp.participants || []).length > 3 && (
                              <span className="text-[10px] text-neutral-400 font-semibold self-center">
                                +{(comp.participants || []).length - 3} talyp
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-3 text-right">
                          <button
                            onClick={() => {
                              setEditingComp(comp);
                              setIsCompModalOpen(true);
                            }}
                            className="p-1.5 text-neutral-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
                            title="Düzetmek"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Static Files Management (Files on disk ./uploads + metadata in SQLite static_files table) */}
      {activeAdminTab === 'static-files' && (
        <div className="space-y-6">
          {/* Header Card */}
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  <FolderArchive className="w-4 h-4" />
                  <span>Statiki Faýllar Binýady (Disk & SQLite3)</span>
                </div>
                <h3 className="text-xl font-bold text-neutral-900 dark:text-neutral-100 font-display mt-1">
                  Ýüklenen Statiki Faýllar we Maglumatlar
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Ulgama ýüklenilýän ähli suratlar, şahadatnamalar we resminamalar «./uploads/» bukjasynda we SQLite3 «static_files» tablisasynda saklanýar
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  onClick={refreshStaticFiles}
                  disabled={isLoadingStaticFiles}
                  className="px-3.5 py-2 text-xs font-semibold bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className={`w-3.5 h-3.5 ${isLoadingStaticFiles ? 'animate-spin' : ''}`} />
                  <span>Täzele</span>
                </button>
              </div>
            </div>

            {/* Storage Info Banner & Upload Tool */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-3 border-t border-neutral-100 dark:border-neutral-800">
              <div className="md:col-span-5 p-4 bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/40 rounded-xl space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-blue-900 dark:text-blue-300">
                  <HardDrive className="w-4 h-4 text-blue-600" />
                  <span>Serwerdäki Faýl Ýat Giňişligi</span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black text-neutral-900 dark:text-neutral-100">
                    {staticFilesList.length}
                  </span>
                  <span className="text-xs text-neutral-500">sany statiki faýl</span>
                  <span className="text-xs font-bold text-blue-700 dark:text-blue-400 ml-auto">
                    {(staticFilesList.reduce((acc, f) => acc + (f.size_bytes || 0), 0) / (1024 * 1024)).toFixed(2)} MB
                  </span>
                </div>
                <p className="text-[11px] text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  Ýüklenen faýllar awtomatiki UUID belgi bilen «./uploads/» bukjasynda saklanyp, REST API (/api/static-files) we gös-göni URL (/uploads/...) arkaly elýeterlidir.
                </p>
              </div>

              {/* Direct Upload Form */}
              <div className="md:col-span-7 p-4 bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/80 dark:border-neutral-800 rounded-xl space-y-3">
                <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
                  <Upload className="w-4 h-4 text-emerald-600" />
                  <span>Täze Faýly Baza Ýüklemek</span>
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                  <div className="sm:col-span-5">
                    <select
                      value={staticFileCategory}
                      onChange={(e) => setStaticFileCategory(e.target.value)}
                      className="w-full p-2 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-xs font-medium text-neutral-900 dark:text-neutral-100 cursor-pointer"
                    >
                      <option value="general">Umumy Faýl</option>
                      <option value="hero">Baş Sahypa Suraty</option>
                      <option value="logo">Ulgamyň Logosy (PNG)</option>
                      <option value="cover">Bäsleşik Ýüzlük Suraty</option>
                      <option value="certificate">Diplom / Şahadatnama</option>
                      <option value="media">Ýadygärlik Surat</option>
                    </select>
                  </div>

                  <div className="sm:col-span-7 flex items-center gap-2">
                    <input
                      type="file"
                      ref={staticFileInputRef}
                      onChange={handleUploadNewStaticFile}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={isUploadingStaticFile}
                      onClick={() => staticFileInputRef.current?.click()}
                      className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-lg text-xs font-bold shadow-xs cursor-pointer flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isUploadingStaticFile ? 'Faýl Ýüklenilýär...' : 'Faýly Saýlaň we Ýükläň'}</span>
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-neutral-500">
                  Suratlar (JPG, PNG, WebP), PDF resminamalar, şahadatnamalar kabul edilýär.
                </p>
              </div>
            </div>
          </div>

          {/* Static Files Table */}
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden shadow-xs space-y-4 p-5">
            <h4 className="font-bold text-base text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              <FolderArchive className="w-5 h-5 text-blue-500" />
              <span>Maglumat Binýadyndaky Faýllaryň Sanawy</span>
              <span className="text-xs px-2 py-0.5 bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 rounded-full font-mono font-bold">
                {staticFilesList.length} faýl
              </span>
            </h4>

            <div className="overflow-x-auto border border-neutral-200 dark:border-neutral-800 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-50 dark:bg-neutral-800/80 text-neutral-700 dark:text-neutral-300 font-semibold border-b border-neutral-200 dark:border-neutral-800">
                  <tr>
                    <th className="p-3 w-12 text-center">Görünşi</th>
                    <th className="p-3">Faýlyň Ady</th>
                    <th className="p-3">Kategoriýasy</th>
                    <th className="p-3">Göwrümi</th>
                    <th className="p-3">MIME görnüşi</th>
                    <th className="p-3">Ýüklenen Senesi</th>
                    <th className="p-3 text-right">Hereketler</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                  {staticFilesList.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-neutral-500">
                        Häzirlikçe hiç bir statiki faýl ýüklenmändir.
                      </td>
                    </tr>
                  ) : (
                    staticFilesList.map((file) => (
                      <tr key={file.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors">
                        <td className="p-3 text-center">
                          {file.mime_type?.startsWith('image/') ? (
                            <img
                              src={`/uploads/${file.filename}`}
                              alt={file.original_name}
                              className="w-10 h-10 object-cover rounded-lg border border-neutral-200 dark:border-neutral-700 inline-block"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-lg bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-neutral-500 inline-flex">
                              <FileText className="w-5 h-5 text-neutral-600" />
                            </div>
                          )}
                        </td>
                        <td className="p-3 font-semibold text-neutral-900 dark:text-neutral-100">
                          <div>{file.original_name}</div>
                          <span className="text-[10px] font-mono text-neutral-400">/uploads/{file.filename}</span>
                        </td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300">
                            {file.category}
                          </span>
                        </td>
                        <td className="p-3 font-mono text-neutral-600 dark:text-neutral-400 whitespace-nowrap">
                          {(file.size_bytes / 1024).toFixed(1)} KB
                        </td>
                        <td className="p-3 font-mono text-[11px] text-neutral-500">
                          {file.mime_type}
                        </td>
                        <td className="p-3 text-neutral-500 text-[11px] whitespace-nowrap">
                          {file.created_at ? new Date(file.created_at).toLocaleString('tk-TM') : '—'}
                        </td>
                        <td className="p-3 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            {(file.mime_type?.startsWith('image/') || file.category === 'hero') && (
                              <button
                                onClick={async () => {
                                  const targetUrl = file.file_path || `/uploads/${file.filename}`;
                                  await setMainHeroImage(targetUrl);
                                  setCurrentHeroImage(targetUrl);
                                  await onRefreshData();
                                  showNotify(`«${file.original_name}» baş sahypanyň esasy suraty edip bellendi we täzelendi!`);
                                }}
                                className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/80 dark:hover:bg-emerald-900 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                                title="Bu suraty baş sahypanyň dabaraly suraty edip bellemek"
                              >
                                <Image className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                                <span>Baş Surat Et</span>
                              </button>
                            )}
                            {(file.mime_type === 'image/png' || file.filename.toLowerCase().endsWith('.png')) && (
                              <button
                                onClick={async () => {
                                  const targetUrl = file.file_path || `/uploads/${file.filename}`;
                                  await setSystemLogo(targetUrl);
                                  setCurrentSystemLogo(targetUrl);
                                  await onRefreshData();
                                  showNotify(`«${file.original_name}» ulgamyň PNG logosy hökmünde bellendi!`);
                                }}
                                className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/80 dark:hover:bg-amber-900 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                                title="Bu PNG faýly ulgamyň resmi logosy hökmünde bellemek"
                              >
                                <Sparkles className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                                <span>Logo Et</span>
                              </button>
                            )}
                            <a
                              href={`/uploads/${file.filename}`}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2.5 py-1 bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                              title="Faýly açmak"
                            >
                              <Eye className="w-3 h-3" />
                              <span>Gör</span>
                            </a>
                            <button
                              onClick={() => handleDeleteStaticFileRecord(file)}
                              className="p-1.5 text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                              title="Aýyrmak"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Göreldeli Talyp & Göreldeli Topar Competitions Management */}
      {activeAdminTab === 'exemplary' && (
        <ExemplaryContestsAdminTab
          contests={exemplaryContests}
          people={people}
          faculties={faculties}
          onRefreshData={onRefreshData}
          onNotify={showNotify}
          onConfirm={(opts) =>
            setConfirmDialog({
              isOpen: true,
              title: opts.title,
              message: opts.message,
              confirmButtonText: opts.confirmButtonText,
              onConfirm: opts.onConfirm,
            })
          }
        />
      )}

      {/* Talyplaryň Diplom we Ýyllyk İşleri Management */}
      {activeAdminTab === 'student-works' && (
        <StudentWorksAdminTab
          works={studentWorks}
          people={people}
          faculties={faculties}
          onRefreshData={onRefreshData}
          onNotify={showNotify}
          onConfirm={(opts) =>
            setConfirmDialog({
              isOpen: true,
              title: opts.title,
              message: opts.message,
              confirmButtonText: opts.confirmButtonText,
              onConfirm: opts.onConfirm,
            })
          }
        />
      )}

      {/* Person Edit/Add Dialog */}
      {isPersonModalOpen && (
        <PersonFormModal
          person={editingPerson}
          faculties={faculties}
          onClose={() => {
            setIsPersonModalOpen(false);
            setEditingPerson(null);
          }}
          onSave={async (saved) => {
            await savePerson(saved);
            await onRefreshData();
            setIsPersonModalOpen(false);
            setEditingPerson(null);
            showNotify('Şahs maglumatlary üstünlikli ýatda saklanyldy!');
          }}
        />
      )}

      {/* Competition Edit/Add Dialog */}
      {isCompModalOpen && (
        <CompetitionFormModal
          competition={editingComp}
          people={people}
          categories={categories}
          onClose={() => {
            setIsCompModalOpen(false);
            setEditingComp(null);
          }}
          onSave={async (saved) => {
            const isNew = !editingComp;
            await saveCompetition(saved);
            if (isNew) {
              try {
                await dispatchCompetitionNotification(saved);
              } catch (notifErr) {
                console.warn('Awtomatiki bildiriş döredilmedi:', notifErr);
              }
            }
            await onRefreshData();
            setIsCompModalOpen(false);
            setEditingComp(null);
            showNotify(
              isNew
                ? `«${saved.title}» bäsleşigi goşuldy we «Bildirişler Merkezine» awtomatiki habarnama ugradyldy!`
                : 'Bäsleşik maglumatlary üstünlikli ýatda saklanyldy!'
            );
          }}
        />
      )}

      {/* In-app Confirmation Dialog (Never blocked by iframe policies) */}
      <Modal
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
        size="md"
        zIndexClass="z-[70]"
        ariaLabel={confirmDialog.title}
      >
        <div className="p-6 space-y-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                {confirmDialog.title}
              </h3>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1 leading-relaxed">
                {confirmDialog.message}
              </p>
            </div>
          </div>

          <div className="flex justify-end items-center gap-2.5 pt-2 border-t border-neutral-100 dark:border-neutral-800">
            <button
              type="button"
              onClick={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
              className="px-4 py-2 text-xs font-semibold text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl transition-colors cursor-pointer"
            >
              Ýatyr
            </button>
            <button
              type="button"
              onClick={async () => {
                const fn = confirmDialog.onConfirm;
                setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
                if (fn) await fn();
              }}
              className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 active:bg-rose-800 rounded-xl transition-all shadow-sm cursor-pointer flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{confirmDialog.confirmButtonText || 'Hawa, Aýyr'}</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* Official Institutional Achievement Report Archival Modal */}
      <ArchivalPdfModal
        isOpen={isInstitutionalPdfModalOpen}
        onClose={() => setIsInstitutionalPdfModalOpen(false)}
        mode="full-archive"
        people={people}
        students={effectiveStudents}
        supervisors={effectiveSupervisors}
        competitions={competitions}
        studentWorks={studentWorks}
        exemplaryContests={exemplaryContests}
      />

      {/* Official Academic Year Achievement Report Archival Modal */}
      <ArchivalPdfModal
        isOpen={isAcademicYearPdfModalOpen}
        onClose={() => setIsAcademicYearPdfModalOpen(false)}
        mode="full-archive"
        people={people}
        academicYear={selectedAcademicYear === 'all' ? undefined : `${selectedAcademicYear} okuw ýyly`}
        reportTitle={`TÜRKMENISTANYŇ ÝOKARY OKUW MEKDEBINIŇ ${selectedAcademicYear === 'all' ? 'ÄHLI OKUW ÝYLLARY' : `${selectedAcademicYear} OKUW ÝYLY`} BOÝUNÇA ÝYLLYK INSTITUSIONAL HASABATY`}
        students={effectiveStudents}
        supervisors={effectiveSupervisors}
        competitions={competitions}
        studentWorks={studentWorks}
        exemplaryContests={exemplaryContests}
      />
    </div>
  );
};

// Sub-Component: Person Form Modal (Supports Talyp, Mugallym, and Gutaran/Alumni)
interface PersonFormModalProps {
  person: Person | null;
  faculties: Faculty[];
  onClose: () => void;
  onSave: (p: Person) => Promise<void>;
}

const PersonFormModal: React.FC<PersonFormModalProps> = ({ person, faculties, onClose, onSave }) => {
  const [formData, setFormData] = useState<Partial<Person>>({
    id: person?.id || `p-${Date.now()}`,
    type: person?.type || 'talyp',
    firstName: person?.firstName || '',
    lastName: person?.lastName || '',
    fatherName: person?.fatherName || '',
    photoUrl: person?.photoUrl || '/assets/images/hero_students_award_1791991763853.jpg',
    course: person?.course || 3,
    groupName: person?.groupName || '301-nji topar',
    faculty: person?.faculty || faculties[0]?.name || 'Kompýuter ylymlary we maglumat tehnologiýalary fakulteti',
    university: person?.university || 'Türkmenistanyň Oguz han adyndaky Inžener-tehnologiýalar uniwersiteti',
    academicTitle: person?.academicTitle || '',
    graduationYear: person?.graduationYear || 2024,
    graduationAcademicYear:
      person?.graduationAcademicYear ||
      (person?.graduationYear ? `${person.graduationYear - 1}-${person.graduationYear}` : '2023-2024'),
    currentWorkplace: person?.currentWorkplace || '',
    bio: person?.bio || '',
    email: person?.email || '',
    phone: person?.phone || '',
    points: person?.points || 0,
    goldMedals: person?.goldMedals || 0,
    silverMedals: person?.silverMedals || 0,
    bronzeMedals: person?.bronzeMedals || 0,
    totalAwards: person?.totalAwards || 0,
    isResearcher: person?.isResearcher || false,
    researchStatus: person?.researchStatus || (person?.type === 'gutaran' ? 'tamamlan' : 'dowam_edyar'),
    scientificDegree: person?.scientificDegree || '',
    researchTopic: person?.researchTopic || '',
    researchResults: person?.researchResults || '',
    publicationsCount: person?.publicationsCount ?? 0,
    patentsCount: person?.patentsCount ?? 0,
    createdAt: person?.createdAt || new Date().toISOString().split('T')[0],
  });

  const [saving, setSaving] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [showUrlInput, setShowUrlInput] = useState<boolean>(false);
  const photoFileInputRef = useRef<HTMLInputElement>(null);

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Diňe surat faýlyny (.jpg, .png, .webp) saýlamaly!');
      e.target.value = '';
      return;
    }
    setFormError(null);
    setUploadedFileName(file.name);
    setIsUploadingPhoto(true);

    try {
      const res = await uploadStaticFile(file, 'person', formData.id);
      const targetUrl = res.url || `/uploads/${res.file?.filename}`;
      setFormData((prev) => ({ ...prev, photoUrl: targetUrl }));
    } catch {
      await new Promise<void>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            setFormData((prev) => ({ ...prev, photoUrl: reader.result as string }));
          }
          resolve();
        };
        reader.onerror = () => resolve();
        reader.readAsDataURL(file);
      });
    } finally {
      setIsUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.firstName || !formData.lastName) {
      setFormError('Ady we familiýasy hökmany doldurylmaly!');
      return;
    }
    if (isUploadingPhoto) {
      setFormError('Surat heniz ýüklenýär, biraz garaşyň...');
      return;
    }
    setFormError(null);
    setSaving(true);
    try {
      await onSave(formData as Person);
    } catch (err: any) {
      setFormError(err?.message || 'Maglumatlary ýatda saklap bolmady!');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      size="xl"
      ariaLabel={person ? 'Şahsyň Maglumatlaryny Düzetmek' : 'Täze Şahs Goşmak'}
    >
      <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-neutral-100 dark:border-neutral-800 shrink-0">
        <h3 className="text-xl font-bold text-neutral-900 dark:text-neutral-100 font-display">
          {person ? 'Şahsyň Maglumatlaryny Düzetmek' : 'Täze Şahs Goşmak'}
        </h3>
        <ModalCloseButton onClose={onClose} />
      </div>

      <div className="overflow-y-auto flex-1 p-6">
        {formError && (
          <div className="mb-4 p-2.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-lg text-rose-700 dark:text-rose-300 text-xs font-semibold">
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Role selector: Talyp / Mugallym / Ylmy işgär / Okuwy gutaran */}
          <div className="flex flex-wrap gap-4 p-2.5 bg-neutral-50 dark:bg-neutral-800 rounded-lg">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="type"
                value="talyp"
                checked={formData.type === 'talyp'}
                onChange={() =>
                  setFormData((prev) => ({
                    ...prev,
                    type: 'talyp',
                    isResearcher: false,
                  }))
                }
              />
              <span className="font-semibold text-neutral-800 dark:text-neutral-200">Talyp</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="type"
                value="gutaran"
                checked={formData.type === 'gutaran'}
                onChange={() => setFormData((prev) => ({ ...prev, type: 'gutaran' }))}
              />
              <span className="font-semibold text-neutral-800 dark:text-neutral-200">Okuwy Gutaran (Uçurym)</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="type"
                value="mugallym"
                checked={formData.type === 'mugallym'}
                onChange={() => setFormData((prev) => ({ ...prev, type: 'mugallym' }))}
              />
              <span className="font-semibold text-neutral-800 dark:text-neutral-200">Ýolbaşçy Mugallym</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="type"
                value="isgar"
                checked={formData.type === 'isgar'}
                onChange={() =>
                  setFormData((prev) => ({
                    ...prev,
                    type: 'isgar',
                    isResearcher: true,
                    researchStatus: prev.researchStatus || 'dowam_edyar',
                    groupName:
                      prev.groupName && !prev.groupName.includes('topar')
                        ? prev.groupName
                        : 'Ylmy-barlag merkezi',
                    academicTitle: prev.academicTitle || 'Uly ylmy işgär',
                    points: 0,
                    goldMedals: 0,
                    silverMedals: 0,
                    bronzeMedals: 0,
                    totalAwards: 0,
                  }))
                }
              />
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">Ylmy Işgär</span>
            </label>
          </div>

          {/* Names */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-neutral-500 mb-1">Ady *</label>
              <input
                type="text"
                required
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                className="w-full p-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
              />
            </div>
            <div>
              <label className="block text-neutral-500 mb-1">Familiýasy *</label>
              <input
                type="text"
                required
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                className="w-full p-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
              />
            </div>
            <div>
              <label className="block text-neutral-500 mb-1">Atasynyň ady</label>
              <input
                type="text"
                value={formData.fatherName}
                onChange={(e) => setFormData({ ...formData, fatherName: e.target.value })}
                className="w-full p-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
              />
            </div>
          </div>

          {/* Specific fields based on role */}
          {formData.type === 'talyp' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-neutral-500 mb-1">Okaýan kursy</label>
                <select
                  value={formData.course}
                  onChange={(e) => setFormData({ ...formData, course: Number(e.target.value) })}
                  className="w-full p-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
                >
                  <option value={1}>1-nji kurs</option>
                  <option value={2}>2-nji kurs</option>
                  <option value={3}>3-nji kurs</option>
                  <option value={4}>4-nji kurs</option>
                  <option value={5}>5-nji kurs</option>
                </select>
              </div>
              <div>
                <label className="block text-neutral-500 mb-1">Okaýan topary</label>
                <input
                  type="text"
                  required
                  value={formData.groupName}
                  onChange={(e) => setFormData({ ...formData, groupName: e.target.value })}
                  className="w-full p-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
                />
              </div>
            </div>
          )}

          {formData.type === 'gutaran' && (
            <div className="space-y-3 p-3 bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-800/40 rounded-xl">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-600 dark:text-neutral-300 font-medium mb-1">
                    Tamamlan okuw ýyly *
                  </label>
                  <input
                    type="text"
                    list="grad-academic-years-list"
                    placeholder="2023-2024"
                    value={formData.graduationAcademicYear || ''}
                    onChange={(e) =>
                      setFormData({ ...formData, graduationAcademicYear: e.target.value })
                    }
                    className="w-full p-2 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 tabular-nums"
                  />
                  <datalist id="grad-academic-years-list">
                    <option value="2025-2026" />
                    <option value="2024-2025" />
                    <option value="2023-2024" />
                    <option value="2022-2023" />
                    <option value="2021-2022" />
                    <option value="2020-2021" />
                  </datalist>
                </div>
                <div>
                  <label className="block text-neutral-600 dark:text-neutral-300 font-medium mb-1">
                    Gutaran senenama ýyly
                  </label>
                  <input
                    type="number"
                    value={formData.graduationYear || 2024}
                    onChange={(e) => {
                      const yr = Number(e.target.value);
                      setFormData((prev) => ({
                        ...prev,
                        graduationYear: yr,
                        graduationAcademicYear:
                          yr >= 2000 && yr <= 2100
                            ? `${yr - 1}-${yr}`
                            : prev.graduationAcademicYear,
                      }));
                    }}
                    className="w-full p-2 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-neutral-600 dark:text-neutral-300 font-medium mb-1">
                  Häzirki işleýän ýeri & wezipesi
                </label>
                <input
                  type="text"
                  placeholder="Kompaniýa, agentlik, wezipe"
                  value={formData.currentWorkplace || ''}
                  onChange={(e) => setFormData({ ...formData, currentWorkplace: e.target.value })}
                  className="w-full p-2 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
                />
              </div>
            </div>
          )}

          {(formData.type === 'mugallym' || formData.type === 'isgar') && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-neutral-500 mb-1">
                  {formData.type === 'isgar' ? 'Ylmy wezipesi / derejesi' : 'Wezipesi / Ylmy derejesi'}
                </label>
                <input
                  type="text"
                  placeholder={
                    formData.type === 'isgar'
                      ? 'Uly ylmy işgär, Baş ylmy işgär, Laborant'
                      : 'Kafedra müdiri, Dosent, Uly mugallym'
                  }
                  value={formData.academicTitle}
                  onChange={(e) => setFormData({ ...formData, academicTitle: e.target.value })}
                  className="w-full p-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
                />
              </div>
              <div>
                <label className="block text-neutral-500 mb-1">
                  {formData.type === 'isgar' ? 'Ylmy bölümi / Laboratoriýasy' : 'Kafedrasy'}
                </label>
                <input
                  type="text"
                  required
                  value={formData.groupName}
                  onChange={(e) => setFormData({ ...formData, groupName: e.target.value })}
                  className="w-full p-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
                />
              </div>
            </div>
          )}

          {/* Faculty & University */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-neutral-500 font-medium">Fakulteti *</label>
                {faculties && faculties.length > 0 && (
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400">
                    Sanawdan saýlaň
                  </span>
                )}
              </div>
              <div className="space-y-1.5">
                {faculties && faculties.length > 0 && (
                  <select
                    value={faculties.some((f) => f.name === formData.faculty) ? formData.faculty : '__custom__'}
                    onChange={(e) => {
                      if (e.target.value !== '__custom__') {
                        setFormData({ ...formData, faculty: e.target.value });
                      }
                    }}
                    className="w-full p-2 text-xs bg-neutral-50 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  >
                    <option value="">Fakultet saýlaň...</option>
                    {faculties.map((f) => (
                      <option key={f.id} value={f.name}>
                        {f.name} {f.shortCode ? `(${f.shortCode})` : ''}
                      </option>
                    ))}
                    <option value="__custom__">+ Başga fakultet elden ýazmak...</option>
                  </select>
                )}
                <input
                  type="text"
                  required
                  placeholder="Fakultetiň adyny giriziň"
                  value={formData.faculty || ''}
                  onChange={(e) => setFormData({ ...formData, faculty: e.target.value })}
                  className="w-full p-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-neutral-500 mb-1">Ýokary Okuw Mekdebi</label>
              <input
                type="text"
                required
                value={formData.university}
                onChange={(e) => setFormData({ ...formData, university: e.target.value })}
                className="w-full p-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
              />
            </div>
          </div>

          {/* Photo File Upload Section */}
          <div className="p-3 bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700/80 rounded-xl space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-emerald-600" />
                <span>Şahsyň Suraty (Faýl görnüşinde)</span>
              </label>
              <button
                type="button"
                onClick={() => setShowUrlInput(!showUrlInput)}
                className="text-[11px] text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer font-medium"
              >
                {showUrlInput ? 'Faýldan saýlamak' : 'Ýa-da URL salgysy'}
              </button>
            </div>

            {/* Hidden file input */}
            <input
              type="file"
              ref={photoFileInputRef}
              accept="image/*"
              onChange={handlePhotoFileChange}
              className="hidden"
            />

            {!showUrlInput ? (
              <div className="flex items-center gap-3">
                {/* Preview avatar */}
                <div className="relative group w-16 h-16 rounded-xl overflow-hidden border-2 border-emerald-500/40 bg-neutral-100 dark:bg-neutral-900 shrink-0 shadow-xs">
                  {formData.photoUrl ? (
                    <img
                      src={formData.photoUrl}
                      alt="Surat"
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-neutral-400 text-xs">
                      Surat ýok
                    </div>
                  )}
                </div>

                {/* Upload action buttons */}
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isUploadingPhoto}
                      onClick={() => photoFileInputRef.current?.click()}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-lg font-semibold flex items-center gap-1.5 transition-colors cursor-pointer text-xs shadow-2xs"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isUploadingPhoto ? 'Ýüklenilýär...' : 'Surat Faýlyny Saýlaň'}</span>
                    </button>
                    {formData.photoUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setFormData((prev) => ({ ...prev, photoUrl: '' }));
                          setUploadedFileName('');
                        }}
                        className="px-2.5 py-1.5 text-neutral-500 hover:text-rose-600 text-xs cursor-pointer"
                      >
                        Aýyr
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                    {isUploadingPhoto
                      ? `«${uploadedFileName}» serwere ýüklenilýär...`
                      : uploadedFileName
                      ? `Ýüklenen faýl: ${uploadedFileName}`
                      : 'Kompýuterden ýa-da telefondan surat saýlaň (PNG, JPG, WebP)'}
                  </p>
                </div>
              </div>
            ) : (
              <div>
                <input
                  type="text"
                  placeholder="https://mysal.com/surat.jpg"
                  value={formData.photoUrl}
                  onChange={(e) => setFormData({ ...formData, photoUrl: e.target.value })}
                  className="w-full p-2 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 text-xs"
                />
              </div>
            )}
          </div>

          {/* Scientific Research & Degrees Section (Only for staff/alumni, NOT active students) */}
          {formData.type !== 'talyp' && (
            <div className="p-3.5 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-800/40 rounded-xl space-y-3">
              {formData.type === 'isgar' ? (
                <div className="flex items-start gap-2">
                  <FlaskConical className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-neutral-900 dark:text-neutral-100 block">
                      Ylmy Işgäriň Profili we Ylmy Netijeleri
                    </span>
                    <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Ylmy işgärlerde olimpiada ballary we medallary hasaba alynmaýar; diňe ylmy derejesi, temasy we netijeleri görkezilýär.
                    </span>
                  </div>
                </div>
              ) : (
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div className="flex items-center gap-2">
                    <FlaskConical className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <div>
                      <span className="font-bold text-neutral-900 dark:text-neutral-100 block">
                        Okuwda ylmy iş alyp barýan / alyp baran
                      </span>
                      <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Ylmy derejesi, ylmy işiniň temasy we gazanan ylmy netijeleri bölümi
                      </span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(formData.isResearcher)}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        isResearcher: e.target.checked,
                        researchStatus:
                          prev.researchStatus || (prev.type === 'gutaran' ? 'tamamlan' : 'dowam_edyar'),
                      }))
                    }
                    className="w-4 h-4 rounded border-neutral-300 dark:border-neutral-700 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                </label>
              )}

              {(formData.type === 'isgar' || formData.isResearcher) && (
                <div className="space-y-3 pt-2 border-t border-emerald-200/60 dark:border-emerald-800/40">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-neutral-600 dark:text-neutral-300 font-medium mb-1">
                        Ylmy iş ýagdaýy
                      </label>
                      <select
                        value={formData.researchStatus || 'dowam_edyar'}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            researchStatus: e.target.value as 'dowam_edyar' | 'tamamlan',
                          })
                        }
                        className="w-full p-2 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
                      >
                        <option value="dowam_edyar">Häzir ylmy iş alyp barýar</option>
                        <option value="tamamlan">Okuwda ylmy iş alyp baran</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-neutral-600 dark:text-neutral-300 font-medium mb-1">
                        Ylmy derejesi / Ady
                      </label>
                      <input
                        type="text"
                        list="scientific-degrees-list"
                        placeholder="Mysal: Tehnika ylymlarynyň kandidaty (t.y.k.)"
                        value={formData.scientificDegree || ''}
                        onChange={(e) => setFormData({ ...formData, scientificDegree: e.target.value })}
                        className="w-full p-2 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
                      />
                      <datalist id="scientific-degrees-list">
                        <option value="Tehnika ylymlarynyň doktory (t.y.d.)" />
                        <option value="Fizika-matematika ylymlarynyň doktory (f.-m.y.d.), professor" />
                        <option value="Tehnika ylymlarynyň kandidaty (t.y.k.), dosent" />
                        <option value="Tehnika ylymlarynyň magistri" />
                        <option value="Ylmy barlagçy / Inžener-barlagçy" />
                      </datalist>
                    </div>
                  </div>

                  <div>
                    <label className="block text-neutral-600 dark:text-neutral-300 font-medium mb-1">
                      Ylmy işiniň ugry / temasy
                    </label>
                    <input
                      type="text"
                      placeholder="Ylmy gözleginiň esasy ugry ýa-da dissertasiýa temasy"
                      value={formData.researchTopic || ''}
                      onChange={(e) => setFormData({ ...formData, researchTopic: e.target.value })}
                      className="w-full p-2 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
                    />
                  </div>

                  <div>
                    <label className="block text-neutral-600 dark:text-neutral-300 font-medium mb-1">
                      Ylmy işleriniň netijeleri we gazananlary
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Ornaşdyrylan çözgütler, döwlet patentleri, neşir edilen ylmy işler we üstünlikler..."
                      value={formData.researchResults || ''}
                      onChange={(e) => setFormData({ ...formData, researchResults: e.target.value })}
                      className="w-full p-2 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-neutral-600 dark:text-neutral-300 font-medium mb-1 flex items-center gap-1">
                        <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Makala sany</span>
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={formData.publicationsCount ?? 0}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            publicationsCount: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full p-2 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-neutral-600 dark:text-neutral-300 font-medium mb-1 flex items-center gap-1">
                        <FileCheck className="w-3.5 h-3.5 text-amber-600" />
                        <span>Patent / şahadatnama sany</span>
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={formData.patentsCount ?? 0}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            patentsCount: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full p-2 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 tabular-nums"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Bio */}
          <div>
            <label className="block text-neutral-500 mb-1">Gysgaça Biografiýa / Başarnyklary</label>
            <textarea
              rows={2}
              value={formData.bio}
              onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
              className="w-full p-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
            />
          </div>

          {/* Contact */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-neutral-500 mb-1">E-poçta</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full p-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
              />
            </div>
            <div>
              <label className="block text-neutral-500 mb-1">Telefon belgisi</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full p-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-neutral-100 dark:border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg"
            >
              Ýatyr
            </button>
            <button
              type="submit"
              disabled={saving || isUploadingPhoto}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-lg font-semibold cursor-pointer"
            >
              {saving ? 'Ýatda saklanýar...' : isUploadingPhoto ? 'Surat ýüklenýär...' : 'Ýatda Sakla'}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
};

// Sub-Component: Competition Form Modal (Supports Dynamic Categories, Flexible Awards, Media Photos & Videos)
interface CompetitionFormModalProps {
  competition: Competition | null;
  people: Person[];
  categories: Category[];
  onClose: () => void;
  onSave: (c: Competition) => Promise<void>;
}

const CompetitionFormModal: React.FC<CompetitionFormModalProps> = ({
  competition,
  people,
  categories,
  onClose,
  onSave,
}) => {
  const supervisors = people.filter((p) => p.type === 'mugallym');
  const students = people.filter((p) => p.type === 'talyp' || p.type === 'gutaran');

  const [hasOverallAward, setHasOverallAward] = useState<boolean>(
    competition ? competition.hasOverallAward !== false && competition.mainAward !== 'Umumy orun ýok (Diňe şahsy baýraklar)' : true
  );

  const [showCoverUrlInput, setShowCoverUrlInput] = useState(false);
  const coverFileInputRef = useRef<HTMLInputElement>(null);
  const mediaPhotosFileInputRef = useRef<HTMLInputElement>(null);
  const compVideoFileRef = useRef<HTMLInputElement>(null);
  const compVideoThumbFileRef = useRef<HTMLInputElement>(null);

  const [photoInput, setPhotoInput] = useState('');
  const [videoTitleInput, setVideoTitleInput] = useState('');
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [videoDurationInput, setVideoDurationInput] = useState('05:30');
  const [videoThumbInput, setVideoThumbInput] = useState('');
  const [videoDescInput, setVideoDescInput] = useState('');

  const [formData, setFormData] = useState<Partial<Competition>>({
    id: competition?.id || `c-${Date.now()}`,
    title: competition?.title || '',
    level: competition?.level || 'Halkara',
    date: competition?.date || new Date().toISOString().split('T')[0],
    format: competition?.format || 'Ýeke-täk',
    category: competition?.category || (categories[0]?.name || 'Programmirleme & Kiberhowpsuzlyk'),
    location: competition?.location || 'Aşgabat',
    organizer: competition?.organizer || 'Türkmenistanyň Bilim ministrligi',
    description: competition?.description || '',
    supervisorId: competition?.supervisorId || supervisors[0]?.id || '',
    supervisorName: competition?.supervisorName || (supervisors[0] ? `${supervisors[0].lastName} ${supervisors[0].firstName}` : ''),
    mainAward: competition?.mainAward || 'I orun (Altyn)',
    hasOverallAward: competition ? competition.hasOverallAward !== false : true,
    imageUrl: competition?.imageUrl || '/assets/images/trophy_laurel_1791991766431.jpg',
    certificateNumber: competition?.certificateNumber || '',
    mediaPhotos: competition?.mediaPhotos || [],
    mediaVideos: competition?.mediaVideos || [],
    participants: competition?.participants || (students[0] ? [{
      studentId: students[0].id,
      studentName: `${students[0].lastName} ${students[0].firstName}`,
      award: 'I orun (Altyn)',
      score: 95,
      placeDescription: '1-nji orun, Altyn medal',
      roleInTeam: 'Gatnaşyjy',
    }] : []),
    createdAt: competition?.createdAt || new Date().toISOString().split('T')[0],
  });

  const [saving, setSaving] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [isUploadingMediaPhotos, setIsUploadingMediaPhotos] = useState(false);
  const [isUploadingCompVideo, setIsUploadingCompVideo] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Remaining days calculation for alert
  const daysRemaining = (() => {
    try {
      if (!formData.date) return 999;
      const target = new Date(formData.date);
      target.setHours(0, 0, 0, 0);
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    } catch {
      return 999;
    }
  })();

  const handleCoverFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingCover(true);
    try {
      const res = await uploadStaticFile(file, 'cover', formData.id);
      const targetUrl = res.url || `/uploads/${res.file?.filename}`;
      setFormData((prev) => ({ ...prev, imageUrl: targetUrl }));
    } catch {
      await new Promise<void>((resolve) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          setFormData((prev) => ({ ...prev, imageUrl: event.target?.result as string }));
          resolve();
        };
        reader.onerror = () => resolve();
        reader.readAsDataURL(file);
      });
    } finally {
      setIsUploadingCover(false);
      e.target.value = '';
    }
  };

  const handleMediaPhotosFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploadingMediaPhotos(true);
    try {
      for (const file of Array.from(files)) {
        try {
          const res = await uploadStaticFile(file, 'media', formData.id);
          const targetUrl = res.url || `/uploads/${res.file?.filename}`;
          setFormData((prev) => ({
            ...prev,
            mediaPhotos: [...(prev.mediaPhotos || []), targetUrl],
          }));
        } catch {
          await new Promise<void>((resolve) => {
            const reader = new FileReader();
            reader.onload = (event) => {
              const resultUrl = event.target?.result as string;
              if (resultUrl) {
                setFormData((prev) => ({
                  ...prev,
                  mediaPhotos: [...(prev.mediaPhotos || []), resultUrl],
                }));
              }
              resolve();
            };
            reader.onerror = () => resolve();
            reader.readAsDataURL(file);
          });
        }
      }
    } finally {
      setIsUploadingMediaPhotos(false);
      e.target.value = '';
    }
  };

  const addParticipant = () => {
    if (students.length === 0) return;
    const firstStudent = students[0];
    const newPart: CompetitionParticipant = {
      studentId: firstStudent.id,
      studentName: `${firstStudent.lastName} ${firstStudent.firstName}`,
      award: 'I orun (Altyn)',
      score: 90,
      placeDescription: '1-nji orun',
      roleInTeam: 'Topar agzasy',
    };
    setFormData({
      ...formData,
      participants: [...(formData.participants || []), newPart],
    });
  };

  const removeParticipant = (idx: number) => {
    const list = [...(formData.participants || [])];
    list.splice(idx, 1);
    setFormData({ ...formData, participants: list });
  };

  const updateParticipant = (idx: number, updated: Partial<CompetitionParticipant>) => {
    const list = [...(formData.participants || [])];
    list[idx] = { ...list[idx], ...updated };
    setFormData({ ...formData, participants: list });
  };

  const handleAddPhotoUrl = () => {
    if (!photoInput.trim()) return;
    setFormData({
      ...formData,
      mediaPhotos: [...(formData.mediaPhotos || []), photoInput.trim()],
    });
    setPhotoInput('');
  };

  const handleRemovePhoto = (idx: number) => {
    const list = [...(formData.mediaPhotos || [])];
    list.splice(idx, 1);
    setFormData({ ...formData, mediaPhotos: list });
  };

  const handleAddVideo = () => {
    if (!videoUrlInput.trim()) {
      setFormError('Wideo faýlyny saýlaň ýa-da YouTube / Vimeo / MP4 salgysyny giriziň.');
      return;
    }
    const validation = validateVideoSource(videoUrlInput);
    if (!validation.isValid) {
      setFormError(validation.error || 'Wideo salgysy nädogry!');
      return;
    }
    setFormError(null);
    const vid: MemorialVideo = {
      id: `vid-${Date.now()}`,
      title: videoTitleInput.trim() || 'Sylaglandyryş pursaty',
      url: validation.normalizedUrl,
      duration: videoDurationInput.trim() || '05:30',
      thumbnailUrl: videoThumbInput.trim() || validation.autoThumbnailUrl || undefined,
      description: videoDescInput.trim() || undefined,
    };
    setFormData({
      ...formData,
      mediaVideos: [...(formData.mediaVideos || []), vid],
    });
    setVideoTitleInput('');
    setVideoUrlInput('');
    setVideoDurationInput('05:30');
    setVideoThumbInput('');
    setVideoDescInput('');
  };

  const handleRemoveVideo = (idx: number) => {
    const list = [...(formData.mediaVideos || [])];
    list.splice(idx, 1);
    setFormData({ ...formData, mediaVideos: list });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title) {
      setFormError('Bäsleşigiň ady hökmany ýazylmaly!');
      return;
    }
    if (isUploadingCover || isUploadingMediaPhotos || isUploadingCompVideo) {
      setFormError('Faýl heniz serwere ýüklenýär, biraz garaşyň...');
      return;
    }
    setFormError(null);
    setSaving(true);
    try {
      const finalAward = hasOverallAward
        ? (formData.mainAward || 'I orun (Altyn)')
        : 'Umumy orun ýok (Diňe şahsy baýraklar)';

      await onSave({
        ...formData,
        hasOverallAward,
        mainAward: finalAward as AwardType,
      } as Competition);
    } catch (err: any) {
      setFormError(err?.message || 'Bäsleşik maglumatlaryny ýatda saklap bolmady!');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      size="3xl"
      ariaLabel={competition ? 'Bäsleşigiň Maglumatlaryny Düzetmek' : 'Täze Bäsleşik / Olimpiada Goşmak'}
    >
      <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-neutral-100 dark:border-neutral-800 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Trophy className="w-5 h-5 text-emerald-600 shrink-0" />
          <h3 className="text-xl font-bold text-neutral-900 dark:text-neutral-100 font-display truncate">
            {competition ? 'Bäsleşigiň Maglumatlaryny Düzetmek' : 'Täze Bäsleşik / Olimpiada Goşmak'}
          </h3>
        </div>
        <ModalCloseButton onClose={onClose} />
      </div>

      <div className="overflow-y-auto flex-1 p-6">
        {/* 3-day Alert Banner inside modal if competition is urgent */}
        {daysRemaining >= 0 && daysRemaining <= 3 && (
          <div className="mb-4 p-3.5 bg-gradient-to-r from-amber-500/15 via-rose-500/15 to-amber-500/15 border border-amber-500/40 rounded-xl flex items-center justify-between gap-3 animate-fade-in">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 animate-bounce" />
              <div>
                <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                  <span>HOWLY DUÝDURYŞ: Başlamagyna {daysRemaining === 0 ? 'Şugün!' : `${daysRemaining} gün galdy!`}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-600 text-white animate-pulse">
                    GOLAÝLAŞÝAR
                  </span>
                </span>
                <p className="text-[11px] text-neutral-600 dark:text-neutral-400 mt-0.5">
                  Gatnaşyjy toparlaryň sanawyny, ýadygärlik wideo/surat resminamalaryny we baýraklary barlaň.
                </p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/60 px-2 py-1 rounded-md shrink-0">
              {formData.date}
            </span>
          </div>
        )}

        {formError && (
          <div className="mb-4 p-2.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-lg text-rose-700 dark:text-rose-300 text-xs font-semibold">
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Title */}
          <div>
            <label className="block text-neutral-600 dark:text-neutral-300 font-semibold mb-1">
              Bäsleşigiň doly ady *
            </label>
            <input
              type="text"
              required
              placeholder="Mysal: Halkara Matematika Olimpiadasy (IMC 2026)"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full p-2.5 bg-neutral-50 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-neutral-100 font-medium"
            />
          </div>

          {/* Level & Dynamic Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-neutral-600 dark:text-neutral-300 font-semibold mb-1">
                Derejesi *
              </label>
              <select
                value={formData.level}
                onChange={(e) => setFormData({ ...formData, level: e.target.value as CompetitionLevel })}
                className="w-full p-2.5 bg-neutral-50 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-neutral-100 cursor-pointer"
              >
                <option value="Halkara">Halkara</option>
                <option value="Döwlet">Döwlet</option>
                <option value="ÝOJ-ara">ÝOJ-ara</option>
                <option value="Uniwersitet içi">Uniwersitet içi</option>
                <option value="Welaýat">Welaýat</option>
              </select>
            </div>

            <div>
              <label className="block text-neutral-600 dark:text-neutral-300 font-semibold mb-1">
                Ugry / Kategoriýasy *
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full p-2.5 bg-neutral-50 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-neutral-100 cursor-pointer"
              >
                {formData.category && !categories.some((c) => c.name === formData.category) && (
                  <option value={formData.category}>{formData.category}</option>
                )}
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Date, Format, Flexible Award Toggle */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-neutral-600 dark:text-neutral-300 font-semibold mb-1">
                Geçirilýän senesi *
              </label>
              <input
                type="date"
                required
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="w-full p-2.5 bg-neutral-50 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-neutral-100"
              />
            </div>

            <div>
              <label className="block text-neutral-600 dark:text-neutral-300 font-semibold mb-1">
                Görnüşi *
              </label>
              <select
                value={formData.format}
                onChange={(e) => setFormData({ ...formData, format: e.target.value as CompetitionFormat })}
                className="w-full p-2.5 bg-neutral-50 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-neutral-100 cursor-pointer"
              >
                <option value="Ýeke-täk">Ýeke-täk</option>
                <option value="Toparlaýyn">Toparlaýyn</option>
              </select>
            </div>

            {/* Flexible Award selection */}
            <div>
              <label className="block text-neutral-600 dark:text-neutral-300 font-semibold mb-1">
                Ýaryşa umumy orun berildimi?
              </label>
              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="hasOverallAwardCheck"
                  checked={hasOverallAward}
                  onChange={(e) => setHasOverallAward(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
                <label htmlFor="hasOverallAwardCheck" className="text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
                  {hasOverallAward ? 'Hawa, umumy topar sylagy bar' : 'Ýok (Diňe talyba berildi)'}
                </label>
              </div>
            </div>
          </div>

          {hasOverallAward && (
            <div>
              <label className="block text-neutral-600 dark:text-neutral-300 font-semibold mb-1">
                Alan esasy umumy sylagy
              </label>
              <select
                value={formData.mainAward}
                onChange={(e) => setFormData({ ...formData, mainAward: e.target.value as AwardType })}
                className="w-full p-2.5 bg-neutral-50 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-neutral-100 cursor-pointer"
              >
                <option value="Gran-Pri">Gran-Pri</option>
                <option value="I orun (Altyn)">I orun (Altyn)</option>
                <option value="II orun (Kümüş)">II orun (Kümüş)</option>
                <option value="III orun (Bürünç)">III orun (Bürünç)</option>
                <option value="Hormat haty">Hormat haty</option>
                <option value="Ýörite baýrak">Ýörite baýrak</option>
              </select>
            </div>
          )}

          {/* Location, Organizer, Certificate Number */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-neutral-600 dark:text-neutral-300 font-semibold mb-1">
                Geçirilen ýeri / Şäher
              </label>
              <input
                type="text"
                placeholder="Aşgabat, Oguz han uniwersiteti"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="w-full p-2.5 bg-neutral-50 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-neutral-100"
              />
            </div>

            <div>
              <label className="block text-neutral-600 dark:text-neutral-300 font-semibold mb-1">
                Guramaçy
              </label>
              <input
                type="text"
                placeholder="Türkmenistanyň Bilim ministrligi"
                value={formData.organizer}
                onChange={(e) => setFormData({ ...formData, organizer: e.target.value })}
                className="w-full p-2.5 bg-neutral-50 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-neutral-100"
              />
            </div>

            <div>
              <label className="block text-neutral-600 dark:text-neutral-300 font-semibold mb-1">
                Şahadatnama / Diplom belgisi
              </label>
              <input
                type="text"
                placeholder="TKM-OLYMP-2026-088"
                value={formData.certificateNumber || ''}
                onChange={(e) => setFormData({ ...formData, certificateNumber: e.target.value })}
                className="w-full p-2.5 bg-neutral-50 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-neutral-100 font-mono"
              />
            </div>
          </div>

          {/* Supervisor Selection */}
          <div>
            <label className="block text-neutral-600 dark:text-neutral-300 font-semibold mb-1">
              Ýolbaşçy mugallymy saýlaň
            </label>
            <select
              value={formData.supervisorId}
              onChange={(e) => {
                const sId = e.target.value;
                const sup = supervisors.find((s) => s.id === sId);
                setFormData({
                  ...formData,
                  supervisorId: sId,
                  supervisorName: sup ? `${sup.lastName} ${sup.firstName}` : '',
                });
              }}
              className="w-full p-2.5 bg-neutral-50 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-neutral-100 cursor-pointer"
            >
              {supervisors.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.lastName} {s.firstName} ({s.academicTitle || s.groupName})
                </option>
              ))}
            </select>
          </div>

          {/* Description */}
          <div>
            <label className="block text-neutral-600 dark:text-neutral-300 font-semibold mb-1">
              Bäsleşik barada giňişleýin düşündiriş
            </label>
            <textarea
              rows={2}
              placeholder="Bäsleşigiň maksady, ugurlary we gazanylan üstünlikler barada..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full p-2.5 bg-neutral-50 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-neutral-100"
            />
          </div>

          {/* Cover Image Upload Section */}
          <div className="p-3.5 bg-neutral-50 dark:bg-neutral-800/70 border border-neutral-200 dark:border-neutral-700 rounded-xl space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-emerald-600" />
                <span>Bäsleşigiň Esasy Ýüzlük Suraty (Cover Image)</span>
              </label>
              <button
                type="button"
                onClick={() => setShowCoverUrlInput(!showCoverUrlInput)}
                className="text-[11px] text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer font-medium"
              >
                {showCoverUrlInput ? 'Faýldan saýlamak' : 'Ýa-da URL salgysy'}
              </button>
            </div>

            <input
              type="file"
              ref={coverFileInputRef}
              accept="image/*"
              onChange={handleCoverFileChange}
              className="hidden"
            />

            {!showCoverUrlInput ? (
              <div className="flex items-center gap-3">
                <div className="w-20 h-14 rounded-xl overflow-hidden border-2 border-emerald-500/40 bg-neutral-100 dark:bg-neutral-900 shrink-0 shadow-xs">
                  {formData.imageUrl ? (
                    <img
                      src={formData.imageUrl}
                      alt="Ýüzlük"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-neutral-400 text-[10px]">
                      Surat ýok
                    </div>
                  )}
                </div>

                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isUploadingCover}
                      onClick={() => coverFileInputRef.current?.click()}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer text-xs shadow-2xs"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isUploadingCover ? 'Ýüklenilýär...' : 'Surat Faýlyny Saýlaň'}</span>
                    </button>
                    {formData.imageUrl && (
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, imageUrl: '' }))}
                        className="px-2 py-1 text-neutral-500 hover:text-rose-600 text-xs cursor-pointer"
                      >
                        Aýyr
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Bäsleşigiň kartoçkasynda we sahypasynda görkeziljek esasy surat
                  </p>
                </div>
              </div>
            ) : (
              <input
                type="text"
                placeholder="https://... ýa-da surat salgysy"
                value={formData.imageUrl}
                onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                className="w-full p-2 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 text-xs"
              />
            )}
          </div>

          {/* Gatnaşan Talyplar Bölümi (Medallar & Baýraklar boýunça) */}
          <div className="space-y-3 pt-2 border-t border-neutral-200 dark:border-neutral-800">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-bold text-neutral-800 dark:text-neutral-200">
                  Gatnaşan Talyplar we Alan Orunlary (Medallar)
                </span>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Talyplary saýlaň, gazanan ornuny (Altyn, Kümüş, Bürünç, Gran-Pri) we topardaky roluny giriziň
                </p>
              </div>
              <button
                type="button"
                onClick={addParticipant}
                className="px-3 py-1.5 bg-emerald-600 text-white font-semibold rounded-lg hover:bg-emerald-700 transition-colors flex items-center gap-1 cursor-pointer shadow-xs text-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                Talyp goşmak
              </button>
            </div>

            <div className="space-y-2.5">
              {formData.participants?.map((part, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-neutral-50 dark:bg-neutral-800/80 rounded-xl border border-neutral-200 dark:border-neutral-700 space-y-2"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    {/* Student dropdown */}
                    <div className="sm:col-span-6">
                      <select
                        value={part.studentId}
                        onChange={(e) => {
                          const st = students.find((s) => s.id === e.target.value);
                          updateParticipant(idx, {
                            studentId: e.target.value,
                            studentName: st ? `${st.lastName} ${st.firstName}` : '',
                          });
                        }}
                        className="w-full p-2 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 text-xs"
                      >
                        {students.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.lastName} {st.firstName} ({st.type === 'gutaran' ? 'Uçurym' : st.groupName})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Award */}
                    <div className="sm:col-span-5">
                      <select
                        value={part.award}
                        onChange={(e) => updateParticipant(idx, { award: e.target.value as AwardType })}
                        className="w-full p-2 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 text-xs font-semibold"
                      >
                        <option value="Gran-Pri">Gran-Pri</option>
                        <option value="I orun (Altyn)">I orun (Altyn)</option>
                        <option value="II orun (Kümüş)">II orun (Kümüş)</option>
                        <option value="III orun (Bürünç)">III orun (Bürünç)</option>
                        <option value="Hormat haty">Hormat haty</option>
                        <option value="Ýörite baýrak">Ýörite baýrak</option>
                      </select>
                    </div>

                    {/* Delete button */}
                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => removeParticipant(idx)}
                        className="p-1.5 text-neutral-400 hover:text-rose-600 transition-colors cursor-pointer"
                        title="Aýyrmak"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Optional place description & role in team */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-neutral-200/60 dark:border-neutral-700/60">
                    <input
                      type="text"
                      placeholder="Düşündiriş (mysal: 1-nji orun, Altyn medal)"
                      value={part.placeDescription || ''}
                      onChange={(e) => updateParticipant(idx, { placeDescription: e.target.value })}
                      className="w-full p-1.5 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Topardaky orny (mysal: Topar kapitany, Algoritmist)"
                      value={part.roleInTeam || ''}
                      onChange={(e) => updateParticipant(idx, { roleInTeam: e.target.value })}
                      className="w-full p-1.5 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Memorial Photos Section with File & URL Upload */}
          <div className="space-y-3 pt-3 border-t border-neutral-200 dark:border-neutral-800">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-bold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                  <Camera className="w-4 h-4 text-emerald-600" />
                  <span>Sylaglandyryşyň Ýadygärlik Suratlary ({formData.mediaPhotos?.length || 0})</span>
                </h4>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Dabaraly pursatlaryň suratlaryny kompýuterden ýa-da internet salgysyndan goşuň
                </p>
              </div>

              <input
                type="file"
                multiple
                ref={mediaPhotosFileInputRef}
                accept="image/*"
                onChange={handleMediaPhotosFileChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => mediaPhotosFileInputRef.current?.click()}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold flex items-center gap-1 text-xs cursor-pointer shadow-2xs"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Surat Faýllaryny Ýükle</span>
              </button>
            </div>

            {/* URL input fallback */}
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="https://... ýa-da surat salgysyny elden giriziň"
                value={photoInput}
                onChange={(e) => setPhotoInput(e.target.value)}
                className="flex-1 p-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 text-xs"
              />
              <button
                type="button"
                onClick={handleAddPhotoUrl}
                className="px-3 py-2 bg-neutral-200 dark:bg-neutral-700 hover:bg-neutral-300 dark:hover:bg-neutral-600 text-neutral-800 dark:text-neutral-200 rounded-lg font-semibold shrink-0 cursor-pointer text-xs"
              >
                URL goş
              </button>
            </div>

            {/* Thumbnails grid */}
            {formData.mediaPhotos && formData.mediaPhotos.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 pt-1">
                {formData.mediaPhotos.map((photo, pIdx) => (
                  <div
                    key={pIdx}
                    className="relative group aspect-square rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-900 shadow-2xs"
                  >
                    <img
                      src={photo}
                      alt={`Surat ${pIdx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(pIdx)}
                      className="absolute top-1 right-1 p-1 rounded-md bg-rose-600 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-rose-700 cursor-pointer shadow-xs"
                      title="Aýyrmak"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Memorial Videos Section with File & URL Upload */}
          <div className="space-y-3 pt-3 border-t border-neutral-200 dark:border-neutral-800">
            <div>
              <h4 className="font-bold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                <Video className="w-4 h-4 text-rose-600" />
                <span>Sylaglandyryşyň Wideo Ýazgylary ({formData.mediaVideos?.length || 0})</span>
              </h4>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                Sylag gowşurylyş wideo ýazgylaryny (YouTube, MP4 ýa-da wideo faýly) goşuň
              </p>
            </div>

            {/* Hidden file inputs for video & thumb (Uploads via /api/upload) */}
            <input
              type="file"
              ref={compVideoFileRef}
              accept="video/*"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const check = validateUploadFile(file, ['.mp4', '.webm', '.mov', '.m4v', '.ogg', '.ogv'], 50);
                if (!check.valid) {
                  setFormError(check.error || 'Rugsat berilmeýän wideo faýly.');
                  e.target.value = '';
                  return;
                }
                if (!videoTitleInput) {
                  setVideoTitleInput(file.name.replace(/\.[^/.]+$/, ''));
                }
                setIsUploadingCompVideo(true);
                setFormError(null);
                try {
                  const res = await uploadStaticFile(file, 'video', formData.id);
                  const targetUrl = res.url || `/uploads/${res.file?.filename}`;
                  setVideoUrlInput(targetUrl);
                } catch (err: any) {
                  setFormError(`Wideo ýüklenende ýalňyşlyk: ${err?.message || 'Faýl kabul edilmedi'}`);
                } finally {
                  setIsUploadingCompVideo(false);
                  e.target.value = '';
                }
              }}
              className="hidden"
            />

            <input
              type="file"
              ref={compVideoThumbFileRef}
              accept="image/*"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try {
                  const res = await uploadStaticFile(file, 'media', formData.id);
                  const targetUrl = res.url || `/uploads/${res.file?.filename}`;
                  setVideoThumbInput(targetUrl);
                } catch {
                  const reader = new FileReader();
                  reader.onload = (event) => {
                    setVideoThumbInput(event.target?.result as string);
                  };
                  reader.readAsDataURL(file);
                } finally {
                  e.target.value = '';
                }
              }}
              className="hidden"
            />

            <div className="p-3.5 bg-neutral-50 dark:bg-neutral-800/60 rounded-xl border border-neutral-200 dark:border-neutral-700 space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Wideo ady (mysal: Dabaraly Kubok Gowşurylyşy)"
                  value={videoTitleInput}
                  onChange={(e) => setVideoTitleInput(e.target.value)}
                  className="p-2 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 text-xs font-medium"
                />

                <input
                  type="text"
                  placeholder="Dowamlylygy (mysal: 05:45)"
                  value={videoDurationInput}
                  onChange={(e) => setVideoDurationInput(e.target.value)}
                  className="p-2 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 text-xs font-mono"
                />
              </div>

              {/* Video file picker (primary) + external video URL validation */}
              <div className="space-y-2">
                <label className="text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 block">
                  Wideo Faýly (MP4/WebM) ýa-da YouTube / Vimeo Salgysy *
                </label>
                <div
                  onClick={() => compVideoFileRef.current?.click()}
                  className="border-2 border-dashed border-rose-500/40 hover:border-rose-600 rounded-xl p-2.5 bg-white dark:bg-neutral-900 cursor-pointer transition-all flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 flex items-center justify-center shrink-0">
                      <Video className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-medium text-neutral-800 dark:text-neutral-200 truncate">
                      {isUploadingCompVideo
                        ? 'Wideo serwere ýüklenilýär...'
                        : videoUrlInput.startsWith('/uploads/')
                        ? 'Wideo faýly saýlandy'
                        : 'Kompýuterden wideo saýlaň (MP4, WebM)'}
                    </span>
                  </div>
                  <span className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold shrink-0 cursor-pointer">
                    {isUploadingCompVideo ? 'Ýüklenýär...' : 'Faýl Saýla'}
                  </span>
                </div>

                <input
                  type="text"
                  placeholder="Ýa-da YouTube / Vimeo / MP4 salgysy (https://www.youtube.com/watch?v=...)"
                  value={videoUrlInput}
                  onChange={(e) => setVideoUrlInput(e.target.value)}
                  className="w-full p-2 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 text-xs font-mono"
                />

                {videoUrlInput.trim() && (() => {
                  const check = validateVideoSource(videoUrlInput);
                  return (
                    <div className={`text-[11px] font-semibold ${check.isValid ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                      {check.isValid ? `✓ ${check.label} tassyklandy` : `✕ ${check.error || check.label}`}
                    </div>
                  );
                })()}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {/* Thumbnail file picker (primary) */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 block">
                    Örtük Suraty (Thumbnail)
                  </label>
                  <div
                    onClick={() => compVideoThumbFileRef.current?.click()}
                    className="border-2 border-dashed border-neutral-300 dark:border-neutral-700 hover:border-emerald-500 rounded-xl p-2 bg-white dark:bg-neutral-900 cursor-pointer transition-all flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <Camera className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300 truncate">
                        {videoThumbInput ? 'Surat saýlandy' : 'Surat faýlyny saýlaň'}
                      </span>
                    </div>
                    <span className="px-2 py-0.5 bg-neutral-200 dark:bg-neutral-700 hover:bg-neutral-300 text-neutral-800 dark:text-neutral-200 rounded-md text-xs font-medium shrink-0">
                      Saýla
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 block">
                    Gysgaça düşündiriş
                  </span>
                  <input
                    type="text"
                    placeholder="Wideo barada düşündiriş..."
                    value={videoDescInput}
                    onChange={(e) => setVideoDescInput(e.target.value)}
                    className="w-full p-2 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={handleAddVideo}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold flex items-center gap-1.5 cursor-pointer text-xs shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Wideony Bäsleşige Goş</span>
                </button>
              </div>
            </div>

            {/* List of videos */}
            {formData.mediaVideos && formData.mediaVideos.length > 0 && (
              <div className="space-y-2 pt-1">
                {formData.mediaVideos.map((video, vIdx) => (
                  <div
                    key={vIdx}
                    className="flex items-center justify-between p-2.5 bg-neutral-50 dark:bg-neutral-800/80 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-12 h-8 rounded-md bg-neutral-900 overflow-hidden shrink-0 relative flex items-center justify-center">
                        {video.thumbnailUrl ? (
                          <img
                            src={video.thumbnailUrl}
                            alt={video.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Film className="w-4 h-4 text-neutral-400" />
                        )}
                        <Play className="w-3 h-3 text-white absolute fill-white" />
                      </div>
                      <div className="min-w-0">
                        <span className="font-bold text-neutral-900 dark:text-neutral-100 block truncate">
                          {video.title}
                        </span>
                        <div className="flex items-center gap-2 text-[10px] text-neutral-400">
                          {video.duration && <span>Dowamlylygy: {video.duration}</span>}
                          <span className="truncate max-w-[150px] font-mono">{video.url}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveVideo(vIdx)}
                      className="p-1.5 text-neutral-400 hover:text-rose-600 transition-colors cursor-pointer"
                      title="Wideony aýyrmak"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex justify-end gap-2.5 pt-4 border-t border-neutral-200 dark:border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl font-semibold cursor-pointer"
            >
              Ýatyr
            </button>
            <button
              type="submit"
              disabled={saving || isUploadingCover || isUploadingMediaPhotos || isUploadingCompVideo}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-xl font-bold shadow-md cursor-pointer flex items-center gap-2"
            >
              <Trophy className="w-4 h-4" />
              <span>
                {saving
                  ? 'Ýatda saklanýar...'
                  : isUploadingCover || isUploadingMediaPhotos || isUploadingCompVideo
                  ? 'Faýl ýüklenýär...'
                  : 'Ýatda Sakla'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
};
