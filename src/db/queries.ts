import { asc, desc, eq, inArray, sql } from 'drizzle-orm';
import path from 'path';
import fs from 'fs';
import { db, sqlite, uploadsDir, ensureDatabaseTables } from './index';
import {
  people,
  categories,
  faculties,
  competitions,
  competitionParticipants,
  appSettings,
  staticFiles,
  notifications,
  exemplaryContests,
  exemplaryConditions,
  exemplaryEntries,
  studentWorks,
} from './schema';
import type {
  Person,
  Competition,
  Category,
  Faculty,
  AppNotification,
  StaticFileRecord,
  AwardType,
  CompetitionLevel,
  CompetitionFormat,
  PersonType,
  NotificationType,
  MemorialVideo,
  ExemplaryContest,
  ExemplaryCondition,
  ExemplaryEntry,
  ExemplaryScope,
  ResearchStatus,
  StudentWork,
  StudentWorkType,
} from '../types';

const PUBLIC_SETTING_KEYS = new Set(['main_hero_image', 'system_logo_url']);
const INTERNAL_AUTH_KEYS = new Set(['admin_password_hash', 'admin_username']);
const DEFAULT_HERO_IMAGE = '/src/assets/images/hero_students_award_1791991763853.jpg';
const DEFAULT_SYSTEM_LOGO = '/assets/images/goreldeli_logo.png';

export function isPublicSettingKey(key: string): boolean {
  return PUBLIC_SETTING_KEYS.has(key);
}

export function isProtectedAuthSettingKey(key: string): boolean {
  return INTERNAL_AUTH_KEYS.has(key);
}

export function initAndSeedDatabase(): void {
  ensureDatabaseTables();

  const countRow = db
    .select({ count: sql<number>`count(*)` })
    .from(people)
    .get();

  if (!countRow || countRow.count === 0) {
    seedDatabase();
  }

  // Backfill graduationAcademicYear for any existing graduated alumni rows missing it
  db.transaction((tx) => {
    const alumniRows = tx
      .select({
        id: people.id,
        graduationYear: people.graduationYear,
        graduationAcademicYear: people.graduationAcademicYear,
      })
      .from(people)
      .where(eq(people.type, 'gutaran'))
      .all();

    for (const row of alumniRows) {
      if (!row.graduationAcademicYear) {
        const y = row.graduationYear || 2024;
        const acad = `${y - 1}-${y}`;
        tx.update(people)
          .set({ graduationAcademicYear: acad })
          .where(eq(people.id, row.id))
          .run();
      }
    }
  });

  // Seed multi-year alumni examples once for existing databases so graduation academic years are represented
  const alumniSeedFlag = getSettingValue('alumni_multi_year_seeded_v1');
  if (!alumniSeedFlag) {
    seedAdditionalAlumniOnce();
    setSettingValue('alumni_multi_year_seeded_v1', '1');
  }

  // Seed scientific researchers (staff only, no olympiad metrics) once
  const researchersSeedFlag = getSettingValue('researchers_seeded_v1');
  if (!researchersSeedFlag) {
    seedScientificResearchersOnce();
    setSettingValue('researchers_seeded_v1', '1');
  }

  // Migrate existing DB so researchers are staff ('isgar'), never students, and have 0 olympiad scores
  const researchersStaffV2Flag = getSettingValue('researchers_staff_v2');
  if (!researchersStaffV2Flag) {
    fixResearchersAsStaffV2();
    setSettingValue('researchers_staff_v2', '1');
  }

  // Seed sample Göreldeli Topar / Göreldeli Talyp contests if table is empty
  const exemplaryCount = db
    .select({ count: sql<number>`count(*)` })
    .from(exemplaryContests)
    .get();
  if (!exemplaryCount || exemplaryCount.count === 0) {
    seedExemplaryContests();
  }

  // Seed sample Diplom & Ýyllyk student works if table is empty
  const worksCount = db
    .select({ count: sql<number>`count(*)` })
    .from(studentWorks)
    .get();
  if (!worksCount || worksCount.count === 0) {
    seedStudentWorks();
  }

  const heroSetting = db
    .select({ value: appSettings.value })
    .from(appSettings)
    .where(eq(appSettings.key, 'main_hero_image'))
    .get();

  if (!heroSetting) {
    db.insert(appSettings)
      .values({
        key: 'main_hero_image',
        value: DEFAULT_HERO_IMAGE,
        updatedAt: new Date().toISOString(),
      })
      .onConflictDoUpdate({
        target: appSettings.key,
        set: {
          value: DEFAULT_HERO_IMAGE,
          updatedAt: new Date().toISOString(),
        },
      })
      .run();
  }

  const logoSetting = db
    .select({ value: appSettings.value })
    .from(appSettings)
    .where(eq(appSettings.key, 'system_logo_url'))
    .get();

  if (!logoSetting || !logoSetting.value.trim()) {
    db.insert(appSettings)
      .values({
        key: 'system_logo_url',
        value: DEFAULT_SYSTEM_LOGO,
        updatedAt: new Date().toISOString(),
      })
      .onConflictDoUpdate({
        target: appSettings.key,
        set: {
          value: DEFAULT_SYSTEM_LOGO,
          updatedAt: new Date().toISOString(),
        },
      })
      .run();
  }
}

function seedAdditionalAlumniOnce(): void {
  const extraAlumni = [
    {
      id: 'p-alumni-2',
      type: 'gutaran',
      firstName: 'Maral',
      lastName: 'Orazowa',
      fatherName: 'Geldiýewna',
      photoUrl: '/src/assets/images/robotics_contest_1791991765693.jpg',
      course: null,
      groupName: 'Öňki 501-nji topar',
      faculty: 'Kiberfiziki ulgamlar we robototehnika fakulteti',
      university: 'Türkmenistanyň Oguz han adyndaky Inžener-tehnologiýalar uniwersiteti',
      academicTitle: null,
      graduationYear: 2025,
      graduationAcademicYear: '2024-2025',
      currentWorkplace: 'Türkmenistanyň Ylymlar akademiýasy, Tehnologiýalar merkezi — kiçi ylmy işgär',
      bio: '2024–2025-nji okuw ýylynyň uçurymy. Robototehnika we emeli aň taslamalary boýunça döwlet bäsleşikleriniň ýeňijisi.',
      email: 'maral.orazowa@techcenter.tm',
      phone: '+993 62 45-78-12',
      points: 100,
      goldMedals: 1,
      silverMedals: 0,
      bronzeMedals: 0,
      totalAwards: 1,
      createdAt: '2025-06-20',
    },
    {
      id: 'p-alumni-3',
      type: 'gutaran',
      firstName: 'Batyr',
      lastName: 'Hojageldiýew',
      fatherName: 'Serdarowiç',
      photoUrl: '/src/assets/images/hero_students_award_1791991763853.jpg',
      course: null,
      groupName: 'Öňki 402-nji topar',
      faculty: 'Amaly matematika we tebigy ylymlar fakulteti',
      university: 'Türkmenistanyň Oguz han adyndaky Inžener-tehnologiýalar uniwersiteti',
      academicTitle: null,
      graduationYear: 2023,
      graduationAcademicYear: '2022-2023',
      currentWorkplace: '«Altyn Asyr» ÝGPJ — Sanly ulgamlar bölüminiň inženeri',
      bio: '2022–2023-nji okuw ýylynyň uçurymy. Amaly matematika we algoritmik programmirleme boýunça bäsleşiklerde baýrakly orunlaryň eýesi.',
      email: 'batyr.h@altynasyr.tm',
      phone: '+993 65 71-22-09',
      points: 60,
      goldMedals: 0,
      silverMedals: 1,
      bronzeMedals: 0,
      totalAwards: 1,
      createdAt: '2023-06-28',
    },
  ];

  db.transaction((tx) => {
    for (const alum of extraAlumni) {
      tx.insert(people).values(alum).onConflictDoNothing().run();
    }
  });
}

const DEFAULT_STAFF_RESEARCHERS = [
  {
    id: 'm-3',
    type: 'isgar',
    firstName: 'Gurbanmyrat',
    lastName: 'Ataýew',
    fatherName: 'Durdyýewiç',
    photoUrl: '/src/assets/images/teacher_mentor_1791991765263.jpg',
    course: null,
    groupName: 'Ylmy-barlag we innowasiýalar bölümi',
    faculty: 'Amaly matematika we tebigy ylymlar fakulteti',
    university: 'Türkmenistanyň Oguz han adyndaky Inžener-tehnologiýalar uniwersiteti',
    academicTitle: 'Baş ylmy işgär, professor',
    graduationYear: null,
    graduationAcademicYear: null,
    currentWorkplace: null,
    isResearcher: 1,
    researchStatus: 'dowam_edyar',
    scientificDegree: 'Fizika-matematika ylymlarynyň doktory (f.-m.y.d.), professor',
    researchTopic: 'Çylşyrymly tehniki ulgamlaryň matematiki modelirlenmesi we kwant hasaplamalary',
    researchResults:
      '3 monografiýa, 42 ylmy makala we 5 döwlet patenti; 6 sany ylymlaryň kandidatyny taýýarlady.',
    publicationsCount: 42,
    patentsCount: 5,
    bio: 'Matematiki modelirleme we sanly hasaplamalar ugrundan ylmy-barlag işlerini alyp barýan baş ylmy işgär.',
    email: 'g.atayew@oguzhan.edu.tm',
    phone: '+993 65 40-50-60',
    points: 0,
    goldMedals: 0,
    silverMedals: 0,
    bronzeMedals: 0,
    totalAwards: 0,
    createdAt: '2023-09-01',
  },
  {
    id: 'i-1',
    type: 'isgar',
    firstName: 'Mergen',
    lastName: 'Aşyrow',
    fatherName: 'Orazowiç',
    photoUrl: '/src/assets/images/teacher_mentor_1791991765263.jpg',
    course: null,
    groupName: 'Kiberhowpsuzlyk ylmy-barlag laboratoriýasy',
    faculty: 'Kompýuter ylymlary we maglumat tehnologiýalary fakulteti',
    university: 'Türkmenistanyň Oguz han adyndaky Inžener-tehnologiýalar uniwersiteti',
    academicTitle: 'Uly ylmy işgär',
    graduationYear: null,
    graduationAcademicYear: null,
    currentWorkplace: null,
    isResearcher: 1,
    researchStatus: 'dowam_edyar',
    scientificDegree: 'Tehnika ylymlarynyň kandidaty (t.y.k.)',
    researchTopic: 'Korporatiw torlarda emeli aň esasyndaky kiberhowpsuzlyk monitoring ulgamy',
    researchResults:
      '16 sany ylmy makala, 2 döwlet patenti; uniwersitetiň «Kiber-Galkan» monitoring ulgamy ornaşdyryldy.',
    publicationsCount: 16,
    patentsCount: 2,
    bio: 'Kiberhowpsuzlyk we ulgamlaýyn tor goragy ugry boýunça häzirki wagtda ylmy-barlag işlerini alyp barýan işgär.',
    email: 'm.asyrow@oguzhan.edu.tm',
    phone: '+993 62 41-52-63',
    points: 0,
    goldMedals: 0,
    silverMedals: 0,
    bronzeMedals: 0,
    totalAwards: 0,
    createdAt: '2024-01-12',
  },
  {
    id: 'i-2',
    type: 'isgar',
    firstName: 'Gülbahar',
    lastName: 'Kakaýewa',
    fatherName: 'Berdiýewna',
    photoUrl: '/src/assets/images/robotics_contest_1791991765693.jpg',
    course: null,
    groupName: 'Robototehnika we mehatronika ylmy merkezi',
    faculty: 'Kiberfiziki ulgamlar we robototehnika fakulteti',
    university: 'Türkmenistanyň Oguz han adyndaky Inžener-tehnologiýalar uniwersiteti',
    academicTitle: 'Alyp baryjy ylmy işgär, dosent',
    graduationYear: null,
    graduationAcademicYear: null,
    currentWorkplace: null,
    isResearcher: 1,
    researchStatus: 'dowam_edyar',
    scientificDegree: 'Tehnika ylymlarynyň kandidaty (t.y.k.), dosent',
    researchTopic: 'Awtonom oba hojalyk robotlarynda sensor maglumatlaryny intellektual işlemek',
    researchResults:
      '21 ylmy makala, 3 oýlap tapyş patenti; akylly suwaryş we monitoring robotynyň prototipi taýýarlanyldy.',
    publicationsCount: 21,
    patentsCount: 3,
    bio: 'Robototehnika we mehatronika ugry boýunça amaly ylmy taslamalary alyp barýan ylmy işgär.',
    email: 'g.kakayewa@oguzhan.edu.tm',
    phone: '+993 64 33-21-90',
    points: 0,
    goldMedals: 0,
    silverMedals: 0,
    bronzeMedals: 0,
    totalAwards: 0,
    createdAt: '2024-03-05',
  },
  {
    id: 'i-3',
    type: 'isgar',
    firstName: 'Batyr',
    lastName: 'Geldiýew',
    fatherName: 'Nuryýewiç',
    photoUrl: '/src/assets/images/teacher_mentor_1791991765263.jpg',
    course: null,
    groupName: 'Gaýtadan dikeldilýän energiýa laboratoriýasy',
    faculty: 'Himiýa we nano-tehnologiýalar fakulteti',
    university: 'Türkmenistanyň Oguz han adyndaky Inžener-tehnologiýalar uniwersiteti',
    academicTitle: 'Öňki uly ylmy işgär',
    graduationYear: null,
    graduationAcademicYear: null,
    currentWorkplace: 'Energetika ylmy-önümçilik merkezi — bölüm müdiri',
    isResearcher: 1,
    researchStatus: 'tamamlan',
    scientificDegree: 'Tehnika ylymlarynyň doktory (t.y.d.)',
    researchTopic: 'Gün energiýasyny toplaýjy täze nesil fotoelementleriň netijeliligini ýokarlandyrmak',
    researchResults:
      '2019–2024-nji ýyllar aralygynda uniwersitetde 28 ylmy makala we 4 patent taýýarlady, doktorlyk işini üstünlikli gorady.',
    publicationsCount: 28,
    patentsCount: 4,
    bio: 'Uniwersitetde gaýtadan dikeldilýän energiýa ugry boýunça köp ýyllap ylmy-barlag işlerini alyp baran işgär.',
    email: 'b.geldiyew@energy.tm',
    phone: '+993 65 74-18-29',
    points: 0,
    goldMedals: 0,
    silverMedals: 0,
    bronzeMedals: 0,
    totalAwards: 0,
    createdAt: '2022-05-15',
  },
  {
    id: 'i-4',
    type: 'isgar',
    firstName: 'Selbi',
    lastName: 'Halmyradowa',
    fatherName: 'Çaryýewna',
    photoUrl: '/src/assets/images/robotics_contest_1791991765693.jpg',
    course: null,
    groupName: 'Sanly ykdysadyýet ylmy-barlag bölümi',
    faculty: 'Ykdysadyýet we sanly dolandyryş fakulteti',
    university: 'Türkmenistanyň Oguz han adyndaky Inžener-tehnologiýalar uniwersiteti',
    academicTitle: 'Öňki ylmy işgär',
    graduationYear: null,
    graduationAcademicYear: null,
    currentWorkplace: 'Türkmenistanyň Ylymlar akademiýasy — uly ylmy işgär',
    isResearcher: 1,
    researchStatus: 'tamamlan',
    scientificDegree: 'Ykdysady ylymlaryň kandidaty (y.y.k.)',
    researchTopic: 'Senagat kärhanalarynyň sanly transformasiýasynyň ykdysady netijeliligi',
    researchResults:
      '14 ylmy makala we 2 usulyýet gollanmasy neşir edildi; kandidatlyk dissertasiýasy üstünlikli goraldy.',
    publicationsCount: 14,
    patentsCount: 2,
    bio: 'Sanly ykdysadyýet we innowasion dolandyryş boýunça ylmy işleri alyp baran tejribeli hünärmen.',
    email: 's.halmyradowa@science.tm',
    phone: '+993 61 88-42-10',
    points: 0,
    goldMedals: 0,
    silverMedals: 0,
    bronzeMedals: 0,
    totalAwards: 0,
    createdAt: '2023-02-18',
  },
];

function seedScientificResearchersOnce(): void {
  db.transaction((tx) => {
    for (const r of DEFAULT_STAFF_RESEARCHERS) {
      tx.insert(people).values(r).onConflictDoNothing().run();
    }
  });
}

function fixResearchersAsStaffV2(): void {
  db.transaction((tx) => {
    // 1. Students ('talyp') and Alumni ('gutaran') and Olympiad mentors ('m-1', 'm-2') must NOT hold researcher flags
    tx.update(people)
      .set({
        isResearcher: 0,
        researchStatus: null,
        scientificDegree: null,
        researchTopic: null,
        researchResults: null,
        publicationsCount: 0,
        patentsCount: 0,
      })
      .where(inArray(people.type, ['talyp', 'gutaran']))
      .run();

    tx.update(people)
      .set({
        isResearcher: 0,
        researchStatus: null,
        scientificDegree: null,
        researchTopic: null,
        researchResults: null,
        publicationsCount: 0,
        patentsCount: 0,
      })
      .where(inArray(people.id, ['m-1', 'm-2']))
      .run();

    // 2. Remove old mixed alumni placeholder p-alumni-4 if present from v1 researcher seed
    tx.delete(people).where(eq(people.id, 'p-alumni-4')).run();

    // 3. Convert m-3 into staff researcher ('isgar') with zero olympiad indicators
    tx.update(people)
      .set({
        type: 'isgar',
        course: null,
        groupName: 'Ylmy-barlag we innowasiýalar bölümi',
        academicTitle: 'Baş ylmy işgär, professor',
        isResearcher: 1,
        researchStatus: 'dowam_edyar',
        points: 0,
        goldMedals: 0,
        silverMedals: 0,
        bronzeMedals: 0,
        totalAwards: 0,
      })
      .where(eq(people.id, 'm-3'))
      .run();

    // 4. Insert dedicated staff researchers (i-1..i-4) if missing
    for (const r of DEFAULT_STAFF_RESEARCHERS) {
      tx.insert(people).values(r).onConflictDoNothing().run();
    }
  });
}

export function seedDatabase(): void {
  db.transaction((tx) => {
    const sampleCategories = [
      {
        id: 'cat-1',
        name: 'Programmirleme & Kiberhowpsuzlyk',
        description: 'Maglumat tehnologiýalary, kiber-gorag we programma inženerligi bäsleşikleri',
      },
      {
        id: 'cat-2',
        name: 'Robototehnika & Emeli Aň',
        description: 'Robot ulgamlary, mehatronika we intellektual programma taslamalary',
      },
      {
        id: 'cat-3',
        name: 'Matematika & Tebigy ylymlar',
        description: 'Ýokary matematika, fizika, himiýa we tebigy ylymlar boýunça bäsleşikler',
      },
      {
        id: 'cat-4',
        name: 'Innowasion Ylmy Taslamalar',
        description: 'Senagat, energetika we ýaşlaryň innowasion ylmy oýlap tapyş bäsleşikleri',
      },
      {
        id: 'cat-5',
        name: 'Diller & Jemgyýetçilik',
        description: 'Iňlis, rus dilleri we jemgyýetçilik-gumanitar ylymlar bäsleşikleri',
      },
    ];

    for (const cat of sampleCategories) {
      tx.insert(categories).values(cat).onConflictDoNothing().run();
    }

    const sampleFaculties = [
      {
        id: 'fac-1',
        name: 'Kompýuter ylymlary we maglumat tehnologiýalary fakulteti',
        shortCode: 'KYMTF',
        description: 'Kompýuter ulgamlary, kiberhowpsuzlyk we programma inženerligi hünärleri',
      },
      {
        id: 'fac-2',
        name: 'Kiberfiziki ulgamlar we robototehnika fakulteti',
        shortCode: 'KFRF',
        description: 'Mehatronika, robototehnika we awtomatlaşdyryş tehnologiýalary',
      },
      {
        id: 'fac-3',
        name: 'Amaly matematika we tebigy ylymlar fakulteti',
        shortCode: 'AMTYF',
        description: 'Amaly matematika, fiziki modelirleme we maglumatlar seljermesi',
      },
      {
        id: 'fac-4',
        name: 'Himiýa we nano-tehnologiýalar fakulteti',
        shortCode: 'HNTF',
        description: 'Himiýa tehnologiýalary, täze materiallar we biotehnologiýa',
      },
      {
        id: 'fac-5',
        name: 'Ykdysadyýet we sanly dolandyryş fakulteti',
        shortCode: 'YSDTF',
        description: 'Sanly ykdysadyýet, maliýe tehnologiýalary we menejment',
      },
    ];

    for (const fac of sampleFaculties) {
      tx.insert(faculties).values(fac).onConflictDoNothing().run();
    }

    const samplePeople = [
      {
        id: 'p-1',
        type: 'talyp',
        firstName: 'Merdan',
        lastName: 'Amanow',
        fatherName: 'Myradowiç',
        photoUrl: '/src/assets/images/hero_students_award_1791991763853.jpg',
        course: 4,
        groupName: '401-nji topar',
        faculty: 'Kompýuter ylymlary we maglumat tehnologiýalary fakulteti',
        university: 'Türkmenistanyň Oguz han adyndaky Inžener-tehnologiýalar uniwersiteti',
        academicTitle: null,
        graduationYear: null,
        currentWorkplace: null,
        isResearcher: 0,
        researchStatus: null,
        scientificDegree: null,
        researchTopic: null,
        researchResults: null,
        publicationsCount: 0,
        patentsCount: 0,
        bio: 'Kiberhowpsuzlyk we kriptografiýa ugurlaryndan halkara olimpiadalaryň birnäçe gezek altyn medalçysy.',
        email: 'merdan.amanow@student.edu.tm',
        phone: '+993 65 12-34-56',
        points: 300,
        goldMedals: 3,
        silverMedals: 0,
        bronzeMedals: 0,
        totalAwards: 3,
        createdAt: '2024-01-15',
      },
      {
        id: 'p-2',
        type: 'talyp',
        firstName: 'Aýna',
        lastName: 'Gurbanowa',
        fatherName: 'Kakajanowna',
        photoUrl: '/src/assets/images/robotics_contest_1791991765693.jpg',
        course: 3,
        groupName: '302-nji topar',
        faculty: 'Kiberfiziki ulgamlar we robototehnika fakulteti',
        university: 'Türkmenistanyň Oguz han adyndaky Inžener-tehnologiýalar uniwersiteti',
        academicTitle: null,
        graduationYear: null,
        currentWorkplace: null,
        bio: 'Robototehnika we intellektual ulgamlar bäsleşiginde altyn medal eýesi. Uniwersitetiň robot klubynyň işjeň agzasy.',
        email: 'ayna.gurbanowa@student.edu.tm',
        phone: '+993 64 56-78-90',
        points: 100,
        goldMedals: 1,
        silverMedals: 0,
        bronzeMedals: 0,
        totalAwards: 1,
        createdAt: '2024-02-10',
      },
      {
        id: 'p-3',
        type: 'talyp',
        firstName: 'Guwanç',
        lastName: 'Saparow',
        fatherName: 'Orazowiç',
        photoUrl: '/src/assets/images/hero_students_award_1791991763853.jpg',
        course: 2,
        groupName: '201-nji topar',
        faculty: 'Amaly matematika we tebigy ylymlar fakulteti',
        university: 'Türkmenistanyň Oguz han adyndaky Inžener-tehnologiýalar uniwersiteti',
        academicTitle: null,
        graduationYear: null,
        currentWorkplace: null,
        bio: 'Ýokary matematika we nazary fizika boýunça döwlet we halkara bäsleşikleriniň altyn hem kümüş baýrakçysy.',
        email: 'guwanc.saparow@student.edu.tm',
        phone: '+993 63 11-22-33',
        points: 160,
        goldMedals: 1,
        silverMedals: 1,
        bronzeMedals: 0,
        totalAwards: 2,
        createdAt: '2024-02-20',
      },
      {
        id: 'p-alumni-1',
        type: 'gutaran',
        firstName: 'Döwlet',
        lastName: 'Saryýew',
        fatherName: 'Atajanowiç',
        photoUrl: '/src/assets/images/hero_students_award_1791991763853.jpg',
        course: null,
        groupName: 'Öňki 401-nji topar',
        faculty: 'Kompýuter ylymlary we maglumat tehnologiýalary fakulteti',
        university: 'Türkmenistanyň Oguz han adyndaky Inžener-tehnologiýalar uniwersiteti',
        academicTitle: null,
        graduationYear: 2024,
        graduationAcademicYear: '2023-2024',
        currentWorkplace: 'Türkmenaragatnaşyk agentligi, Kiberhowpsuzlyk müdirliginiň esasy hünärmeni',
        bio: '2023–2024-nji okuw ýylynyň tapawutlanan uçurymy. Talyplyk döwründe halkara kiberbäsleşiklerde altyn medallara eýe boldy.',
        email: 'd.saryyew@aragatnasyk.gov.tm',
        phone: '+993 65 99-88-77',
        points: 100,
        goldMedals: 1,
        silverMedals: 0,
        bronzeMedals: 0,
        totalAwards: 1,
        createdAt: '2024-06-25',
      },
      {
        id: 'p-alumni-2',
        type: 'gutaran',
        firstName: 'Maral',
        lastName: 'Orazowa',
        fatherName: 'Geldiýewna',
        photoUrl: '/src/assets/images/robotics_contest_1791991765693.jpg',
        course: null,
        groupName: 'Öňki 501-nji topar',
        faculty: 'Kiberfiziki ulgamlar we robototehnika fakulteti',
        university: 'Türkmenistanyň Oguz han adyndaky Inžener-tehnologiýalar uniwersiteti',
        academicTitle: null,
        graduationYear: 2025,
        graduationAcademicYear: '2024-2025',
        currentWorkplace: 'Türkmenistanyň Ylymlar akademiýasy, Tehnologiýalar merkezi — kiçi ylmy işgär',
        bio: '2024–2025-nji okuw ýylynyň uçurymy. Robototehnika we emeli aň taslamalary boýunça döwlet bäsleşikleriniň ýeňijisi.',
        email: 'maral.orazowa@techcenter.tm',
        phone: '+993 62 45-78-12',
        points: 100,
        goldMedals: 1,
        silverMedals: 0,
        bronzeMedals: 0,
        totalAwards: 1,
        createdAt: '2025-06-20',
      },
      {
        id: 'p-alumni-3',
        type: 'gutaran',
        firstName: 'Batyr',
        lastName: 'Hojageldiýew',
        fatherName: 'Serdarowiç',
        photoUrl: '/src/assets/images/hero_students_award_1791991763853.jpg',
        course: null,
        groupName: 'Öňki 402-nji topar',
        faculty: 'Amaly matematika we tebigy ylymlar fakulteti',
        university: 'Türkmenistanyň Oguz han adyndaky Inžener-tehnologiýalar uniwersiteti',
        academicTitle: null,
        graduationYear: 2023,
        graduationAcademicYear: '2022-2023',
        currentWorkplace: '«Altyn Asyr» ÝGPJ — Sanly ulgamlar bölüminiň inženeri',
        bio: '2022–2023-nji okuw ýylynyň uçurymy. Amaly matematika we algoritmik programmirleme boýunça bäsleşiklerde baýrakly orunlaryň eýesi.',
        email: 'batyr.h@altynasyr.tm',
        phone: '+993 65 71-22-09',
        points: 60,
        goldMedals: 0,
        silverMedals: 1,
        bronzeMedals: 0,
        totalAwards: 1,
        createdAt: '2023-06-28',
      },
      {
        id: 'm-1',
        type: 'mugallym',
        firstName: 'Serdar',
        lastName: 'Garryýew',
        fatherName: 'Amanowiç',
        photoUrl: '/src/assets/images/teacher_mentor_1791991765263.jpg',
        course: null,
        groupName: 'Maglumat ulgamlary kafedrasy',
        faculty: 'Kompýuter ylymlary we maglumat tehnologiýalary fakulteti',
        university: 'Türkmenistanyň Oguz han adyndaky Inžener-tehnologiýalar uniwersiteti',
        academicTitle: 'Uly mugallym, t.y.k.',
        graduationYear: null,
        currentWorkplace: null,
        bio: 'Ýurdumyzyň ýaş zehinlerini halkara olimpiadalara taýýarlamakda uly tejribä eýe halypa mugallym.',
        email: 'serdar.garryyew@oguzhan.edu.tm',
        phone: '+993 61 00-11-22',
        points: 460,
        goldMedals: 4,
        silverMedals: 1,
        bronzeMedals: 0,
        totalAwards: 5,
        createdAt: '2023-09-01',
      },
      {
        id: 'm-2',
        type: 'mugallym',
        firstName: 'Jennet',
        lastName: 'Baýramowa',
        fatherName: 'Amanowna',
        photoUrl: '/src/assets/images/teacher_mentor_1791991765263.jpg',
        course: null,
        groupName: 'Robototehnika kafedrasy',
        faculty: 'Kiberfiziki ulgamlar we robototehnika fakulteti',
        university: 'Türkmenistanyň Oguz han adyndaky Inžener-tehnologiýalar uniwersiteti',
        academicTitle: 'Kafedra müdiri, dosent',
        graduationYear: null,
        currentWorkplace: null,
        isResearcher: 0,
        researchStatus: null,
        scientificDegree: null,
        researchTopic: null,
        researchResults: null,
        publicationsCount: 0,
        patentsCount: 0,
        bio: 'Robototehnika we awtomatika bäsleşiklerinde talyplaryň ýeňiş gazanmagyna ýolbaşçylyk edýän alyp baryjy hünärmen.',
        email: 'jennet.bayramowa@oguzhan.edu.tm',
        phone: '+993 62 33-44-55',
        points: 200,
        goldMedals: 2,
        silverMedals: 0,
        bronzeMedals: 0,
        totalAwards: 2,
        createdAt: '2023-09-01',
      },
    ];

    for (const person of samplePeople) {
      tx.insert(people).values(person).onConflictDoUpdate({
        target: people.id,
        set: person,
      }).run();
    }

    const upcomingDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const todayDate = new Date().toISOString().split('T')[0];

    const sampleCompetitions = [
      {
        comp: {
          id: 'c-1',
          title: 'Halkara Açyk Matematika we Kiber-Gorag Olimpiadasy (IMC 2025)',
          level: 'Halkara',
          date: '2025-11-20',
          format: 'Ýeke-täk',
          category: 'Programmirleme & Kiberhowpsuzlyk',
          location: 'Aşgabat, Oguz han IT uniwersiteti',
          organizer: 'Türkmenistanyň Bilim ministrligi',
          description:
            'Dünýäniň 25-den gowrak ýurdundan talyplaryň gatnaşmagynda geçirilen abraýly halkara olimpiadasy.',
          supervisorId: 'm-1',
          supervisorName: 'Serdar Garryýew',
          mainAward: 'I orun (Altyn)',
          hasOverallAward: 1,
          imageUrl: '/src/assets/images/hero_students_award_1791991763853.jpg',
          certificateNumber: 'IMC-TKM-2025-001',
          mediaPhotos: JSON.stringify(['/src/assets/images/hero_students_award_1791991763853.jpg']),
          mediaVideos: JSON.stringify([]),
          createdAt: '2025-11-21',
        },
        participants: [
          {
            id: 'part-1',
            studentId: 'p-1',
            studentName: 'Merdan Amanow',
            award: 'I orun (Altyn)',
            score: null,
            placeDescription: '1-nji orun, Altyn medal',
            roleInTeam: 'Ýekebara gatnaşyjy',
          },
          {
            id: 'part-2',
            studentId: 'p-3',
            studentName: 'Guwanç Saparow',
            award: 'II orun (Kümüş)',
            score: null,
            placeDescription: '2-nji orun, Kümüş medal',
            roleInTeam: 'Ýekebara gatnaşyjy',
          },
        ],
      },
      {
        comp: {
          id: 'c-2',
          title: 'Ýaşlaryň Robototehnika we Emeli Aň Taslama Çempionaty 2026',
          level: 'Döwlet',
          date: '2026-03-15',
          format: 'Toparlaýyn',
          category: 'Robototehnika & Emeli Aň',
          location: 'Aşgabat, Tehnologiýalar merkezi',
          organizer: 'Türkmenistanyň Ylymlar akademiýasy',
          description:
            'Ýurdumyzyň ýokary okuw mekdepleriniň innowasion toparlarynyň arasynda geçirilen mehatronika we intellektual dolandyryş çempionaty.',
          supervisorId: 'm-2',
          supervisorName: 'Jennet Baýramowa',
          mainAward: 'Gran-Pri',
          hasOverallAward: 1,
          imageUrl: '/src/assets/images/robotics_contest_1791991765693.jpg',
          certificateNumber: 'ROBO-TKM-2026-104',
          mediaPhotos: JSON.stringify(['/src/assets/images/robotics_contest_1791991765693.jpg']),
          mediaVideos: JSON.stringify([]),
          createdAt: '2026-03-16',
        },
        participants: [
          {
            id: 'part-3',
            studentId: 'p-2',
            studentName: 'Aýna Gurbanowa',
            award: 'I orun (Altyn)',
            score: null,
            placeDescription: 'Topar ýeňijisi, Altyn medal',
            roleInTeam: 'Topar kapitany',
          },
          {
            id: 'part-4',
            studentId: 'p-1',
            studentName: 'Merdan Amanow',
            award: 'I orun (Altyn)',
            score: null,
            placeDescription: 'Programma üpjünçiligi',
            roleInTeam: 'Programmist',
          },
        ],
      },
      {
        comp: {
          id: 'c-3',
          title: 'ÝOJ-laryň Arasynda Sanly Ykdysadyýet we Maglumat Howpsuzlygy Bäsleşigi',
          level: 'ÝOJ-ara',
          date: '2026-02-18',
          format: 'Toparlaýyn',
          category: 'Programmirleme & Kiberhowpsuzlyk',
          location: 'Aşgabat, Halkara nebit we gaz uniwersiteti',
          organizer: 'Türkmenistanyň Bilim ministrligi',
          description:
            'Maliýe tehnologiýalarynyň we bank howpsuzlyk ulgamlarynyň kiber-goragy boýunça ýokary okuw mekdepleriniň arasynda geçirilen bäsleşik.',
          supervisorId: 'm-1',
          supervisorName: 'Serdar Garryýew',
          mainAward: 'I orun (Altyn)',
          hasOverallAward: 1,
          imageUrl: '/src/assets/images/hero_students_award_1791991763853.jpg',
          certificateNumber: 'SEC-TKM-2026-042',
          mediaPhotos: JSON.stringify([]),
          mediaVideos: JSON.stringify([]),
          createdAt: '2026-02-19',
        },
        participants: [
          {
            id: 'part-5',
            studentId: 'p-alumni-1',
            studentName: 'Döwlet Saryýew',
            award: 'I orun (Altyn)',
            score: null,
            placeDescription: '1-nji orun, Altyn medal',
            roleInTeam: 'Topar lideri',
          },
        ],
      },
      {
        comp: {
          id: 'c-upcoming-1',
          title: 'Türkmenistanyň ÝOJ-larynyň Arasynda Döwlet Matematika we Kiber-Howpsuzlyk Olimpiadasy',
          level: 'Döwlet',
          date: upcomingDate,
          format: 'Toparlaýyn',
          category: 'Matematika & Tebigy ylymlar',
          location: 'Aşgabat, Oguz han IT uniwersiteti',
          organizer: 'Türkmenistanyň Bilim ministrligi',
          description:
            'Ýurdumyzyň ýokary okuw mekdepleriniň zehinli talyplarynyň arasynda geçirilýän döwlet bäsleşiginiň jemleýji tapgyry. Hasaba alyş tamamlandy, bäsleşigiň başlamagyna 3 gün galdy!',
          supervisorId: 'm-1',
          supervisorName: 'Serdar Garryýew',
          mainAward: 'I orun (Altyn)',
          hasOverallAward: 1,
          imageUrl: '/src/assets/images/hero_students_award_1791991763853.jpg',
          certificateNumber: 'OLYMP-TKM-2026-99',
          mediaPhotos: JSON.stringify(['/src/assets/images/hero_students_award_1791991763853.jpg']),
          mediaVideos: JSON.stringify([]),
          createdAt: todayDate,
        },
        participants: [
          {
            id: 'part-6',
            studentId: 'p-1',
            studentName: 'Merdan Amanow',
            award: 'I orun (Altyn)',
            score: null,
            placeDescription: 'Topar baştutany',
            roleInTeam: 'Topar kapitany',
          },
          {
            id: 'part-7',
            studentId: 'p-3',
            studentName: 'Guwanç Saparow',
            award: 'I orun (Altyn)',
            score: null,
            placeDescription: 'Topar agzasy',
            roleInTeam: 'Algoritmist',
          },
        ],
      },
    ];

    for (const item of sampleCompetitions) {
      tx.insert(competitions)
        .values(item.comp)
        .onConflictDoUpdate({
          target: competitions.id,
          set: item.comp,
        })
        .run();

      tx.delete(competitionParticipants)
        .where(eq(competitionParticipants.competitionId, item.comp.id))
        .run();

      for (const part of item.participants) {
        tx.insert(competitionParticipants)
          .values({
            ...part,
            competitionId: item.comp.id,
          })
          .run();
      }
    }

    const defaultNotifs = [
      {
        id: 'notif-1',
        title: 'Täze Döwlet Olimpiadasyna 3 gün galdy!',
        message:
          '«Türkmenistanyň ÝOJ-larynyň Arasynda Döwlet Matematika we Kiber-Howpsuzlyk Olimpiadasy» 3 günden badalga alýar. Toparlaryň taýýarlyk resminamalary barlanylýar.',
        type: 'announcement',
        targetRole: 'all',
        competitionId: 'c-upcoming-1',
        competitionTitle:
          'Türkmenistanyň ÝOJ-larynyň Arasynda Döwlet Matematika we Kiber-Howpsuzlyk Olimpiadasy',
        imageUrl: '/src/assets/images/hero_students_award_1791991763853.jpg',
        createdAt: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
        isRead: 0,
        priority: 'high',
      },
      {
        id: 'notif-2',
        title: 'Halkara Açyk Matematika we Kiber-Gorag Olimpiadasy (IMC 2025)',
        message:
          'IMC 2025 bäsleşiginiň netijeleri resmi taýdan hasaba alyndy: Merdan Amanow (Altyn medal), Guwanç Saparow (Kümüş medal).',
        type: 'competition_added',
        targetRole: 'all',
        competitionId: 'c-1',
        competitionTitle: 'Halkara Açyk Matematika we Kiber-Gorag Olimpiadasy (IMC 2025)',
        imageUrl: '/src/assets/images/hero_students_award_1791991763853.jpg',
        createdAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
        isRead: 0,
        priority: 'normal',
      },
    ];

    for (const notif of defaultNotifs) {
      tx.insert(notifications)
        .values(notif)
        .onConflictDoUpdate({
          target: notifications.id,
          set: notif,
        })
        .run();
    }
  });

  syncAwards();
  seedExemplaryContests();
  seedScientificResearchersOnce();
  seedStudentWorks();
  setSettingValue('alumni_multi_year_seeded_v1', '1');
  setSettingValue('researchers_seeded_v1', '1');
  setSettingValue('researchers_staff_v2', '1');
}

export function seedExemplaryContests(): void {
  db.transaction((tx) => {
    const nowDate = new Date().toISOString().split('T')[0];

    const studentContest = {
      id: 'ex-talyp-2026',
      title: '«Göreldeli Talyp — 2025–2026» Uniwersitetara Bäsleşigi',
      scope: 'talyp',
      academicYear: '2025-2026',
      date: '2026-04-18',
      location: 'Türkmenistanyň Oguz han adyndaky Inžener-tehnologiýalar uniwersiteti',
      description:
        'Talyplaryň okuw üstünliklerini, ylmy-döredijilik işjeňligini, milli medeniýete bolan hormatyny we jemgyýetçilik durmuşyndaky göreldeliligini kesgitleýän köptapgyrly bäsleşik.',
      isActive: 1,
      createdAt: nowDate,
    };

    const studentConditions = [
      {
        id: 'ex-cond-t1',
        contestId: studentContest.id,
        orderIndex: 1,
        title: '1-nji şert: Akademiki ýetişik we hünär taýýarlygy',
        description: 'Soňky iki semestriň ortaça bahasy we hünär dersleri boýunça bilim derejesi',
        maxPoints: 100,
      },
      {
        id: 'ex-cond-t2',
        contestId: studentContest.id,
        orderIndex: 2,
        title: '2-nji şert: Ylmy-innowasion taslama we çykyş',
        description: 'Şahsy ylmy iş, startap taslamasy ýa-da döwrebap tehnologiýa tanyşdyrylyşy',
        maxPoints: 100,
      },
      {
        id: 'ex-cond-t3',
        contestId: studentContest.id,
        orderIndex: 3,
        title: '3-nji şert: Jemgyýetçilik işjeňligi we milli terbiýe',
        description: 'Watançylyk çärelerine gatnaşygy, düzgün-nyzam we edep-terbiýe görkezijileri',
        maxPoints: 50,
      },
      {
        id: 'ex-cond-t4',
        contestId: studentContest.id,
        orderIndex: 4,
        title: '4-nji şert: Çeper döredijilik we söz ussatlygy',
        description: 'Türkmen edebiýaty, taryhy we sahna medeniýeti boýunça sorag-jogap we çykyş',
        maxPoints: 50,
      },
    ];

    const studentEntries = [
      {
        id: 'ex-entry-t1',
        contestId: studentContest.id,
        entryType: 'talyp',
        personId: 'p-1',
        name: 'Amanow Merdan Myradowiç',
        faculty: 'Kompýuter ylymlary we maglumat tehnologiýalary fakulteti',
        courseOrYear: '4-nji kurs · 401-nji topar',
        supervisorName: 'Serdar Garryýew',
        memberSummary: 'Kiberhowpsuzlyk hünäri',
        photoUrl: '/src/assets/images/hero_students_award_1791991763853.jpg',
        conditionScores: JSON.stringify({
          'ex-cond-t1': 96,
          'ex-cond-t2': 98,
          'ex-cond-t3': 47,
          'ex-cond-t4': 45,
        }),
        totalPoints: 286,
        notes: 'Ähli tapgyrlarda ýokary taýýarlyk görkezdi.',
        createdAt: nowDate,
      },
      {
        id: 'ex-entry-t2',
        contestId: studentContest.id,
        entryType: 'talyp',
        personId: 'p-2',
        name: 'Gurbanowa Aýna Kakajanowna',
        faculty: 'Kiberfiziki ulgamlar we robototehnika fakulteti',
        courseOrYear: '3-nji kurs · 302-nji topar',
        supervisorName: 'Jennet Baýramowa',
        memberSummary: 'Robototehnika we mehatronika',
        photoUrl: '/src/assets/images/robotics_contest_1791991765693.jpg',
        conditionScores: JSON.stringify({
          'ex-cond-t1': 94,
          'ex-cond-t2': 95,
          'ex-cond-t3': 48,
          'ex-cond-t4': 47,
        }),
        totalPoints: 284,
        notes: 'Intellektual robot taslamasy ýokary baha aldy.',
        createdAt: nowDate,
      },
      {
        id: 'ex-entry-t3',
        contestId: studentContest.id,
        entryType: 'talyp',
        personId: 'p-3',
        name: 'Saparow Guwanç Orazowiç',
        faculty: 'Amaly matematika we tebigy ylymlar fakulteti',
        courseOrYear: '2-nji kurs · 201-nji topar',
        supervisorName: 'Serdar Garryýew',
        memberSummary: 'Amaly matematika',
        photoUrl: '/src/assets/images/hero_students_award_1791991763853.jpg',
        conditionScores: JSON.stringify({
          'ex-cond-t1': 92,
          'ex-cond-t2': 88,
          'ex-cond-t3': 46,
          'ex-cond-t4': 44,
        }),
        totalPoints: 270,
        notes: 'Matematiki modelirleme boýunça tapawutlandy.',
        createdAt: nowDate,
      },
    ];

    const groupContest = {
      id: 'ex-topar-2026',
      title: '«Göreldeli Topar — 2025–2026» Okuw Toparlarynyň Bäsleşigi',
      scope: 'topar',
      academicYear: '2025-2026',
      date: '2026-04-25',
      location: 'Esasy okuw binasy, Baş mejlisler zaly',
      description:
        'Okuw toparlarynyň agzybirligini, ortaça ýetişigini, düzgün-nyzamyny, ylmy-jemgyýetçilik çärelerdäki işjeňligini we döredijilik ukybyny bahalandyrýan bäsleşik.',
      isActive: 1,
      createdAt: nowDate,
    };

    const groupConditions = [
      {
        id: 'ex-cond-g1',
        contestId: groupContest.id,
        orderIndex: 1,
        title: '1-nji şert: Toparyň ortaça ýetişigi we gatnaşygy',
        description: 'Toparyň ähli talyplarynyň okuw ýetişigi hem-de sapaklara gatnaşyk tertibi',
        maxPoints: 100,
      },
      {
        id: 'ex-cond-g2',
        contestId: groupContest.id,
        orderIndex: 2,
        title: '2-nji şert: Bäsleşiklerdäki we ylmy işlerdäki üstünlikler',
        description: 'Topar agzalarynyň olimpiadalarda we taslama bäsleşiklerinde gazanan netijeleri',
        maxPoints: 100,
      },
      {
        id: 'ex-cond-g3',
        contestId: groupContest.id,
        orderIndex: 3,
        title: '3-nji şert: Düzgün-nyzam, arassaçylyk we agzybirlik',
        description: 'Okuw otagynyň arassaçylygy, tälim-terbiýe we toparlaýyn medeniýet',
        maxPoints: 50,
      },
      {
        id: 'ex-cond-g4',
        contestId: groupContest.id,
        orderIndex: 4,
        title: '4-nji şert: Sport we medeni-köpçülik çykyşy',
        description: 'Milli mirasymyza bagyşlanan sahna çykyşy we sport ýaryşlaryndaky orunlar',
        maxPoints: 50,
      },
    ];

    const groupEntries = [
      {
        id: 'ex-entry-g1',
        contestId: groupContest.id,
        entryType: 'topar',
        personId: null,
        name: '401-nji topar (Kiberhowpsuzlyk)',
        faculty: 'Kompýuter ylymlary we maglumat tehnologiýalary fakulteti',
        courseOrYear: '4-nji kurs',
        supervisorName: 'Uly mugallym S. Garryýew',
        memberSummary: '22 talyp · Toparbaşy: Merdan Amanow',
        photoUrl: '/src/assets/images/hero_students_award_1791991763853.jpg',
        conditionScores: JSON.stringify({
          'ex-cond-g1': 95,
          'ex-cond-g2': 98,
          'ex-cond-g3': 48,
          'ex-cond-g4': 46,
        }),
        totalPoints: 287,
        notes: 'Halkara we döwlet olimpiadalarynda iň köp medal gazanan topar.',
        createdAt: nowDate,
      },
      {
        id: 'ex-entry-g2',
        contestId: groupContest.id,
        entryType: 'topar',
        personId: null,
        name: '302-nji topar (Robototehnika)',
        faculty: 'Kiberfiziki ulgamlar we robototehnika fakulteti',
        courseOrYear: '3-nji kurs',
        supervisorName: 'Dosent J. Baýramowa',
        memberSummary: '20 talyp · Toparbaşy: Aýna Gurbanowa',
        photoUrl: '/src/assets/images/robotics_contest_1791991765693.jpg',
        conditionScores: JSON.stringify({
          'ex-cond-g1': 93,
          'ex-cond-g2': 94,
          'ex-cond-g3': 49,
          'ex-cond-g4': 48,
        }),
        totalPoints: 284,
        notes: 'Ýokary agzybirlik we innowasion taslama görkezijisi.',
        createdAt: nowDate,
      },
      {
        id: 'ex-entry-g3',
        contestId: groupContest.id,
        entryType: 'topar',
        personId: null,
        name: '201-nji topar (Amaly matematika)',
        faculty: 'Amaly matematika we tebigy ylymlar fakulteti',
        courseOrYear: '2-nji kurs',
        supervisorName: 'Uly mugallym S. Garryýew',
        memberSummary: '24 talyp · Toparbaşy: Guwanç Saparow',
        photoUrl: '/src/assets/images/hero_students_award_1791991763853.jpg',
        conditionScores: JSON.stringify({
          'ex-cond-g1': 90,
          'ex-cond-g2': 89,
          'ex-cond-g3': 47,
          'ex-cond-g4': 45,
        }),
        totalPoints: 271,
        notes: 'Matematika olimpiadalarynda we sportda işjeň topar.',
        createdAt: nowDate,
      },
    ];

    for (const c of [studentContest, groupContest]) {
      tx.insert(exemplaryContests).values(c).onConflictDoNothing().run();
    }
    for (const cond of [...studentConditions, ...groupConditions]) {
      tx.insert(exemplaryConditions).values(cond).onConflictDoNothing().run();
    }
    for (const entry of [...studentEntries, ...groupEntries]) {
      tx.insert(exemplaryEntries).values(entry).onConflictDoNothing().run();
    }
  });
}

function tallyAwards(awards: string[]) {
  let gold = 0;
  let silver = 0;
  let bronze = 0;
  for (const award of awards) {
    if (award === 'I orun (Altyn)' || award === 'Gran-Pri') {
      gold += 1;
    } else if (award === 'II orun (Kümüş)') {
      silver += 1;
    } else if (award === 'III orun (Bürünç)') {
      bronze += 1;
    }
  }
  const total = awards.length;
  const points = gold * 100 + silver * 60 + bronze * 40;
  return { gold, silver, bronze, total, points };
}

export function syncAwards(): void {
  db.transaction((tx) => {
    const allPeople = tx.select({ id: people.id, type: people.type }).from(people).all();
    const allComps = tx
      .select({ id: competitions.id, supervisorId: competitions.supervisorId })
      .from(competitions)
      .all();
    const allParts = tx
      .select({
        competitionId: competitionParticipants.competitionId,
        studentId: competitionParticipants.studentId,
        award: competitionParticipants.award,
      })
      .from(competitionParticipants)
      .all();

    const studentAwardsMap = new Map<string, string[]>();
    const supervisorCompIdsMap = new Map<string, Set<string>>();

    for (const comp of allComps) {
      if (!supervisorCompIdsMap.has(comp.supervisorId)) {
        supervisorCompIdsMap.set(comp.supervisorId, new Set());
      }
      supervisorCompIdsMap.get(comp.supervisorId)!.add(comp.id);
    }

    const compPartsMap = new Map<string, string[]>();
    for (const part of allParts) {
      if (!studentAwardsMap.has(part.studentId)) {
        studentAwardsMap.set(part.studentId, []);
      }
      studentAwardsMap.get(part.studentId)!.push(part.award);

      if (!compPartsMap.has(part.competitionId)) {
        compPartsMap.set(part.competitionId, []);
      }
      compPartsMap.get(part.competitionId)!.push(part.award);
    }

    for (const person of allPeople) {
      if (person.type === 'talyp' || person.type === 'gutaran') {
        const awards = studentAwardsMap.get(person.id) || [];
        const stats = tallyAwards(awards);
        tx.update(people)
          .set({
            points: stats.points,
            goldMedals: stats.gold,
            silverMedals: stats.silver,
            bronzeMedals: stats.bronze,
            totalAwards: stats.total,
          })
          .where(eq(people.id, person.id))
          .run();
      } else if (person.type === 'mugallym') {
        const compIds = supervisorCompIdsMap.get(person.id);
        const awards: string[] = [];
        if (compIds) {
          for (const cid of compIds) {
            const compAwards = compPartsMap.get(cid);
            if (compAwards) awards.push(...compAwards);
          }
        }
        const stats = tallyAwards(awards);
        tx.update(people)
          .set({
            points: stats.points,
            goldMedals: stats.gold,
            silverMedals: stats.silver,
            bronzeMedals: stats.bronze,
            totalAwards: stats.total,
          })
          .where(eq(people.id, person.id))
          .run();
      } else if (person.type === 'isgar') {
        tx.update(people)
          .set({
            points: 0,
            goldMedals: 0,
            silverMedals: 0,
            bronzeMedals: 0,
            totalAwards: 0,
          })
          .where(eq(people.id, person.id))
          .run();
      }
    }
  });
}

// ==========================================
// People Queries
// ==========================================
export function getAllPeople(): Person[] {
  const rows = db
    .select()
    .from(people)
    .orderBy(desc(people.points), desc(people.goldMedals))
    .all();

  return rows.map((r) => ({
    id: r.id,
    type: r.type as PersonType,
    firstName: r.firstName,
    lastName: r.lastName,
    fatherName: r.fatherName ?? undefined,
    photoUrl: r.photoUrl,
    course: r.course ?? undefined,
    groupName: r.groupName,
    faculty: r.faculty,
    university: r.university,
    academicTitle: r.academicTitle ?? undefined,
    graduationYear: r.graduationYear ?? undefined,
    graduationAcademicYear:
      r.graduationAcademicYear ??
      (r.type === 'gutaran' && r.graduationYear ? `${r.graduationYear - 1}-${r.graduationYear}` : undefined),
    currentWorkplace: r.currentWorkplace ?? undefined,
    isResearcher: r.isResearcher === 1,
    researchStatus: (r.researchStatus as ResearchStatus) || '',
    scientificDegree: r.scientificDegree ?? undefined,
    researchTopic: r.researchTopic ?? undefined,
    researchResults: r.researchResults ?? undefined,
    publicationsCount: r.publicationsCount ?? 0,
    patentsCount: r.patentsCount ?? 0,
    bio: r.bio ?? undefined,
    email: r.email ?? undefined,
    phone: r.phone ?? undefined,
    points: r.points,
    goldMedals: r.goldMedals,
    silverMedals: r.silverMedals,
    bronzeMedals: r.bronzeMedals,
    totalAwards: r.totalAwards,
    createdAt: r.createdAt,
  }));
}

export function upsertPerson(p: Person): void {
  const isStaffResearcher = p.type === 'isgar';
  const isStudent = p.type === 'talyp';
  const normalizedGradYear = p.type === 'gutaran' ? p.graduationYear ?? 2024 : null;
  const normalizedGradAcademicYear =
    p.type === 'gutaran'
      ? (p.graduationAcademicYear && p.graduationAcademicYear.trim()) ||
        (normalizedGradYear ? `${normalizedGradYear - 1}-${normalizedGradYear}` : '2023-2024')
      : null;

  // Students ('talyp') are never scientific researchers; staff researchers ('isgar') always are and carry 0 olympiad scores
  const hasResearchData = isStudent
    ? false
    : isStaffResearcher ||
      Boolean(
        p.isResearcher ||
          p.scientificDegree?.trim() ||
          p.researchTopic?.trim() ||
          p.researchResults?.trim() ||
          (p.publicationsCount && p.publicationsCount > 0) ||
          (p.patentsCount && p.patentsCount > 0)
      );

  const payload = {
    id: p.id,
    type: p.type,
    firstName: p.firstName,
    lastName: p.lastName,
    fatherName: p.fatherName || null,
    photoUrl: p.photoUrl || '/src/assets/images/hero_students_award_1791991763853.jpg',
    course: isStudent ? (p.course ?? 1) : null,
    groupName: p.groupName || '',
    faculty: p.faculty || '',
    university: p.university || '',
    academicTitle: p.academicTitle || null,
    graduationYear: normalizedGradYear,
    graduationAcademicYear: normalizedGradAcademicYear,
    currentWorkplace: p.currentWorkplace || null,
    isResearcher: hasResearchData ? 1 : 0,
    researchStatus: hasResearchData ? (p.researchStatus || (p.type === 'gutaran' ? 'tamamlan' : 'dowam_edyar')) : null,
    scientificDegree: hasResearchData ? (p.scientificDegree?.trim() || null) : null,
    researchTopic: hasResearchData ? (p.researchTopic?.trim() || null) : null,
    researchResults: hasResearchData ? (p.researchResults?.trim() || null) : null,
    publicationsCount:
      hasResearchData && Number.isFinite(Number(p.publicationsCount))
        ? Math.max(0, Number(p.publicationsCount))
        : 0,
    patentsCount:
      hasResearchData && Number.isFinite(Number(p.patentsCount))
        ? Math.max(0, Number(p.patentsCount))
        : 0,
    bio: p.bio || null,
    email: p.email || null,
    phone: p.phone || null,
    points: isStaffResearcher ? 0 : p.points || 0,
    goldMedals: isStaffResearcher ? 0 : p.goldMedals || 0,
    silverMedals: isStaffResearcher ? 0 : p.silverMedals || 0,
    bronzeMedals: isStaffResearcher ? 0 : p.bronzeMedals || 0,
    totalAwards: isStaffResearcher ? 0 : p.totalAwards || 0,
    createdAt: p.createdAt || new Date().toISOString().split('T')[0],
  };

  db.insert(people)
    .values(payload)
    .onConflictDoUpdate({
      target: people.id,
      set: {
        type: payload.type,
        firstName: payload.firstName,
        lastName: payload.lastName,
        fatherName: payload.fatherName,
        photoUrl: payload.photoUrl,
        course: payload.course,
        groupName: payload.groupName,
        faculty: payload.faculty,
        university: payload.university,
        academicTitle: payload.academicTitle,
        graduationYear: payload.graduationYear,
        graduationAcademicYear: payload.graduationAcademicYear,
        currentWorkplace: payload.currentWorkplace,
        isResearcher: payload.isResearcher,
        researchStatus: payload.researchStatus,
        scientificDegree: payload.scientificDegree,
        researchTopic: payload.researchTopic,
        researchResults: payload.researchResults,
        publicationsCount: payload.publicationsCount,
        patentsCount: payload.patentsCount,
        bio: payload.bio,
        email: payload.email,
        phone: payload.phone,
      },
    })
    .run();

  syncAwards();
}

export function deletePersonById(id: string): void {
  db.transaction((tx) => {
    tx.delete(competitionParticipants).where(eq(competitionParticipants.studentId, id)).run();
    tx.delete(people).where(eq(people.id, id)).run();
  });
  syncAwards();
}

// ==========================================
// Competitions Queries
// ==========================================
export function getAllCompetitions(): Competition[] {
  const compRows = db
    .select()
    .from(competitions)
    .orderBy(desc(competitions.date))
    .all();

  const partRows = db.select().from(competitionParticipants).all();
  const partMap = new Map<string, Competition['participants']>();

  for (const part of partRows) {
    if (!partMap.has(part.competitionId)) {
      partMap.set(part.competitionId, []);
    }
    partMap.get(part.competitionId)!.push({
      id: part.id,
      competitionId: part.competitionId,
      studentId: part.studentId,
      studentName: part.studentName,
      award: part.award as AwardType,
      score: part.score ?? undefined,
      placeDescription: part.placeDescription ?? undefined,
      roleInTeam: part.roleInTeam ?? undefined,
    });
  }

  return compRows.map((c) => {
    let mediaPhotos: string[] = [];
    let mediaVideos: MemorialVideo[] = [];
    try {
      if (c.mediaPhotos) mediaPhotos = JSON.parse(c.mediaPhotos);
    } catch {}
    try {
      if (c.mediaVideos) mediaVideos = JSON.parse(c.mediaVideos);
    } catch {}

    return {
      id: c.id,
      title: c.title,
      level: c.level as CompetitionLevel,
      date: c.date,
      format: c.format as CompetitionFormat,
      category: c.category,
      location: c.location,
      organizer: c.organizer,
      description: c.description,
      supervisorId: c.supervisorId,
      supervisorName: c.supervisorName,
      mainAward: c.mainAward as AwardType,
      hasOverallAward: c.hasOverallAward === 1,
      imageUrl: c.imageUrl ?? undefined,
      certificateNumber: c.certificateNumber ?? undefined,
      mediaPhotos,
      mediaVideos,
      createdAt: c.createdAt,
      participants: partMap.get(c.id) || [],
    };
  });
}

export function upsertCompetition(c: Competition): void {
  const mediaPhotosJson = JSON.stringify(c.mediaPhotos || []);
  const mediaVideosJson = JSON.stringify(c.mediaVideos || []);
  const hasOverall = c.hasOverallAward === false ? 0 : 1;

  db.transaction((tx) => {
    const compValues = {
      id: c.id,
      title: c.title,
      level: c.level,
      date: c.date,
      format: c.format,
      category: c.category,
      location: c.location,
      organizer: c.organizer,
      description: c.description,
      supervisorId: c.supervisorId,
      supervisorName: c.supervisorName,
      mainAward: c.mainAward,
      hasOverallAward: hasOverall,
      imageUrl: c.imageUrl || null,
      certificateNumber: c.certificateNumber || null,
      mediaPhotos: mediaPhotosJson,
      mediaVideos: mediaVideosJson,
      createdAt: c.createdAt || new Date().toISOString().split('T')[0],
    };

    tx.insert(competitions)
      .values(compValues)
      .onConflictDoUpdate({
        target: competitions.id,
        set: {
          title: compValues.title,
          level: compValues.level,
          date: compValues.date,
          format: compValues.format,
          category: compValues.category,
          location: compValues.location,
          organizer: compValues.organizer,
          description: compValues.description,
          supervisorId: compValues.supervisorId,
          supervisorName: compValues.supervisorName,
          mainAward: compValues.mainAward,
          hasOverallAward: compValues.hasOverallAward,
          imageUrl: compValues.imageUrl,
          certificateNumber: compValues.certificateNumber,
          mediaPhotos: compValues.mediaPhotos,
          mediaVideos: compValues.mediaVideos,
        },
      })
      .run();

    tx.delete(competitionParticipants)
      .where(eq(competitionParticipants.competitionId, c.id))
      .run();

    for (const p of c.participants || []) {
      const partId = p.id || `part-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      tx.insert(competitionParticipants)
        .values({
          id: partId,
          competitionId: c.id,
          studentId: p.studentId,
          studentName: p.studentName,
          award: p.award,
          score: p.score ?? null,
          placeDescription: p.placeDescription || null,
          roleInTeam: p.roleInTeam || null,
        })
        .run();
    }
  });

  syncAwards();
}

export function deleteCompetitionById(id: string): void {
  db.transaction((tx) => {
    tx.delete(competitionParticipants).where(eq(competitionParticipants.competitionId, id)).run();
    tx.delete(competitions).where(eq(competitions.id, id)).run();
  });
  syncAwards();
}

// ==========================================
// Categories & Faculties
// ==========================================
export function getAllCategories(): Category[] {
  return db
    .select()
    .from(categories)
    .orderBy(asc(categories.name))
    .all()
    .map((c) => ({
      id: c.id,
      name: c.name,
      description: c.description ?? undefined,
    }));
}

export function upsertCategory(cat: Category): void {
  db.insert(categories)
    .values({
      id: cat.id,
      name: cat.name,
      description: cat.description || null,
    })
    .onConflictDoUpdate({
      target: categories.id,
      set: {
        name: cat.name,
        description: cat.description || null,
      },
    })
    .run();
}

export function deleteCategoryById(id: string): void {
  db.delete(categories).where(eq(categories.id, id)).run();
}

export function getAllFaculties(): Faculty[] {
  return db
    .select()
    .from(faculties)
    .orderBy(asc(faculties.name))
    .all()
    .map((f) => ({
      id: f.id,
      name: f.name,
      shortCode: f.shortCode ?? undefined,
      description: f.description ?? undefined,
    }));
}

export function upsertFaculty(fac: Faculty): void {
  db.insert(faculties)
    .values({
      id: fac.id,
      name: fac.name,
      shortCode: fac.shortCode || null,
      description: fac.description || null,
    })
    .onConflictDoUpdate({
      target: faculties.id,
      set: {
        name: fac.name,
        shortCode: fac.shortCode || null,
        description: fac.description || null,
      },
    })
    .run();
}

export function deleteFacultyById(id: string): void {
  db.delete(faculties).where(eq(faculties.id, id)).run();
}

// ==========================================
// Settings & Internal Auth Storage
// ==========================================
export function getSettingValue(key: string): string | null {
  const row = db
    .select({ value: appSettings.value })
    .from(appSettings)
    .where(eq(appSettings.key, key))
    .get();
  return row ? row.value : null;
}

export function setSettingValue(key: string, value: string): void {
  const now = new Date().toISOString();
  db.insert(appSettings)
    .values({
      key,
      value,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: appSettings.key,
      set: {
        value,
        updatedAt: now,
      },
    })
    .run();
}

// ==========================================
// Static Files Queries
// ==========================================
export function getAllStaticFiles(): StaticFileRecord[] {
  const rows = db
    .select()
    .from(staticFiles)
    .orderBy(desc(staticFiles.createdAt))
    .all();

  return rows.map((f) => ({
    id: f.id,
    original_name: f.originalName,
    filename: f.filename,
    file_path: f.filePath,
    mime_type: f.mimeType,
    size_bytes: f.sizeBytes,
    category: f.category,
    entity_id: f.entityId ?? undefined,
    created_at: f.createdAt,
  }));
}

export function insertStaticFileRecord(params: {
  id: string;
  originalName: string;
  filename: string;
  filePath: string;
  mimeType: string;
  sizeBytes: number;
  category: string;
  entityId: string | null;
}): StaticFileRecord {
  const createdAt = new Date().toISOString();
  db.insert(staticFiles)
    .values({
      id: params.id,
      originalName: params.originalName,
      filename: params.filename,
      filePath: params.filePath,
      mimeType: params.mimeType,
      sizeBytes: params.sizeBytes,
      category: params.category,
      entityId: params.entityId,
      createdAt,
    })
    .run();

  return {
    id: params.id,
    original_name: params.originalName,
    filename: params.filename,
    file_path: params.filePath,
    mime_type: params.mimeType,
    size_bytes: params.sizeBytes,
    category: params.category,
    entity_id: params.entityId ?? undefined,
    created_at: createdAt,
  };
}

export function deleteStaticFileById(id: string): void {
  const file = db
    .select()
    .from(staticFiles)
    .where(eq(staticFiles.id, id))
    .get();

  if (file) {
    const uploadsRoot = path.resolve(uploadsDir);
    const safeBasename = path.basename(file.filename);
    const candidate = path.resolve(uploadsRoot, safeBasename);
    if (candidate.startsWith(uploadsRoot + path.sep) && fs.existsSync(candidate)) {
      fs.unlinkSync(candidate);
    }
    db.delete(staticFiles).where(eq(staticFiles.id, id)).run();
  }
}

// ==========================================
// Notifications Queries
// ==========================================
export function getAllNotifications(): AppNotification[] {
  const rows = db
    .select()
    .from(notifications)
    .orderBy(desc(notifications.createdAt))
    .all();

  return rows.map((n) => ({
    id: n.id,
    title: n.title,
    message: n.message,
    type: n.type as NotificationType,
    targetRole: (n.targetRole as AppNotification['targetRole']) || 'all',
    competitionId: n.competitionId ?? undefined,
    competitionTitle: n.competitionTitle ?? undefined,
    imageUrl: n.imageUrl ?? undefined,
    createdAt: n.createdAt,
    isRead: n.isRead === 1,
    priority: (n.priority as AppNotification['priority']) || 'normal',
  }));
}

export function upsertNotification(n: AppNotification): void {
  const values = {
    id: n.id,
    title: n.title,
    message: n.message,
    type: n.type,
    targetRole: n.targetRole || 'all',
    competitionId: n.competitionId || null,
    competitionTitle: n.competitionTitle || null,
    imageUrl: n.imageUrl || null,
    createdAt: n.createdAt || new Date().toISOString(),
    isRead: n.isRead ? 1 : 0,
    priority: n.priority || 'normal',
  };

  db.insert(notifications)
    .values(values)
    .onConflictDoUpdate({
      target: notifications.id,
      set: {
        title: values.title,
        message: values.message,
        type: values.type,
        targetRole: values.targetRole,
        competitionId: values.competitionId,
        competitionTitle: values.competitionTitle,
        imageUrl: values.imageUrl,
        isRead: values.isRead,
        priority: values.priority,
      },
    })
    .run();
}

export function setNotificationReadState(id: string, isRead: boolean): void {
  db.update(notifications)
    .set({ isRead: isRead ? 1 : 0 })
    .where(eq(notifications.id, id))
    .run();
}

export function markAllNotificationsRead(): void {
  db.update(notifications).set({ isRead: 1 }).run();
}

export function deleteNotificationById(id: string): void {
  db.delete(notifications).where(eq(notifications.id, id)).run();
}

// ==========================================
// Exemplary Contests Queries (Göreldeli Talyp & Topar)
// ==========================================
function computeTotalPointsFromConditions(
  conditionScores: Record<string, number>,
  conditionIds: string[]
): { sanitizedScores: Record<string, number>; totalPoints: number } {
  const sanitizedScores: Record<string, number> = {};
  let totalPoints = 0;

  for (const cid of conditionIds) {
    const raw = conditionScores[cid];
    const num = typeof raw === 'number' && Number.isFinite(raw) ? raw : Number(raw);
    const valid = Number.isFinite(num) && num >= 0 ? Math.round(num * 100) / 100 : 0;
    sanitizedScores[cid] = valid;
    totalPoints += valid;
  }

  return {
    sanitizedScores,
    totalPoints: Math.round(totalPoints * 100) / 100,
  };
}

export function getAllExemplaryContests(): ExemplaryContest[] {
  const contestRows = db
    .select()
    .from(exemplaryContests)
    .orderBy(desc(exemplaryContests.date), desc(exemplaryContests.createdAt))
    .all();

  const condRows = db
    .select()
    .from(exemplaryConditions)
    .orderBy(asc(exemplaryConditions.orderIndex))
    .all();

  const entryRows = db
    .select()
    .from(exemplaryEntries)
    .orderBy(desc(exemplaryEntries.totalPoints), asc(exemplaryEntries.name))
    .all();

  const condMap = new Map<string, ExemplaryCondition[]>();
  for (const c of condRows) {
    if (!condMap.has(c.contestId)) condMap.set(c.contestId, []);
    condMap.get(c.contestId)!.push({
      id: c.id,
      contestId: c.contestId,
      orderIndex: c.orderIndex,
      title: c.title,
      description: c.description ?? undefined,
      maxPoints: c.maxPoints,
    });
  }

  const entryMap = new Map<string, ExemplaryEntry[]>();
  for (const e of entryRows) {
    if (!entryMap.has(e.contestId)) entryMap.set(e.contestId, []);
    let parsedScores: Record<string, number> = {};
    try {
      const obj = JSON.parse(e.conditionScores || '{}');
      if (obj && typeof obj === 'object') {
        for (const [k, v] of Object.entries(obj)) {
          const n = Number(v);
          if (Number.isFinite(n)) parsedScores[k] = n;
        }
      }
    } catch {}

    entryMap.get(e.contestId)!.push({
      id: e.id,
      contestId: e.contestId,
      entryType: e.entryType as ExemplaryScope,
      personId: e.personId ?? undefined,
      name: e.name,
      faculty: e.faculty,
      courseOrYear: e.courseOrYear ?? undefined,
      supervisorName: e.supervisorName ?? undefined,
      memberSummary: e.memberSummary ?? undefined,
      photoUrl: e.photoUrl ?? undefined,
      conditionScores: parsedScores,
      totalPoints: e.totalPoints,
      notes: e.notes ?? undefined,
      createdAt: e.createdAt,
    });
  }

  return contestRows.map((row) => ({
    id: row.id,
    title: row.title,
    scope: row.scope as ExemplaryScope,
    academicYear: row.academicYear,
    date: row.date,
    location: row.location,
    description: row.description,
    isActive: row.isActive === 1,
    conditions: condMap.get(row.id) || [],
    entries: entryMap.get(row.id) || [],
    createdAt: row.createdAt,
  }));
}

export function upsertExemplaryContest(contest: ExemplaryContest): void {
  const nowDate = contest.createdAt || new Date().toISOString().split('T')[0];

  db.transaction((tx) => {
    const contestValues = {
      id: contest.id,
      title: contest.title,
      scope: contest.scope,
      academicYear: contest.academicYear || '2025-2026',
      date: contest.date || nowDate,
      location: contest.location || '',
      description: contest.description || '',
      isActive: contest.isActive === false ? 0 : 1,
      createdAt: nowDate,
    };

    tx.insert(exemplaryContests)
      .values(contestValues)
      .onConflictDoUpdate({
        target: exemplaryContests.id,
        set: {
          title: contestValues.title,
          scope: contestValues.scope,
          academicYear: contestValues.academicYear,
          date: contestValues.date,
          location: contestValues.location,
          description: contestValues.description,
          isActive: contestValues.isActive,
        },
      })
      .run();

    tx.delete(exemplaryConditions)
      .where(eq(exemplaryConditions.contestId, contest.id))
      .run();

    const activeCondIds: string[] = [];
    (contest.conditions || []).forEach((cond, idx) => {
      const condId = cond.id || `ex-cond-${Date.now()}-${idx}`;
      activeCondIds.push(condId);
      tx.insert(exemplaryConditions)
        .values({
          id: condId,
          contestId: contest.id,
          orderIndex: idx + 1,
          title: cond.title,
          description: cond.description || null,
          maxPoints: Number.isFinite(Number(cond.maxPoints)) ? Math.max(0, Number(cond.maxPoints)) : 100,
        })
        .run();
    });

    // Recalculate existing entries' totalPoints against the updated conditions list
    const existingEntries = tx
      .select()
      .from(exemplaryEntries)
      .where(eq(exemplaryEntries.contestId, contest.id))
      .all();

    for (const entry of existingEntries) {
      let parsed: Record<string, number> = {};
      try {
        parsed = JSON.parse(entry.conditionScores || '{}');
      } catch {}
      const { sanitizedScores, totalPoints } = computeTotalPointsFromConditions(parsed, activeCondIds);
      tx.update(exemplaryEntries)
        .set({
          entryType: contest.scope,
          conditionScores: JSON.stringify(sanitizedScores),
          totalPoints,
        })
        .where(eq(exemplaryEntries.id, entry.id))
        .run();
    }
  });
}

export function deleteExemplaryContestById(id: string): void {
  db.transaction((tx) => {
    tx.delete(exemplaryEntries).where(eq(exemplaryEntries.contestId, id)).run();
    tx.delete(exemplaryConditions).where(eq(exemplaryConditions.contestId, id)).run();
    tx.delete(exemplaryContests).where(eq(exemplaryContests.id, id)).run();
  });
}

export function upsertExemplaryEntry(contestId: string, entry: ExemplaryEntry): void {
  db.transaction((tx) => {
    const contest = tx
      .select({ id: exemplaryContests.id, scope: exemplaryContests.scope })
      .from(exemplaryContests)
      .where(eq(exemplaryContests.id, contestId))
      .get();

    if (!contest) {
      throw new Error('Saýlanan Göreldeli bäsleşik tapylmady.');
    }

    const condIds = tx
      .select({ id: exemplaryConditions.id })
      .from(exemplaryConditions)
      .where(eq(exemplaryConditions.contestId, contestId))
      .all()
      .map((c) => c.id);

    const { sanitizedScores, totalPoints } = computeTotalPointsFromConditions(
      entry.conditionScores || {},
      condIds
    );

    const payload = {
      id: entry.id,
      contestId,
      entryType: (entry.entryType || contest.scope) as ExemplaryScope,
      personId: entry.personId || null,
      name: entry.name,
      faculty: entry.faculty || '',
      courseOrYear: entry.courseOrYear || null,
      supervisorName: entry.supervisorName || null,
      memberSummary: entry.memberSummary || null,
      photoUrl: entry.photoUrl || '/src/assets/images/hero_students_award_1791991763853.jpg',
      conditionScores: JSON.stringify(sanitizedScores),
      totalPoints,
      notes: entry.notes || null,
      createdAt: entry.createdAt || new Date().toISOString().split('T')[0],
    };

    tx.insert(exemplaryEntries)
      .values(payload)
      .onConflictDoUpdate({
        target: exemplaryEntries.id,
        set: {
          entryType: payload.entryType,
          personId: payload.personId,
          name: payload.name,
          faculty: payload.faculty,
          courseOrYear: payload.courseOrYear,
          supervisorName: payload.supervisorName,
          memberSummary: payload.memberSummary,
          photoUrl: payload.photoUrl,
          conditionScores: payload.conditionScores,
          totalPoints: payload.totalPoints,
          notes: payload.notes,
        },
      })
      .run();
  });
}

export function saveExemplaryContestScores(
  contestId: string,
  updates: Array<{ entryId: string; conditionScores: Record<string, number>; notes?: string }>
): void {
  db.transaction((tx) => {
    const condIds = tx
      .select({ id: exemplaryConditions.id })
      .from(exemplaryConditions)
      .where(eq(exemplaryConditions.contestId, contestId))
      .all()
      .map((c) => c.id);

    for (const item of updates) {
      const { sanitizedScores, totalPoints } = computeTotalPointsFromConditions(
        item.conditionScores || {},
        condIds
      );
      const setPayload: {
        conditionScores: string;
        totalPoints: number;
        notes?: string | null;
      } = {
        conditionScores: JSON.stringify(sanitizedScores),
        totalPoints,
      };
      if (item.notes !== undefined) {
        setPayload.notes = item.notes || null;
      }

      tx.update(exemplaryEntries)
        .set(setPayload)
        .where(eq(exemplaryEntries.id, item.entryId))
        .run();
    }
  });
}

export function deleteExemplaryEntryById(contestId: string, entryId: string): void {
  db.delete(exemplaryEntries)
    .where(sql`${exemplaryEntries.id} = ${entryId} AND ${exemplaryEntries.contestId} = ${contestId}`)
    .run();
}

// ==========================================
// Student Works Queries (Diplom işleri & Ýyllyk işleri)
// ==========================================
function sanitizeWorkFileUrl(raw?: string | null): string | null {
  const val = (raw || '').trim();
  if (!val) return null;
  const lower = val.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
    return null;
  }
  if (
    val.startsWith('/uploads/') ||
    val.startsWith('/assets/') ||
    val.startsWith('/src/assets/') ||
    lower.startsWith('https://') ||
    lower.startsWith('http://')
  ) {
    return val;
  }
  return null;
}

export function seedStudentWorks(): void {
  const nowDate = new Date().toISOString().split('T')[0];
  const samples: Array<typeof studentWorks.$inferInsert> = [
    {
      id: 'sw-diplom-1',
      workType: 'diplom',
      studentId: 'p-1',
      studentName: 'Amanow Merdan Myradowiç',
      studentGroup: '401-nji topar (4-nji kurs)',
      faculty: 'Kompýuter ylymlary we maglumat tehnologiýalary fakulteti',
      supervisorId: 'm-1',
      supervisorName: 'Garryýew Serdar Amanowiç',
      academicYear: '2025-2026',
      topic: 'Korporatiw maglumat torlarynda emeli aň arkaly kiberhüjümleri irki tapgyrda ýüze çykarmak ulgamy',
      subject: 'Maglumat howpsuzlygy we kriptografiýa',
      grade: '5 (Örän gowy)',
      fileUrl: null,
      fileName: null,
      summary:
        'Diplom işinde häzirki zaman korporatiw torlarynda anomal trafik paketlerini maşynlaýyn öwreniş modelleri arkaly real wagtda seljerýän we howplary öňünden duýdurýan programma toplumy işlenip düzüldi.',
      createdAt: nowDate,
    },
    {
      id: 'sw-diplom-2',
      workType: 'diplom',
      studentId: 'p-alumni-2',
      studentName: 'Orazowa Maral Geldiýewna',
      studentGroup: 'Öňki 501-nji topar',
      faculty: 'Kiberfiziki ulgamlar we robototehnika fakulteti',
      supervisorId: 'm-2',
      supervisorName: 'Baýramowa Jennet Amanowna',
      academicYear: '2024-2025',
      topic: 'Awtonom mobil robotlar üçin kompýuter görüşi esasynda päsgelçiliklerden sowlup geçmek algoritmi',
      subject: 'Robototehnika we mehatronika ulgamlary',
      grade: '5 (Tapawutlanan)',
      fileUrl: null,
      fileName: null,
      summary:
        'Bu diplom taslamasynda LiDAR we stereokamera maglumatlaryny birleşdirip, ýapyk we açyk giňişlikde hereket edýän robot platformasynyň ýol meýilleşdirişi matematiki taýdan esaslandyryldy we synagdan geçirildi.',
      createdAt: '2025-06-14',
    },
    {
      id: 'sw-yyllyk-1',
      workType: 'yyllyk',
      studentId: 'p-2',
      studentName: 'Gurbanowa Aýna Kakajanowna',
      studentGroup: '302-nji topar (3-nji kurs)',
      faculty: 'Kiberfiziki ulgamlar we robototehnika fakulteti',
      supervisorId: 'm-2',
      supervisorName: 'Baýramowa Jennet Amanowna',
      academicYear: '2025-2026',
      topic: 'Ýyladyşhanalar üçin IoT sensorlar torunyň esasynda awtomatiki mikroklimate gözegçilik moduly',
      subject: 'Mikrokontrollerler we goşulan ulgamlar',
      grade: '5 (Örän gowy)',
      fileUrl: null,
      fileName: null,
      summary:
        'Ýyllyk işde ESP32 mikrokontrolleri we çyglylyk-ýylylyk datçikleri arkaly ýyladyşhananyň suwaryş hem-de howalandyryş ulgamlaryny awtomatik dolandyrýan enjamly-programma toplumy taýýarlanyldy.',
      createdAt: nowDate,
    },
    {
      id: 'sw-yyllyk-2',
      workType: 'yyllyk',
      studentId: 'p-3',
      studentName: 'Saparow Guwanç Orazowiç',
      studentGroup: '201-nji topar (2-nji kurs)',
      faculty: 'Amaly matematika we tebigy ylymlar fakulteti',
      supervisorId: 'm-1',
      supervisorName: 'Garryýew Serdar Amanowiç',
      academicYear: '2025-2026',
      topic: 'Graf algoritmleri arkaly şäher içi ulag ugurlarynyň iň gysga marşrutlaryny optimizirlemek',
      subject: 'Diskret matematika we algoritmler nazaryýeti',
      grade: '4 (Gowy)',
      fileUrl: null,
      fileName: null,
      summary:
        'Deýkstra we A* algoritmleriniň deňeşdirme seljermesi geçirilip, Aşgabat şäheriniň mysalynda ýol hereketiniň ýüklenişine görä dinamik ugur kesgitleýji model işlenip düzüldi.',
      createdAt: nowDate,
    },
  ];

  db.transaction((tx) => {
    for (const s of samples) {
      tx.insert(studentWorks).values(s).onConflictDoNothing().run();
    }
  });
}

export function getAllStudentWorks(): StudentWork[] {
  const rows = db
    .select()
    .from(studentWorks)
    .orderBy(desc(studentWorks.academicYear), desc(studentWorks.createdAt))
    .all();

  return rows.map((r) => ({
    id: r.id,
    workType: (r.workType === 'diplom' ? 'diplom' : 'yyllyk') as StudentWorkType,
    studentId: r.studentId ?? undefined,
    studentName: r.studentName,
    studentGroup: r.studentGroup ?? undefined,
    faculty: r.faculty ?? undefined,
    supervisorId: r.supervisorId ?? undefined,
    supervisorName: r.supervisorName,
    academicYear: r.academicYear,
    topic: r.topic,
    subject: r.subject,
    grade: r.grade,
    fileUrl: r.fileUrl ?? undefined,
    fileName: r.fileName ?? undefined,
    summary: r.summary,
    createdAt: r.createdAt,
  }));
}

export function upsertStudentWork(work: StudentWork): void {
  const normalizedType: StudentWorkType = work.workType === 'diplom' ? 'diplom' : 'yyllyk';
  const safeFileUrl = sanitizeWorkFileUrl(work.fileUrl);
  const payload = {
    id: work.id,
    workType: normalizedType,
    studentId: work.studentId?.trim() || null,
    studentName: work.studentName.trim(),
    studentGroup: work.studentGroup?.trim() || null,
    faculty: work.faculty?.trim() || null,
    supervisorId: work.supervisorId?.trim() || null,
    supervisorName: work.supervisorName.trim(),
    academicYear: work.academicYear.trim(),
    topic: work.topic.trim(),
    subject: work.subject.trim(),
    grade: work.grade.trim(),
    fileUrl: safeFileUrl,
    fileName: safeFileUrl ? work.fileName?.trim() || null : null,
    summary: work.summary.trim(),
    createdAt: work.createdAt || new Date().toISOString().split('T')[0],
  };

  db.insert(studentWorks)
    .values(payload)
    .onConflictDoUpdate({
      target: studentWorks.id,
      set: {
        workType: payload.workType,
        studentId: payload.studentId,
        studentName: payload.studentName,
        studentGroup: payload.studentGroup,
        faculty: payload.faculty,
        supervisorId: payload.supervisorId,
        supervisorName: payload.supervisorName,
        academicYear: payload.academicYear,
        topic: payload.topic,
        subject: payload.subject,
        grade: payload.grade,
        fileUrl: payload.fileUrl,
        fileName: payload.fileName,
        summary: payload.summary,
      },
    })
    .run();
}

export function deleteStudentWorkById(id: string): void {
  db.delete(studentWorks).where(eq(studentWorks.id, id)).run();
}

// ==========================================
// Database Backup / Restore / Reset Helpers
// ==========================================
const RESTORE_TABLE_WHITELIST = [
  'categories',
  'faculties',
  'people',
  'competitions',
  'competition_participants',
  'exemplary_contests',
  'exemplary_conditions',
  'exemplary_entries',
  'student_works',
  'app_settings',
  'static_files',
  'notifications',
] as const;

export function checkpointDatabase(): void {
  sqlite.pragma('wal_checkpoint(FULL)');
}

export function restoreDatabaseFromRows(readRows: Record<string, any[]>): void {
  // Preserve current admin credentials if active so restoring an old backup never locks out the current admin
  const currentAdminUser = getSettingValue('admin_username');
  const currentAdminHash = getSettingValue('admin_password_hash');

  const tx = sqlite.transaction(() => {
    db.delete(studentWorks).run();
    db.delete(exemplaryEntries).run();
    db.delete(exemplaryConditions).run();
    db.delete(exemplaryContests).run();
    db.delete(competitionParticipants).run();
    db.delete(competitions).run();
    db.delete(people).run();
    db.delete(categories).run();
    db.delete(faculties).run();
    db.delete(appSettings).run();
    db.delete(staticFiles).run();
    db.delete(notifications).run();

    for (const tbl of RESTORE_TABLE_WHITELIST) {
      const rows = readRows[tbl];
      if (!rows || rows.length === 0) continue;

      const validColumns = sqlite
        .prepare(`PRAGMA table_info(${tbl})`)
        .all()
        .map((c: any) => String(c.name));

      const validColSet = new Set(validColumns);
      const cols = Object.keys(rows[0]).filter((col) => validColSet.has(col));
      if (cols.length === 0) continue;

      const placeholders = cols.map(() => '?').join(', ');
      const stmt = sqlite.prepare(
        `INSERT OR REPLACE INTO ${tbl} (${cols.join(', ')}) VALUES (${placeholders})`
      );

      for (const row of rows) {
        stmt.run(...cols.map((c) => row[c]));
      }
    }
  });

  tx();

  if (currentAdminHash) {
    setSettingValue('admin_password_hash', currentAdminHash);
  }
  if (currentAdminUser) {
    setSettingValue('admin_username', currentAdminUser);
  }

  syncAwards();
}

export function resetDatabaseToDefaults(): void {
  db.transaction((tx) => {
    tx.delete(studentWorks).run();
    tx.delete(exemplaryEntries).run();
    tx.delete(exemplaryConditions).run();
    tx.delete(exemplaryContests).run();
    tx.delete(competitionParticipants).run();
    tx.delete(competitions).run();
    tx.delete(people).run();
    tx.delete(categories).run();
    tx.delete(faculties).run();
    tx.delete(staticFiles).run();
    tx.delete(notifications).run();
    tx.delete(appSettings).where(inArray(appSettings.key, Array.from(PUBLIC_SETTING_KEYS))).run();
  });

  seedDatabase();
  const heroSetting = getSettingValue('main_hero_image');
  if (!heroSetting) {
    setSettingValue('main_hero_image', DEFAULT_HERO_IMAGE);
  }
}
