export type PersonType = 'talyp' | 'mugallym' | 'gutaran' | 'isgar';

export type CompetitionLevel = 
  | 'Halkara'
  | 'Döwlet'
  | 'ÝOJ-ara'
  | 'Uniwersitet içi'
  | 'Welaýat';

export type AwardType =
  | 'Gran-Pri'
  | 'I orun (Altyn)'
  | 'II orun (Kümüş)'
  | 'III orun (Bürünç)'
  | 'Hormat haty'
  | 'Ýörite baýrak'
  | 'Umumy orun ýok (Diňe şahsy baýraklar)';

export type CompetitionFormat = 'Ýeke-täk' | 'Toparlaýyn';

export interface Category {
  id: string;
  name: string;
  description?: string;
}

export interface Faculty {
  id: string;
  name: string;
  shortCode?: string;
  description?: string;
}

export type ResearchStatus = 'dowam_edyar' | 'tamamlan';

export interface Person {
  id: string;
  type: PersonType; // 'talyp' | 'mugallym' | 'gutaran'
  firstName: string; // Ady
  lastName: string; // Familiýasy
  fatherName?: string; // Atasynyň ady
  photoUrl: string; // Suraty
  course?: number; // Okaýan kursy (1, 2, 3, 4, 5) - Talyplar üçin
  groupName: string; // Okaýan topary (mysal: "301-nji topar") ýa-da Kafedrasy (Mugallymlar üçin)
  faculty: string; // Fakulteti
  university: string; // ÝOJ / Okuw mekdebi
  academicTitle?: string; // Mugallymlar üçin: Uly mugallym, Kafedra müdiri, Dosent, Professor
  graduationYear?: number; // Okuwy gutaranlar üçin: Gutaran ýyly (mysal: 2024)
  graduationAcademicYear?: string; // Haýsy okuw ýylynda tamamlandygy (mysal: "2023-2024")
  currentWorkplace?: string; // Okuwy gutaranlar üçin: Häzirki işleýän ýeri we wezipesi
  isResearcher?: boolean; // Okuwda ylmy işleri alyp barýan ýa-da öň alyp baran şahs
  researchStatus?: ResearchStatus | ''; // 'dowam_edyar' | 'tamamlan'
  scientificDegree?: string; // Ylmy derejesi (t.y.d., t.y.k., f.-m.y.k., Magistr we ş.m.)
  researchTopic?: string; // Ylmy işiniň ugry / temasy
  researchResults?: string; // Ylmy işleriniň netijeleri
  publicationsCount?: number; // Ylmy makala / tezis sany
  patentsCount?: number; // Patent / awtorlyk şahadatnamasy sany
  bio?: string;
  email?: string;
  phone?: string;
  points: number; // Reýting baly
  goldMedals: number;
  silverMedals: number;
  bronzeMedals: number;
  totalAwards: number;
  createdAt: string;
}

export interface CompetitionParticipant {
  id?: string;
  competitionId?: string;
  studentId: string;
  studentName: string;
  award: AwardType;
  score?: number;
  placeDescription?: string; // mysal: "1-nji orun, Absolýut çempion"
  roleInTeam?: string; // Toparlaýyn bolsa: "Topar baştutany", "Algoritmist"
}

export interface MemorialVideo {
  id?: string;
  title: string;
  url: string;
  thumbnailUrl?: string;
  duration?: string;
  date?: string;
  competitionTitle?: string;
  description?: string;
}

export type NotificationType = 'competition_added' | 'award_ceremony' | 'ranking_update' | 'announcement';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  targetRole?: 'all' | 'talyp' | 'mugallym';
  competitionId?: string;
  competitionTitle?: string;
  imageUrl?: string; // Bildiriş üçin goşulan surat
  createdAt: string;
  isRead: boolean;
  priority?: 'high' | 'normal';
}

export interface Competition {
  id: string;
  title: string; // Bäsleşigiň ady
  level: CompetitionLevel; // Derejesi
  date: string; // Geçirilen senesi (YYYY-MM-DD)
  format: CompetitionFormat; // 'Ýeke-täk' | 'Toparlaýyn'
  category: string; // Dinamik kategoriýa
  location: string; // Geçirilen ýeri
  organizer: string; // Guramaçy
  description: string;
  supervisorId: string; // Ýolbaşçy mugallymyň ID-si
  supervisorName: string; // Ýolbaşçy mugallymyň ady
  mainAward: AwardType; // Alan esasy sylagy ýa-da 'Umumy orun ýok (Diňe şahsy baýraklar)'
  hasOverallAward?: boolean; // Ýaryşyň özüne aýratyn sylag berlenmi ýa-da ýok
  participants: CompetitionParticipant[]; // Gatnaşan talyplar we orunlary
  imageUrl?: string;
  certificateNumber?: string;
  mediaPhotos?: string[]; // Sylaglandyryşyň ýadygärlik suratlary
  mediaVideos?: MemorialVideo[]; // Sylaglandyryşyň ýadygärlik wideolary
  createdAt: string;
}

export interface LeaderboardStudent {
  rank: number;
  id: string;
  type: PersonType;
  fullName: string;
  groupName: string;
  course?: number;
  graduationYear?: number;
  graduationAcademicYear?: string;
  faculty: string;
  photoUrl: string;
  goldCount: number;
  silverCount: number;
  bronzeCount: number;
  totalCompetitions: number;
  points: number;
  highestAward: string;
}

export interface LeaderboardSupervisor {
  rank: number;
  id: string;
  fullName: string;
  academicTitle?: string;
  department: string;
  photoUrl: string;
  mentoredStudentsCount: number;
  goldCount: number;
  silverCount: number;
  bronzeCount: number;
  points: number;
}

export interface StaticFileRecord {
  id: string;
  original_name: string;
  filename: string;
  file_path: string;
  mime_type: string;
  size_bytes: number;
  category: string;
  entity_id?: string;
  created_at: string;
}

export type ExemplaryScope = 'talyp' | 'topar';

export interface ExemplaryCondition {
  id: string;
  contestId: string;
  orderIndex: number;
  title: string;
  description?: string;
  maxPoints: number;
}

export interface ExemplaryEntry {
  id: string;
  contestId: string;
  entryType: ExemplaryScope;
  personId?: string;
  name: string;
  faculty: string;
  courseOrYear?: string;
  supervisorName?: string;
  memberSummary?: string;
  photoUrl?: string;
  conditionScores: Record<string, number>;
  totalPoints: number;
  notes?: string;
  createdAt: string;
}

export interface ExemplaryContest {
  id: string;
  title: string;
  scope: ExemplaryScope;
  academicYear: string;
  date: string;
  location: string;
  description: string;
  isActive: boolean;
  conditions: ExemplaryCondition[];
  entries: ExemplaryEntry[];
  createdAt: string;
}

export type StudentWorkType = 'diplom' | 'yyllyk';

export interface StudentWork {
  id: string;
  workType: StudentWorkType; // 'diplom' | 'yyllyk'
  studentId?: string; // Saýlanan talyp ID-si (hökmany däl)
  studentName: string; // Kim taýýarlan
  studentGroup?: string; // Topary ýa-da kursy
  faculty?: string; // Fakulteti
  supervisorId?: string; // Ýlmy ýolbaşçynyň ID-si (hökmany däl)
  supervisorName: string; // Ylmy ýolbaşçysy
  academicYear: string; // Ýyly (mysal: '2025-2026' ýa-da '2026')
  topic: string; // Temasy
  subject: string; // Sapagy
  grade: string; // Bahasy (mysal: '5 (Örän gowy)')
  fileUrl?: string; // Ýüklenen faýl salgysy
  fileName?: string; // Faýlyň asyl ady
  summary: string; // Gysgaça mazmuny
  createdAt: string;
}
