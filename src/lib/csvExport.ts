import { Competition, Person } from '../types';

export interface ExportPeopleCsvOptions {
  people: Person[];
  competitions?: Competition[];
  fileNamePrefix?: string;
}

export interface GeneratedCsvResult {
  csvContent: string;
  totalCount: number;
  studentCount: number;
  alumniCount: number;
  supervisorCount: number;
  researcherCount: number;
}

const PERSON_TYPE_LABELS: Record<Person['type'], string> = {
  talyp: 'Talyp',
  gutaran: 'Uçurym',
  mugallym: 'Ýolbaşçy mugallym',
  isgar: 'Ylmy işgär',
};

/**
 * Escapes a single cell value according to RFC 4180 CSV rules
 * and prevents unintentional spreadsheet formula evaluation.
 */
export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) {
    return '""';
  }

  let str = String(value);

  // Neutralize spreadsheet formula triggers while preserving valid international phone numbers (+993...)
  if (/^[=@\t\r]/.test(str) || (/^[+-]/.test(str) && !/^[+-]\d/.test(str))) {
    str = `'${str}`;
  }

  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

/**
 * Builds a readable summary of competitions a student participated in or a supervisor led.
 */
function buildPersonCompetitionsSummary(person: Person, competitions: Competition[]): string {
  if (person.type === 'isgar') return '';
  if (!competitions || competitions.length === 0) return '';

  const entries: string[] = [];

  if (person.type === 'mugallym') {
    for (const comp of competitions) {
      if (comp.supervisorId === person.id) {
        const awardPart =
          comp.hasOverallAward !== false && comp.mainAward ? ` — ${comp.mainAward}` : '';
        const countPart = comp.participants?.length ? ` (${comp.participants.length} talyp)` : '';
        entries.push(`${comp.title} [${comp.date}]${awardPart}${countPart}`);
      }
    }
  } else {
    for (const comp of competitions) {
      const participation = (comp.participants || []).find((pt) => pt.studentId === person.id);
      if (participation) {
        const awardText = participation.award || comp.mainAward || 'Gatnaşyjy';
        entries.push(`${comp.title} [${comp.date}] — ${awardText}`);
      }
    }
  }

  return entries.join('; ');
}

/**
 * Generates RFC 4180 CSV content (without BOM prefix) for the complete student, alumni,
 * and supervisor database for offline spreadsheet analysis and official reporting.
 */
export function generatePeopleCsvContent({
  people,
  competitions = [],
}: Omit<ExportPeopleCsvOptions, 'fileNamePrefix'>): GeneratedCsvResult {
  const typeOrder: Record<Person['type'], number> = {
    talyp: 0,
    gutaran: 1,
    mugallym: 2,
    isgar: 3,
  };

  const sortedPeople = [...people].sort((a, b) => {
    const orderDiff = typeOrder[a.type] - typeOrder[b.type];
    if (orderDiff !== 0) return orderDiff;
    if (b.points !== a.points) return b.points - a.points;
    return `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`);
  });

  const headers = [
    '№',
    'ID',
    'Statusy',
    'Familiýasy',
    'Ady',
    'Atasynyň ady',
    'Doly ady',
    'Fakulteti',
    'Ýokary okuw mekdebi',
    'Topary / Kafedrasy',
    'Kursy',
    'Ylmy derejesi / Wezipesi',
    'Ylmy iş ýagdaýy',
    'Ylmy derejesi (Ylmy iş)',
    'Ylmy işiniň temasy',
    'Ylmy makalalar',
    'Patentler',
    'Ylmy işleriň netijeleri',
    'Uçurym ýyly',
    'Tamamlan okuw ýyly',
    'Işleýän ýeri',
    'Altyn medallar',
    'Kümüş medallar',
    'Bürünç medallar',
    'Jemi baýraklar',
    'Jemi baly',
    'Gatnaşan / Ýolbaşçylyk eden bäsleşikleri',
    'E-poçta',
    'Telefon',
    'Döredilen senesi',
    'Terjimehaly / Bellik',
  ];

  const rows: string[] = [headers.map(escapeCsvCell).join(',')];

  let studentCount = 0;
  let alumniCount = 0;
  let supervisorCount = 0;
  let researcherCount = 0;

  sortedPeople.forEach((p, idx) => {
    if (p.type === 'talyp') studentCount++;
    else if (p.type === 'gutaran') alumniCount++;
    else if (p.type === 'mugallym') supervisorCount++;
    else if (p.type === 'isgar') researcherCount++;

    const isStaffResearcher = p.type === 'isgar';
    const fullName = `${p.lastName} ${p.firstName} ${p.fatherName || ''}`.trim();
    const competitionsSummary = buildPersonCompetitionsSummary(p, competitions);
    const gradAcademicYear =
      p.type === 'gutaran'
        ? p.graduationAcademicYear || (p.graduationYear ? `${p.graduationYear - 1}-${p.graduationYear}` : '')
        : '';

    const researchStatusLabel = p.isResearcher
      ? p.researchStatus === 'tamamlan'
        ? 'Öň ylmy iş alyp baran'
        : 'Häzir ylmy iş alyp barýar'
      : '';

    const rowValues = [
      idx + 1,
      p.id,
      PERSON_TYPE_LABELS[p.type] || p.type,
      p.lastName || '',
      p.firstName || '',
      p.fatherName || '',
      fullName,
      p.faculty || '',
      p.university || '',
      p.groupName || '',
      p.type === 'talyp' && p.course ? `${p.course}-nji kurs` : '',
      p.academicTitle || '',
      researchStatusLabel,
      p.scientificDegree || '',
      p.researchTopic || '',
      p.publicationsCount ?? 0,
      p.patentsCount ?? 0,
      p.researchResults || '',
      p.graduationYear ?? '',
      gradAcademicYear,
      p.currentWorkplace || '',
      isStaffResearcher ? '—' : p.goldMedals ?? 0,
      isStaffResearcher ? '—' : p.silverMedals ?? 0,
      isStaffResearcher ? '—' : p.bronzeMedals ?? 0,
      isStaffResearcher ? '—' : p.totalAwards ?? 0,
      isStaffResearcher ? '—' : p.points ?? 0,
      isStaffResearcher ? '—' : competitionsSummary,
      p.email || '',
      p.phone || '',
      p.createdAt || '',
      p.bio || '',
    ];

    rows.push(rowValues.map(escapeCsvCell).join(','));
  });

  return {
    csvContent: rows.join('\r\n'),
    totalCount: sortedPeople.length,
    studentCount,
    alumniCount,
    supervisorCount,
    researcherCount,
  };
}

/**
 * Triggers a browser download of the UTF-8 BOM encoded CSV file so Excel, LibreOffice,
 * and Google Sheets open all Turkmen characters cleanly.
 */
export function exportPeopleDatabaseToCsv({
  people,
  competitions = [],
  fileNamePrefix = 'Goreldeli_Talyplar_Mugallymlar_Baza',
}: ExportPeopleCsvOptions): GeneratedCsvResult {
  const result = generatePeopleCsvContent({ people, competitions });
  const utf8Bom = '\uFEFF';
  const blob = new Blob([utf8Bom, result.csvContent], {
    type: 'text/csv;charset=utf-8;',
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateStamp = new Date().toISOString().split('T')[0];
  link.href = url;
  link.download = `${fileNamePrefix}_${dateStamp}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return result;
}
