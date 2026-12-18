import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { LeaderboardStudent, LeaderboardSupervisor, Competition, Person, ExemplaryContest, StudentWork } from '../types';

function formatAlumniYearLabel(item: { graduationAcademicYear?: string; graduationYear?: number }): string {
  if (item.graduationAcademicYear) {
    return `Uçurym (${item.graduationAcademicYear} okuw ýyly)`;
  }
  const y = item.graduationYear || 2024;
  return `Uçurym (${y - 1}-${y} okuw ýyly)`;
}

export interface FacultyReportSummary {
  faculty: string;
  winnersCount: number;
  gold: number;
  silver: number;
  bronze: number;
  totalAwards: number;
}

export interface ExportPdfOptions {
  students: LeaderboardStudent[];
  supervisors: LeaderboardSupervisor[];
  competitions: Competition[];
  facultySummaries?: FacultyReportSummary[];
  researchers?: Person[];
  studentWorks?: StudentWork[];
  exemplaryContests?: ExemplaryContest[];
  academicYear?: string;
  reportTitle?: string;
}

export interface ExportPeoplePdfOptions {
  people: Person[];
  filterSummary?: string;
  reportTitle?: string;
}

export interface ExportLeaderboardPdfOptions {
  tab: 'students' | 'supervisors' | 'groups';
  students: LeaderboardStudent[];
  supervisors: LeaderboardSupervisor[];
  groups: Array<{ group: string; points: number; gold: number; silver: number; bronze: number; count: number }>;
  statusLabel?: string;
}

// Scoped browser print helper for clean CSS @media print reports
export function triggerScopedPrint(target: 'leaderboard' | 'people' | 'modal'): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  document.body.setAttribute('data-print-target', target);

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    document.body.removeAttribute('data-print-target');
  };

  window.addEventListener('afterprint', cleanup, { once: true });
  // Small tick ensures DOM print-only sections/styles settle before print dialog
  setTimeout(() => {
    window.print();
    setTimeout(cleanup, 1500);
  }, 50);
}

// Module cache for UTF-8 Serif TTF fonts (Times New Roman compatible with full Turkmen glyphs)
let cachedRegularFontB64: string | null = null;
let cachedBoldFontB64: string | null = null;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function registerTnrUnicodeFont(doc: jsPDF): Promise<string> {
  try {
    if (!cachedRegularFontB64 || !cachedBoldFontB64) {
      const [regRes, boldRes] = await Promise.all([
        fetch('/fonts/NotoSerif-Regular.ttf'),
        fetch('/fonts/NotoSerif-Bold.ttf'),
      ]);
      if (!regRes.ok || !boldRes.ok) {
        return 'times';
      }
      const [regBuf, boldBuf] = await Promise.all([regRes.arrayBuffer(), boldRes.arrayBuffer()]);
      cachedRegularFontB64 = arrayBufferToBase64(regBuf);
      cachedBoldFontB64 = arrayBufferToBase64(boldBuf);
    }

    doc.addFileToVFS('NotoSerif-Regular.ttf', cachedRegularFontB64);
    doc.addFont('NotoSerif-Regular.ttf', 'TNR', 'normal');
    doc.addFileToVFS('NotoSerif-Bold.ttf', cachedBoldFontB64);
    doc.addFont('NotoSerif-Bold.ttf', 'TNR', 'bold');
    return 'TNR';
  } catch {
    return 'times';
  }
}

// Direct PDF file generator using jsPDF with Times New Roman 14/16pt typography and Turkmen UTF-8 support
export async function downloadArchivalPdfFile({
  students,
  supervisors,
  competitions,
  facultySummaries = [],
  researchers = [],
  studentWorks = [],
  exemplaryContests = [],
  academicYear,
  reportTitle,
}: ExportPdfOptions): Promise<void> {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: 'a4',
  });

  const fontName = await registerTnrUnicodeFont(doc);
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const centerX = pageWidth / 2;

  const totalGold = students.reduce((acc, s) => acc + (s.goldCount || 0), 0);
  const totalSilver = students.reduce((acc, s) => acc + (s.silverCount || 0), 0);
  const totalBronze = students.reduce((acc, s) => acc + (s.bronzeCount || 0), 0);

  // Header (16pt title, 14pt subtitle & metadata)
  doc.setFont(fontName, 'bold');
  doc.setFontSize(16);
  doc.text('TÜRKMENISTANYŇ BILIM MINISTRLIGI', centerX, 42, { align: 'center' });

  doc.setFont(fontName, 'normal');
  doc.setFontSize(14);
  doc.text('Ýokary Okuw Mekdepleriniň Zehinli Ýaşlar we Bäsleşikler Binýady', centerX, 62, { align: 'center' });

  doc.setFont(fontName, 'bold');
  doc.setFontSize(16);
  const titleText = reportTitle || (
    academicYear
      ? `${academicYear} OKUW ÝYLY BOÝUNÇA ÝYLLYK INSTITUSIONAL HASABAT`
      : '«GÖRELDELI» — ÝOKARY OKUW MEKDEBINIŇ ÝYLLYK INSTITUSIONAL HASABATY'
  );
  const wrappedTitle = doc.splitTextToSize(titleText, pageWidth - 80);
  doc.text(wrappedTitle, centerX, 84, { align: 'center' });

  const afterTitleY = 84 + wrappedTitle.length * 18;
  doc.setFont(fontName, 'normal');
  doc.setFontSize(14);
  doc.text(
    `Senesi: ${new Date().toLocaleDateString('tk-TM')} ý.   |   Belgisi: GR-REP-${Date.now().toString().slice(-6)}`,
    centerX,
    afterTitleY + 4,
    { align: 'center' }
  );

  // Summary KPI box (14pt)
  autoTable(doc, {
    startY: afterTitleY + 18,
    margin: { left: 36, right: 36 },
    head: [['Ýeňiji Talyplar', 'Mugallym / Alym', 'Bäsleşikler', 'Altyn / Kümüş / Bürünç', 'Diplom & Ýyllyk']],
    body: [[
      `${students.length} talyp`,
      `${supervisors.length} mug. / ${researchers.length} alym`,
      `${competitions.length} bäsleşik`,
      `${totalGold}A / ${totalSilver}K / ${totalBronze}B`,
      `${studentWorks.length} iş`,
    ]],
    theme: 'grid',
    styles: {
      font: fontName,
      fontSize: 14,
      textColor: [0, 0, 0],
      cellPadding: 6,
      halign: 'center',
    },
    headStyles: {
      fillColor: [230, 240, 235],
      textColor: [0, 0, 0],
      fontStyle: 'bold',
      fontSize: 14,
      halign: 'center',
    },
  });

  let currentY = (doc as any).lastAutoTable.finalY + 24;
  let sectionNo = 1;
  const romanNums = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  const nextHeading = (title: string) => {
    const num = romanNums[sectionNo - 1] || String(sectionNo);
    sectionNo += 1;
    return `${num}. ${title}`;
  };

  // Optional Section: Faculty Breakdown Summary
  if (facultySummaries.length > 0) {
    if (currentY > pageHeight - 110) {
      doc.addPage();
      currentY = 42;
    }
    doc.setFontSize(16);
    doc.setFont(fontName, 'bold');
    doc.text(nextHeading('Fakultetler boýunça Ýyllyk Netijeleriň Jemleýji Tablisasy'), 36, currentY);

    autoTable(doc, {
      startY: currentY + 10,
      margin: { left: 36, right: 36 },
      head: [['№', 'Fakultetiň Ady', 'Ýeňiji Talyplar', 'Altyn', 'Kümüş', 'Bürünç', 'Jemi Baýrak']],
      body: facultySummaries.map((f, idx) => [
        idx + 1,
        f.faculty,
        `${f.winnersCount} talyp`,
        f.gold,
        f.silver,
        f.bronze,
        f.totalAwards,
      ]),
      theme: 'grid',
      styles: { font: fontName, fontSize: 14, textColor: [0, 0, 0], cellPadding: 5 },
      headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0], fontStyle: 'bold', fontSize: 14, halign: 'center' },
      columnStyles: {
        0: { halign: 'center', cellWidth: 36 },
        2: { halign: 'center', cellWidth: 105 },
        3: { halign: 'center', cellWidth: 64 },
        4: { halign: 'center', cellWidth: 64 },
        5: { halign: 'center', cellWidth: 64 },
        6: { halign: 'center', fontStyle: 'bold', cellWidth: 85 },
      },
    });
    currentY = (doc as any).lastAutoTable.finalY + 24;
  }

  if (currentY > pageHeight - 110) {
    doc.addPage();
    currentY = 42;
  }

  // Students Table (16pt heading, 14pt table)
  doc.setFontSize(16);
  doc.setFont(fontName, 'bold');
  doc.text(nextHeading('Zehinli Talyplaryň we Uçurymlaryň Gazanan Ýeňişleriniň Sanawy'), 36, currentY);

  const studentRows = students.map((s, idx) => [
    idx + 1,
    s.fullName,
    s.type === 'gutaran' ? formatAlumniYearLabel(s) : `${s.course || 3}-nji kurs (${s.groupName})`,
    s.faculty,
    `${s.goldCount}A / ${s.silverCount}K / ${s.bronzeCount}B`,
    s.highestAward || 'Sylagly',
  ]);

  autoTable(doc, {
    startY: currentY + 10,
    margin: { left: 36, right: 36 },
    head: [['№', 'Familiýasy, Ady', 'Kursy / Topary', 'Fakulteti', 'Medallar', 'Esasy Sylagy']],
    body: studentRows.length > 0 ? studentRows : [['—', 'Saýlanan döwür boýunça ýeňiji talyp ýok', '—', '—', '—', '—']],
    theme: 'grid',
    styles: {
      font: fontName,
      fontSize: 14,
      textColor: [0, 0, 0],
      cellPadding: 5,
    },
    headStyles: {
      fillColor: [240, 240, 240],
      textColor: [0, 0, 0],
      fontStyle: 'bold',
      fontSize: 14,
      halign: 'center',
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 36 },
      4: { halign: 'center', cellWidth: 110 },
      5: { halign: 'center', fontStyle: 'bold' },
    },
  });

  currentY = (doc as any).lastAutoTable.finalY + 24;
  if (currentY > pageHeight - 110) {
    doc.addPage();
    currentY = 42;
  }

  // Supervisors Table (16pt heading, 14pt table)
  doc.setFontSize(16);
  doc.setFont(fontName, 'bold');
  doc.text(nextHeading('Ýolbaşçy Mugallymlaryň we Kafedralaryň Reýting Sanawy'), 36, currentY);

  const supervisorRows = supervisors.map((m, idx) => [
    idx + 1,
    m.fullName,
    `${m.academicTitle || 'Mugallym'}`,
    m.department,
    `${m.mentoredStudentsCount} talyp`,
    `${m.goldCount}A / ${m.silverCount}K / ${m.bronzeCount}B`,
  ]);

  autoTable(doc, {
    startY: currentY + 10,
    margin: { left: 36, right: 36 },
    head: [['№', 'Mugallymyň Ady', 'Wezipesi / Derejesi', 'Kafedrasy', 'Ýeňijiler', 'Medallar']],
    body: supervisorRows.length > 0 ? supervisorRows : [['—', 'Maglumat ýok', '—', '—', '—', '—']],
    theme: 'grid',
    styles: {
      font: fontName,
      fontSize: 14,
      textColor: [0, 0, 0],
      cellPadding: 5,
    },
    headStyles: {
      fillColor: [240, 240, 240],
      textColor: [0, 0, 0],
      fontStyle: 'bold',
      fontSize: 14,
      halign: 'center',
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 36 },
      4: { halign: 'center', cellWidth: 95 },
      5: { halign: 'center', fontStyle: 'bold', cellWidth: 110 },
    },
  });

  currentY = (doc as any).lastAutoTable.finalY + 24;
  if (currentY > pageHeight - 110) {
    doc.addPage();
    currentY = 42;
  }

  // Competitions Table (16pt heading, 14pt table)
  doc.setFontSize(16);
  doc.setFont(fontName, 'bold');
  doc.text(nextHeading('Bäsleşikleriň we Olimpiadalaryň Doly Ýyllyk Sanawy'), 36, currentY);

  const competitionRows = competitions.map((c, idx) => [
    idx + 1,
    c.title,
    c.level,
    c.date,
    c.supervisorName || '—',
    c.mainAward,
  ]);

  autoTable(doc, {
    startY: currentY + 10,
    margin: { left: 36, right: 36 },
    head: [['№', 'Bäsleşigiň Ady', 'Derejesi', 'Senesi', 'Ýolbaşçy', 'Esasy Sylagy']],
    body: competitionRows.length > 0 ? competitionRows : [['—', 'Saýlanan döwürde bäsleşik hasaba alynmady', '—', '—', '—', '—']],
    theme: 'grid',
    styles: {
      font: fontName,
      fontSize: 14,
      textColor: [0, 0, 0],
      cellPadding: 5,
    },
    headStyles: {
      fillColor: [240, 240, 240],
      textColor: [0, 0, 0],
      fontStyle: 'bold',
      fontSize: 14,
      halign: 'center',
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 36 },
      2: { halign: 'center', cellWidth: 90 },
      3: { halign: 'center', cellWidth: 95 },
      5: { halign: 'center', fontStyle: 'bold' },
    },
  });

  currentY = (doc as any).lastAutoTable.finalY + 24;

  // Optional Section: Scientific Researchers
  if (researchers.length > 0) {
    if (currentY > pageHeight - 110) {
      doc.addPage();
      currentY = 42;
    }
    doc.setFontSize(16);
    doc.setFont(fontName, 'bold');
    doc.text(nextHeading('Ylmy Işgärleriň we Alymlaryň Ylmy-Barlag Netijeleri'), 36, currentY);

    autoTable(doc, {
      startY: currentY + 10,
      margin: { left: 36, right: 36 },
      head: [['№', 'Ady, Familiýasy', 'Ylmy Derejesi', 'Ylmy Işiniň Temasy', 'Makala / Patent', 'Netijesi']],
      body: researchers.map((r, idx) => [
        idx + 1,
        `${r.lastName} ${r.firstName}`,
        r.scientificDegree || r.academicTitle || '—',
        r.researchTopic || '—',
        `${r.publicationsCount ?? 0} / ${r.patentsCount ?? 0}`,
        r.researchResults || '—',
      ]),
      theme: 'grid',
      styles: { font: fontName, fontSize: 14, textColor: [0, 0, 0], cellPadding: 5 },
      headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0], fontStyle: 'bold', fontSize: 14, halign: 'center' },
      columnStyles: {
        0: { halign: 'center', cellWidth: 36 },
        4: { halign: 'center', cellWidth: 90 },
      },
    });
    currentY = (doc as any).lastAutoTable.finalY + 24;
  }

  // Optional Section: Diplom & Ýyllyk Works
  if (studentWorks.length > 0) {
    if (currentY > pageHeight - 110) {
      doc.addPage();
      currentY = 42;
    }
    doc.setFontSize(16);
    doc.setFont(fontName, 'bold');
    doc.text(nextHeading('Talyplaryň Goralan Diplom we Ýyllyk İşleri'), 36, currentY);

    autoTable(doc, {
      startY: currentY + 10,
      margin: { left: 36, right: 36 },
      head: [['№', 'Görnüşi', 'Talyp', 'Ylmy Ýolbaşçy', 'Temasy', 'Ýyly', 'Bahasy']],
      body: studentWorks.map((w, idx) => [
        idx + 1,
        w.workType === 'diplom' ? 'Diplom işi' : 'Ýyllyk işi',
        w.studentName,
        w.supervisorName,
        w.topic,
        w.academicYear,
        w.grade,
      ]),
      theme: 'grid',
      styles: { font: fontName, fontSize: 14, textColor: [0, 0, 0], cellPadding: 5 },
      headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0], fontStyle: 'bold', fontSize: 14, halign: 'center' },
      columnStyles: {
        0: { halign: 'center', cellWidth: 32 },
        1: { halign: 'center', cellWidth: 74 },
        5: { halign: 'center', cellWidth: 72 },
        6: { halign: 'center', fontStyle: 'bold', cellWidth: 80 },
      },
    });
    currentY = (doc as any).lastAutoTable.finalY + 24;
  }

  // Optional Section: Exemplary Contests (Göreldeli Talyp / Topar)
  if (exemplaryContests.length > 0) {
    if (currentY > pageHeight - 110) {
      doc.addPage();
      currentY = 42;
    }
    doc.setFontSize(16);
    doc.setFont(fontName, 'bold');
    doc.text(nextHeading('«Göreldeli Talyp» we «Göreldeli Topar» Ýörite Ýaryşlarynyň Jemleri'), 36, currentY);

    const exemplaryRows = exemplaryContests.map((ec, idx) => {
      const sorted = [...(ec.entries || [])].sort((a, b) => b.totalPoints - a.totalPoints);
      const leader = sorted[0];
      return [
        idx + 1,
        ec.title,
        ec.scope === 'talyp' ? 'Göreldeli Talyp' : 'Göreldeli Topar',
        ec.academicYear,
        `${ec.entries.length} gatnaşyjy`,
        leader ? `${leader.name} (${leader.totalPoints} bal)` : '—',
      ];
    });

    autoTable(doc, {
      startY: currentY + 10,
      margin: { left: 36, right: 36 },
      head: [['№', 'Ýaryşyň Ady', 'Görnüşi', 'Okuw Ýyly', 'Gatnaşyjylar', 'Öňdebaryjy / Ýeňiji']],
      body: exemplaryRows,
      theme: 'grid',
      styles: { font: fontName, fontSize: 14, textColor: [0, 0, 0], cellPadding: 5 },
      headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0], fontStyle: 'bold', fontSize: 14, halign: 'center' },
      columnStyles: {
        0: { halign: 'center', cellWidth: 34 },
        3: { halign: 'center', cellWidth: 78 },
        4: { halign: 'center', cellWidth: 88 },
      },
    });
    currentY = (doc as any).lastAutoTable.finalY + 24;
  }

  // Official Signatures and Seal (16pt heading, 14pt lines)
  let sigY = currentY + 6;
  if (sigY > pageHeight - 120) {
    doc.addPage();
    sigY = 50;
  }

  doc.setFontSize(16);
  doc.setFont(fontName, 'bold');
  doc.text('Resmi Tassyklama we Jogapkärler:', 36, sigY);

  doc.setFont(fontName, 'normal');
  doc.setFontSize(14);
  doc.text('Ýokary okuw mekdebiniň rektory: ___________________ / Prof. Dr. A. Myradow', 36, sigY + 24);
  doc.text('Okuw işleri boýunça prorektor: ___________________ / Dos. B. Berdiýew', 36, sigY + 46);
  doc.text('Ylmy işler we bäsleşikler boýunça prorektor: ___________________ / Dr. S. Garryýew', 36, sigY + 68);
  doc.text(`Hasabat senesi: ${new Date().toLocaleDateString('tk-TM')} ý.`, 36, sigY + 90);

  // Official Seal Circle
  const sealX = pageWidth - 110;
  doc.setDrawColor(0, 0, 0);
  doc.circle(sealX, sigY + 46, 36);
  doc.setFontSize(14);
  doc.setFont(fontName, 'bold');
  doc.text('M.Ý.', sealX, sigY + 51, { align: 'center' });

  const fileNamePrefix = academicYear ? `Goreldeli_${academicYear.replace(/[^a-zA-Z0-9]/g, '_')}_Hasabat` : 'Goreldeli_Yyllyk_Institusional_Hasabat';
  doc.save(`${fileNamePrefix}_${new Date().toISOString().split('T')[0]}.pdf`);
}

// Export filtered PeopleDirectory list as PDF in Times New Roman 14/16pt
export async function downloadPeoplePdfFile({
  people,
  filterSummary,
  reportTitle,
}: ExportPeoplePdfOptions): Promise<void> {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: 'a4',
  });

  const fontName = await registerTnrUnicodeFont(doc);
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const centerX = pageWidth / 2;

  doc.setFont(fontName, 'bold');
  doc.setFontSize(16);
  doc.text('TÜRKMENISTANYŇ BILIM MINISTRLIGI', centerX, 42, { align: 'center' });

  doc.setFont(fontName, 'normal');
  doc.setFontSize(14);
  doc.text('«GÖRELDELI» — Ýeňiji Talyplar we Ýolbaşçy Mugallymlar Binýady', centerX, 62, { align: 'center' });

  doc.setFont(fontName, 'bold');
  doc.setFontSize(16);
  doc.text(reportTitle || 'GÖRELDELI TALYPLARYŇ WE MUGALLYMLARYŇ RESMI SANAWY', centerX, 88, { align: 'center' });

  doc.setFont(fontName, 'normal');
  doc.setFontSize(14);
  const metaText = `Senesi: ${new Date().toLocaleDateString('tk-TM')} ý.   |   Jemi şahs: ${people.length}${filterSummary ? `   |   ${filterSummary}` : ''}`;
  const wrappedMeta = doc.splitTextToSize(metaText, pageWidth - 72);
  doc.text(wrappedMeta, centerX, 110, { align: 'center' });

  const startY = 112 + wrappedMeta.length * 16;

  const rows = people.map((p, idx) => {
    const fullName = `${p.lastName} ${p.firstName} ${p.fatherName || ''}`.trim();
    const isStaff = p.type === 'isgar';
    const roleLabel =
      p.type === 'gutaran'
        ? formatAlumniYearLabel(p)
        : p.type === 'talyp'
        ? `Talyp${p.course ? ` · ${p.course}-nji kurs` : ''}${p.groupName ? ` (${p.groupName})` : ''}`
        : isStaff
        ? `Ylmy işgär · ${p.scientificDegree || p.academicTitle || 'Barlagçy'}${p.groupName ? ` (${p.groupName})` : ''}`
        : `Ýolbaşçy mugallym · ${p.academicTitle || 'Mugallym'}${p.groupName ? ` (${p.groupName})` : ''}`;
    return [
      idx + 1,
      fullName,
      roleLabel,
      p.faculty || '—',
      isStaff ? '—' : `${p.goldMedals}A / ${p.silverMedals}K / ${p.bronzeMedals}B`,
      isStaff ? '—' : `${p.points}`,
    ];
  });

  autoTable(doc, {
    startY,
    margin: { left: 36, right: 36 },
    head: [['№', 'Familiýasy, Ady, Atasynyň ady', 'Derejesi / Topary', 'Fakulteti', 'Medallar', 'Bal']],
    body: rows.length > 0 ? rows : [['—', 'Maglumat tapylmady', '—', '—', '—', '—']],
    theme: 'grid',
    styles: {
      font: fontName,
      fontSize: 14,
      textColor: [0, 0, 0],
      cellPadding: 5,
    },
    headStyles: {
      fillColor: [240, 240, 240],
      textColor: [0, 0, 0],
      fontStyle: 'bold',
      fontSize: 14,
      halign: 'center',
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 36 },
      4: { halign: 'center', cellWidth: 110 },
      5: { halign: 'center', fontStyle: 'bold', cellWidth: 60 },
    },
  });

  let sigY = (doc as any).lastAutoTable.finalY + 28;
  if (sigY > pageHeight - 90) {
    doc.addPage();
    sigY = 50;
  }

  doc.setFont(fontName, 'bold');
  doc.setFontSize(16);
  doc.text('Resmi Tassyklama:', 36, sigY);
  doc.setFont(fontName, 'normal');
  doc.setFontSize(14);
  doc.text('Jogapkär wekil: __________________________', 36, sigY + 24);
  doc.text(`Senesi: ${new Date().toLocaleDateString('tk-TM')} ý.`, pageWidth - 220, sigY + 24);

  doc.save(`Goreldeli_Sahslar_Sanawy_${new Date().toISOString().split('T')[0]}.pdf`);
}

// Export active Leaderboard tab as PDF in Times New Roman 14/16pt
export async function downloadLeaderboardPdfFile({
  tab,
  students,
  supervisors,
  groups,
  statusLabel,
}: ExportLeaderboardPdfOptions): Promise<void> {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: 'a4',
  });

  const fontName = await registerTnrUnicodeFont(doc);
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const centerX = pageWidth / 2;

  const sectionTitle =
    tab === 'students'
      ? `TALYPLARYŇ WE UÇURYMLARYŇ REÝTING SANAWY${statusLabel ? ` (${statusLabel})` : ''}`
      : tab === 'supervisors'
      ? 'ÝOLBAŞÇY MUGALLYMLARYŇ REÝTING SANAWY'
      : 'OKUW TOPARLARYNYŇ REÝTING SANAWY';

  doc.setFont(fontName, 'bold');
  doc.setFontSize(16);
  doc.text('TÜRKMENISTANYŇ BILIM MINISTRLIGI', centerX, 42, { align: 'center' });

  doc.setFont(fontName, 'normal');
  doc.setFontSize(14);
  doc.text('«GÖRELDELI» — Umumy Reýting Ulgamy', centerX, 62, { align: 'center' });

  doc.setFont(fontName, 'bold');
  doc.setFontSize(16);
  doc.text(sectionTitle, centerX, 88, { align: 'center' });

  doc.setFont(fontName, 'normal');
  doc.setFontSize(14);
  doc.text(`Hasabat senesi: ${new Date().toLocaleDateString('tk-TM')} ý.`, centerX, 110, { align: 'center' });

  if (tab === 'students') {
    autoTable(doc, {
      startY: 126,
      margin: { left: 36, right: 36 },
      head: [['Orny', 'Talyp / Uçurym', 'Kurs / Ýagdaýy', 'Fakulteti', 'Medallar', 'Jemi Bal']],
      body: students.map((s, idx) => [
        idx + 1,
        s.fullName,
        s.type === 'gutaran'
          ? formatAlumniYearLabel(s)
          : `${s.course ? `${s.course}-nji kurs · ` : ''}${s.groupName}`,
        s.faculty,
        `${s.goldCount}A / ${s.silverCount}K / ${s.bronzeCount}B`,
        `${s.points}`,
      ]),
      theme: 'grid',
      styles: { font: fontName, fontSize: 14, textColor: [0, 0, 0], cellPadding: 5 },
      headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0], fontStyle: 'bold', fontSize: 14, halign: 'center' },
      columnStyles: {
        0: { halign: 'center', cellWidth: 48 },
        4: { halign: 'center', cellWidth: 110 },
        5: { halign: 'center', fontStyle: 'bold', cellWidth: 75 },
      },
    });
  } else if (tab === 'supervisors') {
    autoTable(doc, {
      startY: 126,
      margin: { left: 36, right: 36 },
      head: [['Orny', 'Ýolbaşçy Mugallym', 'Wezipesi / Kafedrasy', 'Ýeňiji Şägirtler', 'Medallar', 'Jemi Bal']],
      body: supervisors.map((t, idx) => [
        idx + 1,
        t.fullName,
        `${t.academicTitle || 'Mugallym'} · ${t.department}`,
        `${t.mentoredStudentsCount} talyp`,
        `${t.goldCount}A / ${t.silverCount}K / ${t.bronzeCount}B`,
        `${t.points}`,
      ]),
      theme: 'grid',
      styles: { font: fontName, fontSize: 14, textColor: [0, 0, 0], cellPadding: 5 },
      headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0], fontStyle: 'bold', fontSize: 14, halign: 'center' },
      columnStyles: {
        0: { halign: 'center', cellWidth: 48 },
        3: { halign: 'center', cellWidth: 110 },
        4: { halign: 'center', cellWidth: 110 },
        5: { halign: 'center', fontStyle: 'bold', cellWidth: 75 },
      },
    });
  } else {
    autoTable(doc, {
      startY: 126,
      margin: { left: 36, right: 36 },
      head: [['Orny', 'Toparyň ady', 'Ýeňiji Talyp sany', 'Medallar', 'Jemi Bal']],
      body: groups.map((g, idx) => [
        idx + 1,
        g.group,
        `${g.count} talyp`,
        `${g.gold}A / ${g.silver}K / ${g.bronze}B`,
        `${g.points}`,
      ]),
      theme: 'grid',
      styles: { font: fontName, fontSize: 14, textColor: [0, 0, 0], cellPadding: 5 },
      headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0], fontStyle: 'bold', fontSize: 14, halign: 'center' },
      columnStyles: {
        0: { halign: 'center', cellWidth: 48 },
        2: { halign: 'center', cellWidth: 130 },
        3: { halign: 'center', cellWidth: 120 },
        4: { halign: 'center', fontStyle: 'bold', cellWidth: 80 },
      },
    });
  }

  let sigY = (doc as any).lastAutoTable.finalY + 28;
  if (sigY > pageHeight - 90) {
    doc.addPage();
    sigY = 50;
  }

  doc.setFont(fontName, 'bold');
  doc.setFontSize(16);
  doc.text('Resmi Tassyklama:', 36, sigY);
  doc.setFont(fontName, 'normal');
  doc.setFontSize(14);
  doc.text('Jogapkär wekil: __________________________', 36, sigY + 24);
  doc.text(`Senesi: ${new Date().toLocaleDateString('tk-TM')} ý.`, pageWidth - 220, sigY + 24);

  doc.save(`Goreldeli_Reyting_${tab}_${new Date().toISOString().split('T')[0]}.pdf`);
}

// Generate official printable archival PDF document for Competition Participants (No Bal)
export function printCompetitionParticipantsPdf({
  competition,
  people,
}: {
  competition: Competition;
  people: Person[];
}): void {
  const isNoOverallAward =
    competition.hasOverallAward === false ||
    competition.mainAward === 'Umumy orun ýok (Diňe şahsy baýraklar)';

  const overallAwardText = isNoOverallAward
    ? 'Umumy topar orny ýok (Diňe talyplaryň şahsy baýraklary)'
    : competition.mainAward;

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="tk">
      <head>
        <meta charset="utf-8">
        <title>Gatnaşyjylaryň Sanawy — «${competition.title}»</title>
        <style>
          @page {
            size: A4 portrait;
            margin: 20mm 15mm 20mm 15mm;
          }
          * {
            box-sizing: border-box;
          }
          body {
            font-family: "Times New Roman", Times, serif !important;
            font-size: 14pt !important;
            line-height: 1.4;
            color: #000;
            background: #fff;
            margin: 0;
            padding: 20px;
          }
          .header {
            text-align: center;
            border-bottom: 2px solid #000;
            padding-bottom: 12px;
            margin-bottom: 20px;
          }
          .ministry {
            font-size: 16pt;
            font-weight: bold;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-bottom: 4px;
          }
          .sub-inst {
            font-size: 14pt;
            font-style: italic;
            margin-bottom: 8px;
          }
          .doc-title {
            font-size: 16pt;
            font-weight: bold;
            text-align: center;
            text-transform: uppercase;
            margin: 18px 0 10px 0;
            line-height: 1.3;
          }
          .comp-info-box {
            border: 1px solid #000;
            padding: 10px;
            margin-bottom: 18px;
            background-color: #fafafa;
          }
          .comp-info-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 6px;
            font-size: 14pt;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 20px;
            font-family: "Times New Roman", Times, serif !important;
            font-size: 14pt !important;
          }
          th, td {
            border: 1px solid #000;
            padding: 6px 8px;
            font-family: "Times New Roman", Times, serif !important;
            font-size: 14pt !important;
            text-align: left;
          }
          th {
            background-color: #f2f2f2;
            font-weight: bold;
            text-align: center;
          }
          .text-center {
            text-align: center;
          }
          .signatures {
            margin-top: 36px;
            page-break-inside: avoid;
          }
          .sig-row {
            display: flex;
            justify-content: space-between;
            margin-top: 24px;
            font-size: 14pt;
          }
          .stamp-box {
            margin-top: 24px;
            border: 1px dashed #000;
            width: 125px;
            height: 125px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 14pt;
            font-weight: bold;
            border-radius: 50%;
            margin-left: auto;
            margin-right: auto;
            text-align: center;
          }
          @media print {
            body {
              padding: 0;
            }
            .no-print {
              display: none;
            }
          }
        </style>
      </head>
      <body>
        <div class="no-print" style="margin-bottom: 15px; display: flex; justify-content: flex-end; gap: 10px;">
          <button onclick="window.print()" style="font-family: 'Times New Roman', serif; font-size: 14pt; font-weight: bold; padding: 8px 20px; background: #047857; color: #fff; border: none; border-radius: 6px; cursor: pointer;">
            🖨️ PDF hökmünde ýazdyr / Çap et
          </button>
        </div>

        <div class="header">
          <div class="ministry">TÜRKMENISTANYŇ BILIM MINISTRLIGI</div>
          <div class="sub-inst">Ýokary Okuw Mekdepleriniň Zehinli Ýaşlar we Bäsleşikler Binýady</div>
          <div style="font-size: 14pt; font-weight: bold;">«GÖRELDELI» DÖWLET RESMINAMASY</div>
        </div>

        <div class="doc-title">
          BÄSLEŞIGIŇ GATNAŞYJY WE ÝEŇIJI TALYPLARYNYŇ RESMI SANAWY
        </div>

        <div class="comp-info-box">
          <div class="comp-info-grid">
            <div><strong>Bäsleşigiň ady:</strong> ${competition.title}</div>
            <div><strong>Derejesi:</strong> ${competition.level}</div>
            <div><strong>Ugry / Kategoriýasy:</strong> ${competition.category}</div>
            <div><strong>Görnüşi:</strong> ${competition.format}</div>
            <div><strong>Geçirilen senesi:</strong> ${competition.date}</div>
            <div><strong>Geçirilen ýeri:</strong> ${competition.location || 'Aşgabat'}</div>
            <div><strong>Guramaçy:</strong> ${competition.organizer || 'Bilim ministrligi'}</div>
            <div><strong>Şahadatnama belgisi:</strong> ${competition.certificateNumber || 'TKM-GR-2026-001'}</div>
            <div style="grid-column: 1 / -1;"><strong>Ýolbaşçy mugallym:</strong> ${competition.supervisorName || 'Bellenilmedik'}</div>
            <div style="grid-column: 1 / -1;">
              <strong>Bäsleşigiň umumy derejesi:</strong> ${overallAwardText}
            </div>
          </div>
        </div>

        <h3 style="font-size: 14pt; font-weight: bold; text-transform: uppercase; margin-bottom: 8px;">
          Gatnaşan Talyplaryň we Gazanylan Orunlaryň Tablisasy (${competition.participants.length} talyp)
        </h3>

        <table>
          <thead>
            <tr>
              <th style="width: 40px;">№</th>
              <th>Familiýasy, Ady</th>
              <th>Topary & Kursy</th>
              <th>Fakulteti</th>
              <th style="width: 140px;">Alan Sylagy</th>
              <th>Topardaky Orny / Düşündiriş</th>
            </tr>
          </thead>
          <tbody>
            ${
              competition.participants.length === 0
                ? `<tr><td colspan="6" class="text-center">Gatnaşyjy hasaba alynmady.</td></tr>`
                : competition.participants
                    .map((p, i) => {
                      const person = people.find((x) => x.id === p.studentId);
                      const courseGroup = person
                        ? person.type === 'gutaran'
                          ? formatAlumniYearLabel(person)
                          : `${person.course || 3}-nji kurs, ${person.groupName}`
                        : '—';
                      const faculty = person?.faculty || '—';

                      return `
                        <tr>
                          <td class="text-center">${i + 1}</td>
                          <td><strong>${p.studentName}</strong></td>
                          <td>${courseGroup}</td>
                          <td>${faculty}</td>
                          <td class="text-center"><strong>${p.award}</strong></td>
                          <td>${p.roleInTeam || p.placeDescription || 'Gatnaşyjy'}</td>
                        </tr>
                      `;
                    })
                    .join('')
            }
          </tbody>
        </table>

        <!-- Signatures & Seal -->
        <div class="signatures">
          <div style="font-weight: bold; text-transform: uppercase; margin-bottom: 10px;">
            Resmi Tassyklama:
          </div>
          <div class="sig-row">
            <div>Ýolbaşçy mugallym:</div>
            <div>___________________ / ${competition.supervisorName || 'Mugallym'}</div>
          </div>
          <div class="sig-row">
            <div>Fakultet dekany:</div>
            <div>___________________ / Dekan</div>
          </div>
          <div class="sig-row">
            <div>Ylmy işler boýunça prorektor:</div>
            <div>___________________ / Dr. S. Garryýew</div>
          </div>
          <div class="stamp-box">
            M.Ý.<br>
            <span style="font-size: 9pt; font-weight: normal;">(Möhür ýeri)</span>
          </div>
        </div>
      </body>
    </html>
  `;

  try {
    let iframe = document.getElementById('archival-print-iframe') as HTMLIFrameElement | null;
    if (!iframe) {
      iframe = document.createElement('iframe');
      iframe.id = 'archival-print-iframe';
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      iframe.style.opacity = '0';
      iframe.style.pointerEvents = 'none';
      document.body.appendChild(iframe);
    }

    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(htmlContent);
      doc.close();
      setTimeout(() => {
        iframe?.contentWindow?.focus();
        iframe?.contentWindow?.print();
      }, 350);
    } else {
      window.print();
    }
  } catch (err) {
    console.warn('Iframe print fail:', err);
    window.print();
  }
}

// Export Göreldeli Talyp / Göreldeli Topar contest scores & dynamic conditions as PDF (TNR 14/16pt)
export async function downloadExemplaryContestPdfFile(contest: ExemplaryContest): Promise<void> {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: 'a4',
  });

  const fontName = await registerTnrUnicodeFont(doc);
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const centerX = pageWidth / 2;

  doc.setFont(fontName, 'bold');
  doc.setFontSize(16);
  doc.text('TÜRKMENISTANYŇ BILIM MINISTRLIGI', centerX, 42, { align: 'center' });

  doc.setFont(fontName, 'normal');
  doc.setFontSize(14);
  doc.text(
    contest.scope === 'talyp'
      ? '«GÖRELDELI TALYP» BÄSLEŞIGINIŇ JEMLEÝJI NETIJELERI'
      : '«GÖRELDELI TOPAR» BÄSLEŞIGINIŇ JEMLEÝJI NETIJELERI',
    centerX,
    64,
    { align: 'center' }
  );

  doc.setFont(fontName, 'bold');
  doc.setFontSize(16);
  const titleLines = doc.splitTextToSize(contest.title, pageWidth - 72);
  doc.text(titleLines, centerX, 88, { align: 'center' });

  const afterTitleY = 88 + titleLines.length * 18;
  doc.setFont(fontName, 'normal');
  doc.setFontSize(14);
  doc.text(
    `Okuw ýyly: ${contest.academicYear}   |   Senesi: ${contest.date}   |   Geçirilen ýeri: ${contest.location || '—'}`,
    centerX,
    afterTitleY + 4,
    { align: 'center' }
  );

  const conditions = [...(contest.conditions || [])].sort((a, b) => a.orderIndex - b.orderIndex);
  const condHeaders = conditions.map((c, idx) => `${idx + 1}-nji şert (max ${c.maxPoints})`);
  const headRow = [
    'Orny',
    contest.scope === 'talyp' ? 'Talyp (Fakultet)' : 'Topar (Fakultet)',
    ...condHeaders,
    'Jemi Bal',
  ];

  const sortedEntries = [...(contest.entries || [])].sort((a, b) => b.totalPoints - a.totalPoints);
  const bodyRows = sortedEntries.map((entry, idx) => [
    idx + 1,
    `${entry.name}\n${entry.faculty}${entry.courseOrYear ? ` (${entry.courseOrYear})` : ''}`,
    ...conditions.map((c) => `${entry.conditionScores?.[c.id] ?? 0}`),
    `${entry.totalPoints}`,
  ]);

  autoTable(doc, {
    startY: afterTitleY + 22,
    margin: { left: 36, right: 36 },
    head: [headRow],
    body: bodyRows.length > 0 ? bodyRows : [['—', 'Gatnaşyjy ýok', ...conditions.map(() => '0'), '0']],
    theme: 'grid',
    styles: {
      font: fontName,
      fontSize: 14,
      textColor: [0, 0, 0],
      cellPadding: 5,
    },
    headStyles: {
      fillColor: [230, 240, 235],
      textColor: [0, 0, 0],
      fontStyle: 'bold',
      fontSize: 14,
      halign: 'center',
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 45 },
      [headRow.length - 1]: { halign: 'center', fontStyle: 'bold', cellWidth: 72 },
    },
  });

  let sigY = (doc as any).lastAutoTable.finalY + 28;
  if (sigY > pageHeight - 90) {
    doc.addPage();
    sigY = 50;
  }

  doc.setFont(fontName, 'bold');
  doc.setFontSize(16);
  doc.text('Eminler Topary we Resmi Tassyklama:', 36, sigY);
  doc.setFont(fontName, 'normal');
  doc.setFontSize(14);
  doc.text('Eminler toparynyň başlygy: __________________________', 36, sigY + 24);
  doc.text(`Senesi: ${new Date().toLocaleDateString('tk-TM')} ý.`, pageWidth - 220, sigY + 24);

  const safeSlug = contest.scope === 'talyp' ? 'Goreldeli_Talyp' : 'Goreldeli_Topar';
  doc.save(`${safeSlug}_${contest.academicYear.replace(/[^a-zA-Z0-9-]/g, '_')}.pdf`);
}

// Export Scientific Researchers (Okuwda ylmy iş alyp barýan we alyp baran şahsyýetler) PDF (TNR 14/16pt)
export async function downloadResearchersPdfFile(
  researchers: Person[],
  filterSummary?: string
): Promise<void> {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: 'a4',
  });

  const fontName = await registerTnrUnicodeFont(doc);
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const centerX = pageWidth / 2;

  doc.setFont(fontName, 'bold');
  doc.setFontSize(16);
  doc.text('TÜRKMENISTANYŇ BILIM MINISTRLIGI', centerX, 42, { align: 'center' });

  doc.setFont(fontName, 'normal');
  doc.setFontSize(14);
  doc.text('«Göreldeli» — Ylmy Işgärler, Alymlar we Barlagçylar Binýady', centerX, 64, {
    align: 'center',
  });

  doc.setFont(fontName, 'bold');
  doc.setFontSize(16);
  doc.text(
    'OKUWDA YLMY IŞLERI ALYP BARÝAN WE ALYP BARAN ŞAHSYÝETLERIŇ NETIJELERI',
    centerX,
    90,
    { align: 'center' }
  );

  doc.setFont(fontName, 'normal');
  doc.setFontSize(14);
  const metaLine = filterSummary
    ? `Süzgüç: ${filterSummary}   |   Jemi: ${researchers.length} şahs`
    : `Senesi: ${new Date().toLocaleDateString('tk-TM')} ý.   |   Jemi: ${researchers.length} şahs`;
  doc.text(metaLine, centerX, 114, { align: 'center' });

  const bodyRows = researchers.map((r, idx) => {
    const fullName = `${r.lastName} ${r.firstName} ${r.fatherName || ''}`.trim();
    const statusText =
      r.researchStatus === 'tamamlan' ? 'Öň alyp baran' : 'Häzir alyp barýar';
    return [
      idx + 1,
      `${fullName}\n(${r.faculty})`,
      r.scientificDegree || r.academicTitle || '—',
      statusText,
      r.researchTopic || '—',
      `${r.publicationsCount ?? 0} / ${r.patentsCount ?? 0}`,
      r.researchResults || '—',
    ];
  });

  autoTable(doc, {
    startY: 132,
    margin: { left: 32, right: 32 },
    head: [
      [
        '№',
        'Ady, Familiýasy',
        'Ylmy Derejesi',
        'Ýagdaýy',
        'Ylmy Işiniň Temasy',
        'Makala / Patent',
        'Ylmy Netijeleri',
      ],
    ],
    body: bodyRows.length > 0 ? bodyRows : [['—', 'Maglumat tapylmady', '—', '—', '—', '—', '—']],
    theme: 'grid',
    styles: {
      font: fontName,
      fontSize: 14,
      textColor: [0, 0, 0],
      cellPadding: 5,
    },
    headStyles: {
      fillColor: [230, 240, 235],
      textColor: [0, 0, 0],
      fontStyle: 'bold',
      fontSize: 14,
      halign: 'center',
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 34 },
      3: { halign: 'center', cellWidth: 86 },
      5: { halign: 'center', cellWidth: 82 },
    },
  });

  let sigY = (doc as any).lastAutoTable.finalY + 28;
  if (sigY > pageHeight - 85) {
    doc.addPage();
    sigY = 50;
  }

  doc.setFont(fontName, 'bold');
  doc.setFontSize(16);
  doc.text('Ylmy bölümiň resmi tassyklamasy:', 32, sigY);
  doc.setFont(fontName, 'normal');
  doc.setFontSize(14);
  doc.text('Ylmy işler boýunça prorektor: __________________________', 32, sigY + 24);
  doc.text(`Senesi: ${new Date().toLocaleDateString('tk-TM')} ý.`, pageWidth - 210, sigY + 24);

  doc.save(`Goreldeli_Ylmy_Isler_Hasabaty_${new Date().toISOString().split('T')[0]}.pdf`);
}

// Export Student Works (Diplom işleri we Ýyllyk işleri) PDF (TNR 14/16pt)
export async function downloadStudentWorksPdfFile(
  works: StudentWork[],
  filterSummary?: string
): Promise<void> {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: 'a4',
  });

  const fontName = await registerTnrUnicodeFont(doc);
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const centerX = pageWidth / 2;

  doc.setFont(fontName, 'bold');
  doc.setFontSize(16);
  doc.text('TÜRKMENISTANYŇ BILIM MINISTRLIGI', centerX, 42, { align: 'center' });

  doc.setFont(fontName, 'normal');
  doc.setFontSize(14);
  doc.text('«Göreldeli» — Talyplaryň Diplom we Ýyllyk İşleriniň Sanly Binýady', centerX, 64, {
    align: 'center',
  });

  doc.setFont(fontName, 'bold');
  doc.setFontSize(16);
  doc.text('TALYPLARYŇ DIPLOM IŞLERINIŇ WE ÝYLLYK IŞLERINIŇ RESMI SANAWY', centerX, 90, {
    align: 'center',
  });

  doc.setFont(fontName, 'normal');
  doc.setFontSize(14);
  const metaLine = filterSummary
    ? `Süzgüç: ${filterSummary}   |   Jemi işler: ${works.length}`
    : `Senesi: ${new Date().toLocaleDateString('tk-TM')} ý.   |   Jemi işler: ${works.length}`;
  doc.text(metaLine, centerX, 114, { align: 'center' });

  const bodyRows = works.map((w, idx) => [
    idx + 1,
    w.workType === 'diplom' ? 'Diplom işi' : 'Ýyllyk işi',
    `${w.studentName}${w.studentGroup ? `\n(${w.studentGroup})` : ''}`,
    w.supervisorName,
    w.academicYear,
    `${w.topic}\nSapak: ${w.subject}`,
    w.grade,
    w.summary,
  ]);

  autoTable(doc, {
    startY: 132,
    margin: { left: 28, right: 28 },
    head: [
      [
        '№',
        'Görnüşi',
        'Taýýarlan Talyp',
        'Ylmy Ýolbaşçy',
        'Ýyly',
        'Temasy we Sapagy',
        'Bahasy',
        'Gysgaça Mazmuny',
      ],
    ],
    body: bodyRows.length > 0 ? bodyRows : [['—', '—', 'Maglumat tapylmady', '—', '—', '—', '—', '—']],
    theme: 'grid',
    styles: {
      font: fontName,
      fontSize: 14,
      textColor: [0, 0, 0],
      cellPadding: 4,
    },
    headStyles: {
      fillColor: [230, 240, 235],
      textColor: [0, 0, 0],
      fontStyle: 'bold',
      fontSize: 14,
      halign: 'center',
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 30 },
      1: { halign: 'center', cellWidth: 68 },
      4: { halign: 'center', cellWidth: 68 },
      6: { halign: 'center', fontStyle: 'bold', cellWidth: 74 },
    },
  });

  let sigY = (doc as any).lastAutoTable.finalY + 28;
  if (sigY > pageHeight - 85) {
    doc.addPage();
    sigY = 50;
  }

  doc.setFont(fontName, 'bold');
  doc.setFontSize(16);
  doc.text('Okuw-usulyýet bölüminiň tassyklamasy:', 28, sigY);
  doc.setFont(fontName, 'normal');
  doc.setFontSize(14);
  doc.text('Okuw işleri boýunça prorektor: __________________________', 28, sigY + 24);
  doc.text(`Senesi: ${new Date().toLocaleDateString('tk-TM')} ý.`, pageWidth - 210, sigY + 24);

  doc.save(`Goreldeli_Diplom_Yyllyk_Isler_${new Date().toISOString().split('T')[0]}.pdf`);
}

