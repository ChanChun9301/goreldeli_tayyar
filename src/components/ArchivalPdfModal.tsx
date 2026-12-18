import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Competition,
  Person,
  LeaderboardStudent,
  LeaderboardSupervisor,
  StudentWork,
  ExemplaryContest,
} from '../types';
import { Printer, Download, FileText, X, Check, Calendar } from 'lucide-react';
import {
  downloadArchivalPdfFile,
  triggerScopedPrint,
  FacultyReportSummary,
} from '../lib/pdfExport';
import { useModalBehavior } from './Modal';

interface ArchivalPdfModalProps {
  isOpen: boolean;
  onClose: () => void;
  competition?: Competition | null;
  people?: Person[];
  mode?: 'competition-participants' | 'full-archive';
  students?: LeaderboardStudent[];
  supervisors?: LeaderboardSupervisor[];
  competitions?: Competition[];
  studentWorks?: StudentWork[];
  exemplaryContests?: ExemplaryContest[];
  academicYear?: string;
  reportTitle?: string;
}

function dateToAcademicYear(dateStr?: string): string {
  const m = (dateStr || '').match(/^(\d{4})(?:-(\d{2}))?/);
  if (!m) return '';
  const year = Number(m[1]);
  const month = m[2] ? Number(m[2]) : 9;
  if (!Number.isFinite(year) || year < 1900) return '';
  return month >= 9 ? `${year}-${year + 1}` : `${year - 1}-${year}`;
}

function normalizeAcademicYearParam(raw?: string): string {
  if (!raw) return 'all';
  const m = raw.match(/(\d{4}-\d{4})/);
  return m ? m[1] : raw;
}

export const ArchivalPdfModal: React.FC<ArchivalPdfModalProps> = ({
  isOpen,
  onClose,
  competition,
  people = [],
  mode = 'competition-participants',
  students = [],
  supervisors = [],
  competitions = [],
  studentWorks = [],
  exemplaryContests = [],
  academicYear,
  reportTitle,
}) => {
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);
  const [selectedYear, setSelectedYear] = useState<string>(() =>
    normalizeAcademicYearParam(academicYear)
  );
  const mouseDownOnBackdrop = React.useRef(false);
  useModalBehavior(isOpen, onClose);

  useEffect(() => {
    if (isOpen) {
      setSelectedYear(normalizeAcademicYearParam(academicYear));
    }
  }, [isOpen, academicYear]);

  // Dynamically derive available academic years from all records
  const availableAcademicYears = useMemo(() => {
    const years = new Set<string>();
    competitions.forEach((c) => {
      const ay = dateToAcademicYear(c.date);
      if (ay) years.add(ay);
    });
    studentWorks.forEach((w) => {
      if (w.academicYear?.trim()) years.add(w.academicYear.trim());
    });
    exemplaryContests.forEach((ec) => {
      if (ec.academicYear?.trim()) years.add(ec.academicYear.trim());
    });
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [competitions, studentWorks, exemplaryContests]);

  const peopleById = useMemo(() => {
    const map = new Map<string, Person>();
    people.forEach((p) => map.set(p.id, p));
    return map;
  }, [people]);

  const filteredCompetitions = useMemo(() => {
    if (selectedYear === 'all') return competitions;
    return competitions.filter((c) => dateToAcademicYear(c.date) === selectedYear);
  }, [competitions, selectedYear]);

  const filteredStudentWorks = useMemo(() => {
    if (selectedYear === 'all') return studentWorks;
    return studentWorks.filter((w) => (w.academicYear || '').trim() === selectedYear);
  }, [studentWorks, selectedYear]);

  const filteredExemplaryContests = useMemo(() => {
    if (selectedYear === 'all') return exemplaryContests;
    return exemplaryContests.filter((ec) => (ec.academicYear || '').trim() === selectedYear);
  }, [exemplaryContests, selectedYear]);

  const researchers = useMemo(
    () =>
      people.filter(
        (p) =>
          p.type === 'isgar' ||
          (p.type !== 'talyp' &&
            (p.isResearcher ||
              Boolean(p.scientificDegree?.trim()) ||
              Boolean(p.researchTopic?.trim())))
      ),
    [people]
  );

  // Derive filtered student winners & supervisor leaders when a specific academic year is chosen
  const scopedStudents = useMemo<LeaderboardStudent[]>(() => {
    if (selectedYear === 'all') return students;
    const map = new Map<
      string,
      { gold: number; silver: number; bronze: number; total: number; highest: string }
    >();

    filteredCompetitions.forEach((c) => {
      (c.participants || []).forEach((pt) => {
        const cur = map.get(pt.studentId) || {
          gold: 0,
          silver: 0,
          bronze: 0,
          total: 0,
          highest: pt.award,
        };
        cur.total += 1;
        const aw = (pt.award || '').toLowerCase();
        if (aw.includes('altyn') || aw.includes('gran-pri') || aw.includes('i orun')) cur.gold += 1;
        else if (aw.includes('kümüş') || aw.includes('ii orun')) cur.silver += 1;
        else if (aw.includes('bürünç') || aw.includes('iii orun')) cur.bronze += 1;
        map.set(pt.studentId, cur);
      });
    });

    return people
      .filter((p) => (p.type === 'talyp' || p.type === 'gutaran') && map.has(p.id))
      .map((s, idx) => {
        const stats = map.get(s.id)!;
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
          points: stats.gold * 100 + stats.silver * 60 + stats.bronze * 40,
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
  }, [selectedYear, students, filteredCompetitions, people]);

  const scopedSupervisors = useMemo<LeaderboardSupervisor[]>(() => {
    if (selectedYear === 'all') return supervisors;
    const map = new Map<string, { gold: number; silver: number; bronze: number; total: number }>();

    filteredCompetitions.forEach((c) => {
      if (!c.supervisorId) return;
      const cur = map.get(c.supervisorId) || { gold: 0, silver: 0, bronze: 0, total: 0 };
      cur.total += 1;
      const aw = (c.mainAward || '').toLowerCase();
      if (aw.includes('altyn') || aw.includes('gran-pri') || aw.includes('i orun')) cur.gold += 1;
      else if (aw.includes('kümüş') || aw.includes('ii orun')) cur.silver += 1;
      else if (aw.includes('bürünç') || aw.includes('iii orun')) cur.bronze += 1;
      map.set(c.supervisorId, cur);
    });

    return people
      .filter((p) => p.type === 'mugallym' && map.has(p.id))
      .map((sup, idx) => {
        const stats = map.get(sup.id)!;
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
          points: stats.gold * 100 + stats.silver * 60 + stats.bronze * 40,
        };
      })
      .sort((a, b) => b.goldCount - a.goldCount || b.silverCount - a.silverCount || b.bronzeCount - a.bronzeCount);
  }, [selectedYear, supervisors, filteredCompetitions, people]);

  // Faculty breakdown table
  const facultySummaries = useMemo<FacultyReportSummary[]>(() => {
    const map = new Map<
      string,
      { faculty: string; ids: Set<string>; gold: number; silver: number; bronze: number }
    >();

    scopedStudents.forEach((s) => {
      const fac = s.faculty || 'Umumy fakultet';
      const entry = map.get(fac) || { faculty: fac, ids: new Set<string>(), gold: 0, silver: 0, bronze: 0 };
      entry.ids.add(s.id);
      entry.gold += s.goldCount || 0;
      entry.silver += s.silverCount || 0;
      entry.bronze += s.bronzeCount || 0;
      map.set(fac, entry);
    });

    // Fallback if scopedStudents empty but competitions exist
    if (map.size === 0) {
      filteredCompetitions.forEach((c) => {
        const sup = c.supervisorId ? peopleById.get(c.supervisorId) : undefined;
        const fac = sup?.faculty || c.category || 'Umumy fakultet';
        const entry = map.get(fac) || { faculty: fac, ids: new Set<string>(), gold: 0, silver: 0, bronze: 0 };
        (c.participants || []).forEach((pt) => entry.ids.add(pt.studentId));
        map.set(fac, entry);
      });
    }

    return Array.from(map.values())
      .map((f) => ({
        faculty: f.faculty,
        winnersCount: f.ids.size,
        gold: f.gold,
        silver: f.silver,
        bronze: f.bronze,
        totalAwards: f.gold + f.silver + f.bronze,
      }))
      .sort((a, b) => b.totalAwards - a.totalAwards || b.gold - a.gold);
  }, [scopedStudents, filteredCompetitions, peopleById]);

  if (!isOpen) return null;

  const currentDate = new Date().toLocaleDateString('tk-TM', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const isNoOverallAward =
    competition?.hasOverallAward === false ||
    competition?.mainAward === 'Umumy orun ýok (Diňe şahsy baýraklar)';

  const overallAwardText = isNoOverallAward
    ? 'Umumy topar orny ýok (Diňe talyplaryň şahsy baýraklary)'
    : competition?.mainAward || 'Sylagsyz';

  const totalGold = scopedStudents.reduce((acc, s) => acc + (s.goldCount || 0), 0);
  const totalSilver = scopedStudents.reduce((acc, s) => acc + (s.silverCount || 0), 0);
  const totalBronze = scopedStudents.reduce((acc, s) => acc + (s.bronzeCount || 0), 0);

  const activeAcademicYearLabel = selectedYear === 'all' ? undefined : `${selectedYear} okuw ýyly`;

  const displayTitle =
    reportTitle && selectedYear === normalizeAcademicYearParam(academicYear)
      ? reportTitle
      : selectedYear !== 'all'
      ? `${selectedYear} OKUW ÝYLY BOÝUNÇA ÝYLLYK INSTITUSIONAL HASABAT RESMINAMASY`
      : '«GÖRELDELI» — ÝOKARY OKUW MEKDEBINIŇ ÝYLLYK INSTITUSIONAL HASABATY';

  const handlePrint = () => {
    triggerScopedPrint('modal');
  };

  const handleDownloadHtml = () => {
    const printArea = document.getElementById('archival-modal-document');
    if (!printArea) return;

    const fullHtml = `<!DOCTYPE html>
<html lang="tk">
<head>
  <meta charset="utf-8">
  <title>${mode === 'competition-participants' ? `Gatnaşyjylar — ${competition?.title || 'Bäsleşik'}` : 'Göreldeli — Ýyllyk Institusional Hasabat'}</title>
  <style>
    @page { size: A4 portrait; margin: 20mm 15mm; }
    body { font-family: "Times New Roman", Times, serif !important; font-size: 14pt !important; line-height: 1.4; color: #000; background: #fff; padding: 25px; }
    h1, h2, h3 { font-family: "Times New Roman", Times, serif !important; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-family: "Times New Roman", Times, serif !important; font-size: 14pt !important; }
    th, td { border: 1px solid #000; padding: 6px 8px; font-size: 14pt !important; }
    th { background: #f2f2f2; font-weight: bold; text-align: center; }
    .text-center { text-align: center; }
    .text-right { text-align: right; }
  </style>
</head>
<body>
  ${printArea.innerHTML}
</body>
</html>`;

    const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${mode === 'competition-participants' ? 'Gatnasyjylar_Sanawy' : 'Goreldeli_Yyllyk_Hasabat'}_${Date.now()}.html`;
    a.click();
    URL.revokeObjectURL(url);

    setDownloadSuccess('HTML resminamasy ýüklendi! Ony Word ýa-da brauzer bilen açyp bilersiňiz.');
    setTimeout(() => setDownloadSuccess(null), 3500);
  };

  const handleDownloadPdf = async () => {
    if (mode === 'full-archive') {
      await downloadArchivalPdfFile({
        students: scopedStudents,
        supervisors: scopedSupervisors,
        competitions: filteredCompetitions,
        facultySummaries,
        researchers,
        studentWorks: filteredStudentWorks,
        exemplaryContests: filteredExemplaryContests,
        academicYear: activeAcademicYearLabel,
        reportTitle: displayTitle,
      });
      setDownloadSuccess('Ýyllyk institusional PDF hasabaty ýatda saklanyldy!');
      setTimeout(() => setDownloadSuccess(null), 3500);
    } else {
      triggerScopedPrint('modal');
    }
  };

  const romanNums = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  let sectionCounter = 0;
  const nextSectionRoman = () => {
    const label = romanNums[sectionCounter] || String(sectionCounter + 1);
    sectionCounter += 1;
    return label;
  };

  const modalContent = (
    <div
      id="archival-modal-wrapper"
      role="dialog"
      aria-modal="true"
      aria-label="Resmi Döwlet PDF Resminamasy"
      onMouseDown={(e) => {
        mouseDownOnBackdrop.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (mouseDownOnBackdrop.current && e.target === e.currentTarget) {
          onClose();
        }
        mouseDownOnBackdrop.current = false;
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/70 backdrop-blur-xs"
    >
      <div
        id="archival-modal-shell"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl max-w-5xl w-full shadow-2xl relative flex flex-col max-h-[92vh] overflow-hidden"
      >
        {/* Top Control Bar */}
        <div className="p-4 bg-neutral-900 text-white flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800 shrink-0 no-print">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-600 rounded-lg text-white">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold tracking-tight">
                {mode === 'competition-participants'
                  ? 'Resmi Döwlet PDF Resminamasy'
                  : 'Ýyllyk Institusional Üstünlikler Hasabaty (PDF)'}
              </h3>
              <p className="text-[11px] text-neutral-300">
                {mode === 'competition-participants'
                  ? `Bäsleşigiň gatnaşyjy sanawy: «${competition?.title || ''}»`
                  : selectedYear !== 'all'
                  ? `${selectedYear} okuw ýyly boýunça doly döwlet hasabaty`
                  : 'Ähli okuw ýyllary boýunça institusional hasabat (Times New Roman 14/16pt)'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Academic Year Switcher in full-archive mode */}
            {mode === 'full-archive' && (
              <div className="flex items-center gap-1.5 bg-neutral-800 border border-neutral-700 rounded-lg px-2 py-1 text-xs">
                <Calendar className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  aria-label="Okuw ýylyny saýlamak"
                  className="bg-transparent text-white text-xs font-semibold focus:outline-none cursor-pointer"
                >
                  <option value="all" className="bg-neutral-900 text-white">
                    Ähli okuw ýyllary
                  </option>
                  {availableAcademicYears.map((yr) => (
                    <option key={yr} value={yr} className="bg-neutral-900 text-white">
                      {yr} okuw ýyly
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Download PDF button */}
            <button
              onClick={handleDownloadPdf}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
              title="Resminamany PDF formatynda ýüklemek"
            >
              <Download className="w-3.5 h-3.5" />
              <span>PDF Ýükle</span>
            </button>

            {/* Download HTML button */}
            <button
              onClick={handleDownloadHtml}
              className="px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Word / Web formatynda (.html) ýüklemek"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>HTML / Word</span>
            </button>

            {/* Print button */}
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Çap etmek"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Çap Et</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800 transition-colors cursor-pointer ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Success toast */}
        {downloadSuccess && (
          <div className="p-2.5 bg-emerald-600 text-white text-xs font-semibold flex items-center justify-between px-4 no-print">
            <span className="flex items-center gap-1.5">
              <Check className="w-4 h-4" />
              {downloadSuccess}
            </span>
            <button onClick={() => setDownloadSuccess(null)}>✕</button>
          </div>
        )}

        {/* Scrollable Printable Document Canvas */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-10 bg-neutral-100 dark:bg-neutral-950 flex justify-center">
          <div
            id="archival-modal-document"
            className="bg-white text-black max-w-[210mm] w-full p-8 sm:p-12 shadow-md border border-neutral-300 print:border-none print:shadow-none print:p-0"
            style={{
              fontFamily: '"Times New Roman", Times, serif',
              fontSize: '14pt',
              lineHeight: '1.4',
            }}
          >
            {/* Official State Header */}
            <div className="text-center border-b-2 border-black pb-3 mb-5">
              <div className="font-bold text-base sm:text-lg uppercase tracking-wider mb-1">
                TÜRKMENISTANYŇ BILIM MINISTRLIGI
              </div>
              <div className="italic text-sm sm:text-base text-neutral-800 mb-1">
                Ýokary Okuw Mekdepleriniň Zehinli Ýaşlar we Bäsleşikler Binýady
              </div>
              <div className="font-bold text-sm uppercase">
                «GÖRELDELI» DÖWLET ARHIW ULGAMY
              </div>
            </div>

            {mode === 'competition-participants' && competition ? (
              <div>
                <div className="text-center text-lg font-bold uppercase my-3.5 leading-snug">
                  Bäsleşigiň Gatnaşyjy we Ýeňiji Talyplarynyň Resmi Sanawy
                </div>

                <div className="flex justify-between text-sm mb-4 border-b border-dashed border-neutral-400 pb-1">
                  <div><strong>Resminama kody:</strong> GR-COMP-{competition.id.toUpperCase()}/ARH</div>
                  <div><strong>Senesi:</strong> {currentDate} ý.</div>
                </div>

                {/* Competition Details Box */}
                <div className="border border-black p-3.5 bg-[#fafafa] mb-5 text-sm">
                  <div className="grid grid-cols-2 gap-2">
                    <div><strong>Bäsleşigiň ady:</strong> {competition.title}</div>
                    <div><strong>Derejesi:</strong> {competition.level}</div>
                    <div><strong>Ugry / Kategoriýasy:</strong> {competition.category}</div>
                    <div><strong>Görnüşi:</strong> {competition.format}</div>
                    <div><strong>Geçirilen senesi:</strong> {competition.date}</div>
                    <div><strong>Geçirilen ýeri:</strong> {competition.location || 'Aşgabat'}</div>
                    <div><strong>Guramaçy edara:</strong> {competition.organizer || 'Bilim ministrligi'}</div>
                    <div><strong>Şahadatnama belgisi:</strong> {competition.certificateNumber || 'TKM-GR-2026-001'}</div>
                    <div className="col-span-2"><strong>Ýolbaşçy mugallym:</strong> {competition.supervisorName || 'Bellenilmedik'}</div>
                    <div className="col-span-2">
                      <strong>Bäsleşigiň umumy derejesi:</strong> {overallAwardText}
                    </div>
                  </div>
                </div>

                <div className="font-bold uppercase text-sm mb-2">
                  Gatnaşan Talyplaryň we Gazanylan Orunlaryň Tablisasy ({competition.participants.length} talyp):
                </div>

                <table className="w-full border-collapse mb-6 text-sm">
                  <thead>
                    <tr className="bg-[#f2f2f2]">
                      <th className="border border-black p-2 text-center w-10">№</th>
                      <th className="border border-black p-2 text-left">Familiýasy, Ady</th>
                      <th className="border border-black p-2 text-left">Topary & Kursy</th>
                      <th className="border border-black p-2 text-left">Fakulteti</th>
                      <th className="border border-black p-2 text-center w-32">Alan Sylagy</th>
                      <th className="border border-black p-2 text-left">Topardaky Orny / Düşündiriş</th>
                    </tr>
                  </thead>
                  <tbody>
                    {competition.participants.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="border border-black p-3 text-center">
                          Gatnaşyjy hasaba alynmady.
                        </td>
                      </tr>
                    ) : (
                      competition.participants.map((p, i) => {
                        const person = people.find((x) => x.id === p.studentId);
                        const courseGroup = person
                          ? person.type === 'gutaran'
                            ? `Uçurym (${person.graduationAcademicYear || person.graduationYear || '2024'})`
                            : `${person.course || 3}-nji kurs, ${person.groupName}`
                          : '—';
                        const faculty = person?.faculty || '—';

                        return (
                          <tr key={i}>
                            <td className="border border-black p-2 text-center">{i + 1}</td>
                            <td className="border border-black p-2 font-bold">{p.studentName}</td>
                            <td className="border border-black p-2">{courseGroup}</td>
                            <td className="border border-black p-2">{faculty}</td>
                            <td className="border border-black p-2 text-center font-bold">{p.award}</td>
                            <td className="border border-black p-2">{p.roleInTeam || p.placeDescription || 'Gatnaşyjy'}</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>

                {competition.description && (
                  <div className="text-sm mb-5">
                    <strong>Bäsleşik barada gysgaça beýan:</strong> {competition.description}
                  </div>
                )}
              </div>
            ) : (
              <div>
                <div className="text-center text-lg font-bold uppercase my-3.5 leading-snug">
                  {displayTitle}
                </div>

                <div className="flex justify-between text-sm mb-4 border-b border-dashed border-neutral-400 pb-1">
                  <div><strong>Resminama kody:</strong> GR-REP-{selectedYear !== 'all' ? selectedYear.replace(/[^a-zA-Z0-9]/g, '') : 'ARHIW'}/PDF</div>
                  <div><strong>Senesi:</strong> {currentDate} ý.</div>
                </div>

                {/* Institutional Summary Stats */}
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 p-3 bg-[#fafafa] border border-black mb-5 text-center text-xs">
                  <div>
                    <span className="block text-neutral-500 font-medium">Ýeňiji Talyplar</span>
                    <strong className="text-sm">{scopedStudents.length}</strong>
                  </div>
                  <div>
                    <span className="block text-neutral-500 font-medium">Mugallymlar</span>
                    <strong className="text-sm">{scopedSupervisors.length}</strong>
                  </div>
                  <div>
                    <span className="block text-neutral-500 font-medium">Bäsleşikler</span>
                    <strong className="text-sm">{filteredCompetitions.length}</strong>
                  </div>
                  <div>
                    <span className="block text-neutral-500 font-medium">Altyn / K / B</span>
                    <strong className="text-sm">{totalGold}/{totalSilver}/{totalBronze}</strong>
                  </div>
                  <div>
                    <span className="block text-neutral-500 font-medium">Ylmy Işgärler</span>
                    <strong className="text-sm">{researchers.length}</strong>
                  </div>
                  <div>
                    <span className="block text-neutral-500 font-medium">Diplom & Ýyllyk</span>
                    <strong className="text-sm">{filteredStudentWorks.length}</strong>
                  </div>
                </div>

                {/* Faculty Breakdown */}
                {facultySummaries.length > 0 && (
                  <>
                    <div className="font-bold uppercase text-sm mb-2">
                      {nextSectionRoman()}. Fakultetler boýunça Ýyllyk Netijeleriň Jemleýji Tablisasy ({facultySummaries.length} fakultet):
                    </div>
                    <table className="w-full border-collapse mb-5 text-sm">
                      <thead>
                        <tr className="bg-[#f2f2f2]">
                          <th className="border border-black p-2 text-center w-10">№</th>
                          <th className="border border-black p-2 text-left">Fakultetiň Ady</th>
                          <th className="border border-black p-2 text-center">Ýeňiji Talyplar</th>
                          <th className="border border-black p-2 text-center">Altyn</th>
                          <th className="border border-black p-2 text-center">Kümüş</th>
                          <th className="border border-black p-2 text-center">Bürünç</th>
                          <th className="border border-black p-2 text-center">Jemi Baýrak</th>
                        </tr>
                      </thead>
                      <tbody>
                        {facultySummaries.map((f, idx) => (
                          <tr key={idx}>
                            <td className="border border-black p-2 text-center">{idx + 1}</td>
                            <td className="border border-black p-2 font-bold">{f.faculty}</td>
                            <td className="border border-black p-2 text-center">{f.winnersCount} talyp</td>
                            <td className="border border-black p-2 text-center font-bold">{f.gold}</td>
                            <td className="border border-black p-2 text-center">{f.silver}</td>
                            <td className="border border-black p-2 text-center">{f.bronze}</td>
                            <td className="border border-black p-2 text-center font-bold">{f.totalAwards}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </>
                )}

                {/* Students */}
                <div className="font-bold uppercase text-sm mb-2 mt-5">
                  {nextSectionRoman()}. Zehinli Talyplaryň we Uçurymlaryň Gazanan Ýeňişleriniň Sanawy ({scopedStudents.length} talyp):
                </div>
                <table className="w-full border-collapse mb-5 text-sm">
                  <thead>
                    <tr className="bg-[#f2f2f2]">
                      <th className="border border-black p-2 text-center w-10">№</th>
                      <th className="border border-black p-2 text-left">Familiýasy, Ady</th>
                      <th className="border border-black p-2 text-left">Topary</th>
                      <th className="border border-black p-2 text-left">Fakulteti</th>
                      <th className="border border-black p-2 text-center">Altyn</th>
                      <th className="border border-black p-2 text-center">Kümüş</th>
                      <th className="border border-black p-2 text-center">Bürünç</th>
                      <th className="border border-black p-2 text-center">Esasy Sylagy</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scopedStudents.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="border border-black p-3 text-center">
                          Saýlanan döwür boýunça ýeňiji talyp tapylmady.
                        </td>
                      </tr>
                    ) : (
                      scopedStudents.map((s, idx) => (
                        <tr key={idx}>
                          <td className="border border-black p-2 text-center">{idx + 1}</td>
                          <td className="border border-black p-2 font-bold">{s.fullName}</td>
                          <td className="border border-black p-2">{s.groupName}</td>
                          <td className="border border-black p-2">{s.faculty}</td>
                          <td className="border border-black p-2 text-center font-bold">{s.goldCount}</td>
                          <td className="border border-black p-2 text-center">{s.silverCount}</td>
                          <td className="border border-black p-2 text-center">{s.bronzeCount}</td>
                          <td className="border border-black p-2 text-center font-bold">{s.highestAward || 'Sylagly'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>

                {/* Supervisors */}
                {scopedSupervisors.length > 0 && (
                  <>
                    <div className="font-bold uppercase text-sm mb-2 mt-6">
                      {nextSectionRoman()}. Ýolbaşçy Mugallymlaryň we Kafedralaryň Reýting Sanawy ({scopedSupervisors.length} mugallym):
                    </div>
                    <table className="w-full border-collapse mb-5 text-sm">
                      <thead>
                        <tr className="bg-[#f2f2f2]">
                          <th className="border border-black p-2 text-center w-10">№</th>
                          <th className="border border-black p-2 text-left">Mugallymyň Doly Ady</th>
                          <th className="border border-black p-2 text-left">Kafedrasy / Bölümi</th>
                          <th className="border border-black p-2 text-center">Ýeňijiler</th>
                          <th className="border border-black p-2 text-center">Medallar</th>
                        </tr>
                      </thead>
                      <tbody>
                        {scopedSupervisors.map((m, idx) => (
                          <tr key={idx}>
                            <td className="border border-black p-2 text-center">{idx + 1}</td>
                            <td className="border border-black p-2 font-bold">{m.fullName}</td>
                            <td className="border border-black p-2">{m.academicTitle || 'Mugallym'}, {m.department}</td>
                            <td className="border border-black p-2 text-center">{m.mentoredStudentsCount} talyp</td>
                            <td className="border border-black p-2 text-center font-bold">
                              {m.goldCount}A / {m.silverCount}K / {m.bronzeCount}B
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </>
                )}

                {/* Competitions */}
                {filteredCompetitions.length > 0 && (
                  <>
                    <div className="font-bold uppercase text-sm mb-2 mt-6">
                      {nextSectionRoman()}. Bäsleşikleriň we Olimpiadalaryň Doly Sanawy ({filteredCompetitions.length} bäsleşik):
                    </div>
                    <table className="w-full border-collapse mb-5 text-sm">
                      <thead>
                        <tr className="bg-[#f2f2f2]">
                          <th className="border border-black p-2 text-center w-10">№</th>
                          <th className="border border-black p-2 text-left">Bäsleşigiň Ady</th>
                          <th className="border border-black p-2 text-center">Derejesi</th>
                          <th className="border border-black p-2 text-left">Ugry</th>
                          <th className="border border-black p-2 text-center">Senesi</th>
                          <th className="border border-black p-2 text-left">Ýolbaşçy Mugallym</th>
                          <th className="border border-black p-2 text-center">Esasy Sylagy</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredCompetitions.map((c, idx) => (
                          <tr key={idx}>
                            <td className="border border-black p-2 text-center">{idx + 1}</td>
                            <td className="border border-black p-2 font-bold">{c.title}</td>
                            <td className="border border-black p-2 text-center">{c.level}</td>
                            <td className="border border-black p-2">{c.category}</td>
                            <td className="border border-black p-2 text-center">{c.date}</td>
                            <td className="border border-black p-2">{c.supervisorName || '—'}</td>
                            <td className="border border-black p-2 text-center font-bold">{c.mainAward}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </>
                )}

                {/* Scientific Researchers */}
                {researchers.length > 0 && (
                  <>
                    <div className="font-bold uppercase text-sm mb-2 mt-6">
                      {nextSectionRoman()}. Ylmy Işgärleriň we Alymlaryň Ylmy-Barlag Netijeleri ({researchers.length} şahs):
                    </div>
                    <table className="w-full border-collapse mb-5 text-sm">
                      <thead>
                        <tr className="bg-[#f2f2f2]">
                          <th className="border border-black p-2 text-center w-10">№</th>
                          <th className="border border-black p-2 text-left">Ady, Familiýasy</th>
                          <th className="border border-black p-2 text-left">Ylmy Derejesi</th>
                          <th className="border border-black p-2 text-left">Ylmy Temasy</th>
                          <th className="border border-black p-2 text-center">Makala / Patent</th>
                        </tr>
                      </thead>
                      <tbody>
                        {researchers.map((r, idx) => (
                          <tr key={idx}>
                            <td className="border border-black p-2 text-center">{idx + 1}</td>
                            <td className="border border-black p-2 font-bold">{r.lastName} {r.firstName}</td>
                            <td className="border border-black p-2">{r.scientificDegree || r.academicTitle || '—'}</td>
                            <td className="border border-black p-2">{r.researchTopic || '—'}</td>
                            <td className="border border-black p-2 text-center font-bold">
                              {r.publicationsCount ?? 0} / {r.patentsCount ?? 0}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </>
                )}

                {/* Student Works (Diplom & Ýyllyk) */}
                {filteredStudentWorks.length > 0 && (
                  <>
                    <div className="font-bold uppercase text-sm mb-2 mt-6">
                      {nextSectionRoman()}. Talyplaryň Goralan Diplom we Ýyllyk İşleri ({filteredStudentWorks.length} iş):
                    </div>
                    <table className="w-full border-collapse mb-5 text-sm">
                      <thead>
                        <tr className="bg-[#f2f2f2]">
                          <th className="border border-black p-2 text-center w-10">№</th>
                          <th className="border border-black p-2 text-center">Görnüşi</th>
                          <th className="border border-black p-2 text-left">Talyp</th>
                          <th className="border border-black p-2 text-left">Temasy</th>
                          <th className="border border-black p-2 text-center">Okuw Ýyly</th>
                          <th className="border border-black p-2 text-center">Bahasy</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredStudentWorks.map((w, idx) => (
                          <tr key={idx}>
                            <td className="border border-black p-2 text-center">{idx + 1}</td>
                            <td className="border border-black p-2 text-center">
                              {w.workType === 'diplom' ? 'Diplom işi' : 'Ýyllyk işi'}
                            </td>
                            <td className="border border-black p-2 font-bold">{w.studentName}</td>
                            <td className="border border-black p-2">{w.topic}</td>
                            <td className="border border-black p-2 text-center">{w.academicYear}</td>
                            <td className="border border-black p-2 text-center font-bold">{w.grade}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </>
                )}

                {/* Exemplary Contests */}
                {filteredExemplaryContests.length > 0 && (
                  <>
                    <div className="font-bold uppercase text-sm mb-2 mt-6">
                      {nextSectionRoman()}. «Göreldeli Talyp» we «Göreldeli Topar» Ýaryşlary ({filteredExemplaryContests.length} ýaryş):
                    </div>
                    <table className="w-full border-collapse mb-5 text-sm">
                      <thead>
                        <tr className="bg-[#f2f2f2]">
                          <th className="border border-black p-2 text-center w-10">№</th>
                          <th className="border border-black p-2 text-left">Ýaryşyň Ady</th>
                          <th className="border border-black p-2 text-center">Görnüşi</th>
                          <th className="border border-black p-2 text-center">Okuw Ýyly</th>
                          <th className="border border-black p-2 text-left">Öňdebaryjy / Ýeňiji</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredExemplaryContests.map((ec, idx) => {
                          const leader = [...(ec.entries || [])].sort((a, b) => b.totalPoints - a.totalPoints)[0];
                          return (
                            <tr key={idx}>
                              <td className="border border-black p-2 text-center">{idx + 1}</td>
                              <td className="border border-black p-2 font-bold">{ec.title}</td>
                              <td className="border border-black p-2 text-center">
                                {ec.scope === 'talyp' ? 'Göreldeli Talyp' : 'Göreldeli Topar'}
                              </td>
                              <td className="border border-black p-2 text-center">{ec.academicYear}</td>
                              <td className="border border-black p-2 font-bold">
                                {leader ? `${leader.name} (${leader.totalPoints} bal)` : '—'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </>
                )}
              </div>
            )}

            {/* Official Signatures & Seal Block */}
            <div className="mt-10 pt-4 border-t border-black text-sm">
              <div className="font-bold uppercase text-xs mb-3 text-neutral-800">
                Resmi Tassyklama we Şahadatlandyryş:
              </div>

              <div className="grid grid-cols-2 gap-y-4">
                <div>
                  <div className="text-xs text-neutral-500">Ýokary okuw mekdebiniň rektory:</div>
                  <div className="font-bold">Prof. Dr. A. Myradow</div>
                  <div className="text-xs text-neutral-400">Goly: ______________________</div>
                </div>

                <div>
                  <div className="text-xs text-neutral-500">Okuw işleri boýunça prorektor:</div>
                  <div className="font-bold">Dos. B. Berdiýew</div>
                  <div className="text-xs text-neutral-400">Goly: ______________________</div>
                </div>

                <div>
                  <div className="text-xs text-neutral-500">Ylmy işler we bäsleşikler boýunça prorektor:</div>
                  <div className="font-bold">Dr. S. Garryýew</div>
                  <div className="text-xs text-neutral-400">Goly: ______________________</div>
                </div>

                <div className="flex items-center justify-center">
                  <div className="border border-dashed border-black rounded-full w-24 h-24 flex flex-col items-center justify-center text-center p-1">
                    <span className="font-bold text-xs">M. Ý.</span>
                    <span className="text-[9px] text-neutral-500 uppercase leading-tight mt-0.5">
                      Döwlet Möhüri
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
