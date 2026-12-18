import React, { useState, useMemo, useRef } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  Search,
  Download,
  Upload,
  FileText,
  ExternalLink,
  BookOpen,
} from 'lucide-react';
import { Person, StudentWork, StudentWorkType, Faculty } from '../types';
import { saveStudentWork, deleteStudentWork, uploadStaticFile } from '../lib/sqlite';
import { downloadStudentWorksPdfFile } from '../lib/pdfExport';
import { validateUploadFile, validateExternalFileUrl } from '../lib/mediaValidation';
import { Modal, ModalCloseButton } from './Modal';

interface StudentWorksAdminTabProps {
  works: StudentWork[];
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

export const StudentWorksAdminTab: React.FC<StudentWorksAdminTabProps> = ({
  works,
  people,
  faculties,
  onRefreshData,
  onNotify,
  onConfirm,
}) => {
  const [typeFilter, setTypeFilter] = useState<'all' | 'diplom' | 'yyllyk'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingWork, setEditingWork] = useState<StudentWork | null>(null);

  const filteredWorks = useMemo(() => {
    return works.filter((w) => {
      if (typeFilter !== 'all' && w.workType !== typeFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = [
          w.topic,
          w.subject,
          w.studentName,
          w.supervisorName,
          w.academicYear,
          w.grade,
          w.summary,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [works, typeFilter, searchQuery]);

  const handleDelete = (work: StudentWork) => {
    onConfirm({
      title: 'Işi Pozmak',
      message: `«${work.topic}» (${work.studentName}) atly işi maglumat binýadyndan aýyrmak isleýärsiňizmi?`,
      confirmButtonText: 'Hawa, aýyr',
      onConfirm: async () => {
        await deleteStudentWork(work.id);
        await onRefreshData();
        onNotify('Diplom / ýyllyk işi üstünlikli aýryldy!');
      },
    });
  };

  return (
    <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden shadow-xs space-y-4 p-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-base text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-emerald-600" />
            <span>Talyplaryň Diplom we Ýyllyk İşleri ({works.length})</span>
          </h3>
          <p className="text-xs text-neutral-500">
            Taýýarlan talyp, ylmy ýolbaşçysy, ýyly, temasy, sapagy, bahasy, faýly we gysgaça mazmuny boýunça dolandyryş
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => downloadStudentWorksPdfFile(filteredWorks)}
            className="px-3.5 py-2 text-xs font-semibold bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span>PDF Eksport (TNR 14/16)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingWork(null);
              setIsModalOpen(true);
            }}
            className="px-3.5 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Täze Iş Goşmak</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Temasy, sapagy, talyp ýa-da ýolbaşçysy boýunça gözleg..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-neutral-100 dark:bg-neutral-800 rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => setTypeFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              typeFilter === 'all'
                ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs font-semibold'
                : 'text-neutral-600 dark:text-neutral-400'
            }`}
          >
            Ählisi ({works.length})
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter('diplom')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              typeFilter === 'diplom'
                ? 'bg-white dark:bg-neutral-900 text-emerald-700 dark:text-emerald-400 shadow-xs font-semibold'
                : 'text-neutral-600 dark:text-neutral-400'
            }`}
          >
            Diplom ({works.filter((w) => w.workType === 'diplom').length})
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter('yyllyk')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              typeFilter === 'yyllyk'
                ? 'bg-white dark:bg-neutral-900 text-amber-700 dark:text-amber-400 shadow-xs font-semibold'
                : 'text-neutral-600 dark:text-neutral-400'
            }`}
          >
            Ýyllyk ({works.filter((w) => w.workType === 'yyllyk').length})
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-neutral-50 dark:bg-neutral-800/60 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 font-semibold uppercase">
            <tr>
              <th className="py-2.5 px-3">Görnüşi & Ýyly</th>
              <th className="py-2.5 px-3">Temasy & Sapagy</th>
              <th className="py-2.5 px-3">Kim Taýýarlan</th>
              <th className="py-2.5 px-3">Ylmy Ýolbaşçysy</th>
              <th className="py-2.5 px-3 text-center">Bahasy</th>
              <th className="py-2.5 px-3 text-center">Faýly</th>
              <th className="py-2.5 px-3 text-right">Amallar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {filteredWorks.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-neutral-400">
                  Maglumat tapylmady.
                </td>
              </tr>
            ) : (
              filteredWorks.map((w) => (
                <tr key={w.id} className="hover:bg-neutral-50/60 dark:hover:bg-neutral-800/40">
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <div
                      className={`font-bold ${
                        w.workType === 'diplom'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {w.workType === 'diplom' ? 'Diplom işi' : 'Ýyllyk işi'}
                    </div>
                    <div className="text-[11px] text-neutral-500 tabular-nums">{w.academicYear}</div>
                  </td>
                  <td className="py-2.5 px-3 max-w-[260px]">
                    <div className="font-bold text-neutral-900 dark:text-neutral-100 line-clamp-2">
                      {w.topic}
                    </div>
                    <div className="text-[11px] text-neutral-500 truncate mt-0.5">
                      Sapak: {w.subject}
                    </div>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-semibold text-neutral-800 dark:text-neutral-200">
                      {w.studentName}
                    </div>
                    {w.studentGroup && (
                      <div className="text-[11px] text-neutral-400">{w.studentGroup}</div>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-neutral-700 dark:text-neutral-300">
                    {w.supervisorName}
                  </td>
                  <td className="py-2.5 px-3 text-center font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                    {w.grade}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    {w.fileUrl ? (
                      <a
                        href={w.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 hover:underline font-semibold"
                        title={w.fileName || w.fileUrl}
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Açmak</span>
                      </a>
                    ) : (
                      <span className="text-neutral-400">—</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right space-x-1 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingWork(w);
                        setIsModalOpen(true);
                      }}
                      className="p-1.5 text-neutral-500 hover:text-emerald-600 rounded cursor-pointer"
                      title="Düzetmek"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(w)}
                      className="p-1.5 text-neutral-500 hover:text-rose-600 rounded cursor-pointer"
                      title="Aýyrmak"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <StudentWorkFormModal
          work={editingWork}
          people={people}
          faculties={faculties}
          onClose={() => {
            setIsModalOpen(false);
            setEditingWork(null);
          }}
          onSave={async (saved) => {
            await saveStudentWork(saved);
            await onRefreshData();
            setIsModalOpen(false);
            setEditingWork(null);
            onNotify('Diplom / ýyllyk işi üstünlikli ýatda saklanyldy!');
          }}
        />
      )}
    </div>
  );
};

interface StudentWorkFormModalProps {
  work: StudentWork | null;
  people: Person[];
  faculties: Faculty[];
  onClose: () => void;
  onSave: (work: StudentWork) => Promise<void>;
}

const StudentWorkFormModal: React.FC<StudentWorkFormModalProps> = ({
  work,
  people,
  faculties,
  onClose,
  onSave,
}) => {
  const studentOptions = useMemo(
    () => people.filter((p) => p.type === 'talyp' || p.type === 'gutaran'),
    [people]
  );
  const supervisorOptions = useMemo(
    () => people.filter((p) => p.type === 'mugallym' || p.type === 'isgar'),
    [people]
  );

  const [formData, setFormData] = useState<StudentWork>({
    id: work?.id || `sw-${Date.now()}`,
    workType: work?.workType || 'diplom',
    studentId: work?.studentId || '',
    studentName: work?.studentName || '',
    studentGroup: work?.studentGroup || '',
    faculty: work?.faculty || faculties[0]?.name || '',
    supervisorId: work?.supervisorId || '',
    supervisorName: work?.supervisorName || '',
    academicYear: work?.academicYear || '2025-2026',
    topic: work?.topic || '',
    subject: work?.subject || '',
    grade: work?.grade || '5 (Örän gowy)',
    fileUrl: work?.fileUrl || '',
    fileName: work?.fileName || '',
    summary: work?.summary || '',
    createdAt: work?.createdAt || new Date().toISOString().split('T')[0],
  });

  const [saving, setSaving] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSelectStudent = (studentId: string) => {
    const found = studentOptions.find((s) => s.id === studentId);
    if (found) {
      const fullName = `${found.lastName} ${found.firstName} ${found.fatherName || ''}`.trim();
      const groupLabel =
        found.type === 'talyp' && found.course
          ? `${found.groupName} (${found.course}-nji kurs)`
          : found.groupName;
      setFormData((prev) => ({
        ...prev,
        studentId: found.id,
        studentName: fullName,
        studentGroup: groupLabel,
        faculty: found.faculty || prev.faculty,
      }));
    } else {
      setFormData((prev) => ({ ...prev, studentId: '' }));
    }
  };

  const handleSelectSupervisor = (supId: string) => {
    const found = supervisorOptions.find((m) => m.id === supId);
    if (found) {
      const fullName = `${found.lastName} ${found.firstName} ${found.fatherName || ''}`.trim();
      setFormData((prev) => ({
        ...prev,
        supervisorId: found.id,
        supervisorName: fullName,
      }));
    } else {
      setFormData((prev) => ({ ...prev, supervisorId: '' }));
    }
  };

  const [showExternalLinkInput, setShowExternalLinkInput] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = validateUploadFile(
      file,
      ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.zip', '.rar', '.png', '.jpg', '.jpeg'],
      50
    );
    if (!validation.valid) {
      setFormError(validation.error || 'Faýl formaty ýa-da ölçegi kabul edilmeýär.');
      e.target.value = '';
      return;
    }

    setFormError(null);
    setUploadingFile(true);
    try {
      const res = await uploadStaticFile(file, 'academic_work', formData.id);
      const url = res.url || `/uploads/${res.file?.filename}`;
      setFormData((prev) => ({
        ...prev,
        fileUrl: url,
        fileName: file.name,
      }));
    } catch (err: any) {
      setFormError(err?.message || 'Faýly ýükläp bolmady!');
    } finally {
      setUploadingFile(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !formData.studentName.trim() ||
      !formData.supervisorName.trim() ||
      !formData.academicYear.trim() ||
      !formData.topic.trim() ||
      !formData.subject.trim() ||
      !formData.grade.trim() ||
      !formData.summary.trim()
    ) {
      setFormError('Ähli hökmany meýdanlary dolduryň!');
      return;
    }
    if (formData.fileUrl?.trim()) {
      const urlCheck = validateExternalFileUrl(formData.fileUrl);
      if (!urlCheck.isValid) {
        setFormError(urlCheck.error || 'Berkidilen faýl salgysy nädogry!');
        return;
      }
    }
    if (uploadingFile) {
      setFormError('Faýl heniz ýüklenýär, biraz garaşyň...');
      return;
    }
    setFormError(null);
    setSaving(true);
    try {
      await onSave(formData);
    } catch (err: any) {
      setFormError(err?.message || 'Ýatda saklap bolmady!');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      size="2xl"
      ariaLabel={work ? 'Diplom / Ýyllyk Işini Düzetmek' : 'Täze Diplom ýa-da Ýyllyk Işi Goşmak'}
    >
      <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-neutral-100 dark:border-neutral-800 shrink-0">
        <h3 className="text-xl font-bold text-neutral-900 dark:text-neutral-100 font-display">
          {work ? 'Diplom / Ýyllyk Işini Düzetmek' : 'Täze Diplom ýa-da Ýyllyk Işi Goşmak'}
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
          {/* 1. Work Type */}
          <div className="flex flex-wrap gap-4 p-2.5 bg-neutral-50 dark:bg-neutral-800 rounded-lg">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="workType"
                value="diplom"
                checked={formData.workType === 'diplom'}
                onChange={() => setFormData({ ...formData, workType: 'diplom' as StudentWorkType })}
              />
              <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                Diplom işi
              </span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="workType"
                value="yyllyk"
                checked={formData.workType === 'yyllyk'}
                onChange={() => setFormData({ ...formData, workType: 'yyllyk' as StudentWorkType })}
              />
              <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                Ýyllyk işi
              </span>
            </label>
          </div>

          {/* 2. Topic & Subject */}
          <div>
            <label className="block text-neutral-500 font-medium mb-1">Işiň Temasy *</label>
            <input
              type="text"
              required
              placeholder="Mysal: Emeli aň esasynda kiberhowpsuzlyk monitoring ulgamy..."
              value={formData.topic}
              onChange={(e) => setFormData({ ...formData, topic: e.target.value })}
              className="w-full p-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-neutral-500 font-medium mb-1">Sapagy / Dersi *</label>
              <input
                type="text"
                required
                placeholder="Mysal: Maglumat howpsuzlygy"
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                className="w-full p-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
              />
            </div>

            <div>
              <label className="block text-neutral-500 font-medium mb-1">Ýyly (Okuw ýyly) *</label>
              <input
                type="text"
                required
                list="work-years-list"
                placeholder="2025-2026"
                value={formData.academicYear}
                onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
                className="w-full p-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 tabular-nums"
              />
              <datalist id="work-years-list">
                <option value="2025-2026" />
                <option value="2024-2025" />
                <option value="2023-2024" />
                <option value="2022-2023" />
              </datalist>
            </div>

            <div>
              <label className="block text-neutral-500 font-medium mb-1">Bahasy *</label>
              <input
                type="text"
                required
                list="work-grades-list"
                placeholder="5 (Örän gowy)"
                value={formData.grade}
                onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                className="w-full p-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
              />
              <datalist id="work-grades-list">
                <option value="5 (Örän gowy)" />
                <option value="5 (Tapawutlanan)" />
                <option value="4 (Gowy)" />
                <option value="3 (Kanagatlanarly)" />
              </datalist>
            </div>
          </div>

          {/* 3. Kim taýýarlan (Student) & Ylmy ýolbaşçysy (Supervisor) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700/70 rounded-xl">
            <div className="space-y-1.5">
              <label className="block text-neutral-600 dark:text-neutral-300 font-semibold">
                Kim taýýarlan (Talyp / Uçurym) *
              </label>
              <select
                value={formData.studentId || ''}
                onChange={(e) => handleSelectStudent(e.target.value)}
                className="w-full p-2 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
              >
                <option value="">Sanawdan saýlamak (ýa-da aşakda ýazyň)...</option>
                {studentOptions.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.lastName} {st.firstName} ({st.type === 'gutaran' ? 'Uçurym' : st.groupName})
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="Talybyň doly ady"
                value={formData.studentName}
                onChange={(e) => setFormData({ ...formData, studentName: e.target.value })}
                className="w-full p-2 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
              />
              <input
                type="text"
                placeholder="Topary we kursy (mysal: 401-nji topar, 4-nji kurs)"
                value={formData.studentGroup || ''}
                onChange={(e) => setFormData({ ...formData, studentGroup: e.target.value })}
                className="w-full p-2 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-neutral-600 dark:text-neutral-300 font-semibold">
                Ylmy ýolbaşçysy *
              </label>
              <select
                value={formData.supervisorId || ''}
                onChange={(e) => handleSelectSupervisor(e.target.value)}
                className="w-full p-2 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
              >
                <option value="">Sanawdan saýlamak (ýa-da aşakda ýazyň)...</option>
                {supervisorOptions.map((sup) => (
                  <option key={sup.id} value={sup.id}>
                    {sup.lastName} {sup.firstName} ({sup.type === 'isgar' ? 'Ylmy işgär' : 'Mugallym'})
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="Ylmy ýolbaşçynyň doly ady"
                value={formData.supervisorName}
                onChange={(e) => setFormData({ ...formData, supervisorName: e.target.value })}
                className="w-full p-2 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
              />
              <input
                type="text"
                list="work-faculties-list"
                placeholder="Fakulteti"
                value={formData.faculty || ''}
                onChange={(e) => setFormData({ ...formData, faculty: e.target.value })}
                className="w-full p-2 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100"
              />
              <datalist id="work-faculties-list">
                {faculties.map((f) => (
                  <option key={f.id} value={f.name} />
                ))}
              </datalist>
            </div>
          </div>

          {/* 4. File Upload */}
          <div className="p-3 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-800/40 rounded-xl space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block font-semibold text-neutral-800 dark:text-neutral-200">
                Işiň Faýly (PDF, DOCX, PPTX, ZIP · max 50 MB)
              </label>
              <button
                type="button"
                onClick={() => setShowExternalLinkInput(!showExternalLinkInput)}
                className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                {showExternalLinkInput ? 'Salgy meýdanyny gizle' : 'Ýa-da internet salgysyny giriz'}
              </button>
            </div>
            <input
              type="file"
              ref={fileInputRef}
              accept=".pdf,.doc,.docx,.ppt,.pptx,.zip,.rar,.png,.jpg,.jpeg"
              onChange={handleFileUpload}
              className="hidden"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={uploadingFile}
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingFile ? 'Ýüklenilýär...' : 'Faýl Ýüklemek'}</span>
              </button>

              {formData.fileUrl && (
                <>
                  <a
                    href={formData.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-emerald-700 dark:text-emerald-400 font-semibold hover:underline max-w-[260px] truncate"
                  >
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{formData.fileName || formData.fileUrl}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, fileUrl: '', fileName: '' }))}
                    className="px-2 py-1 text-rose-600 hover:underline cursor-pointer"
                  >
                    Faýly aýyr
                  </button>
                </>
              )}
            </div>

            {showExternalLinkInput && (
              <div className="pt-1 space-y-1">
                <input
                  type="url"
                  placeholder="https://... (PDF ýa-da elektron resminama salgysy)"
                  value={formData.fileUrl || ''}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      fileUrl: e.target.value,
                      fileName: prev.fileName || 'Daşarky elektron resminama',
                    }))
                  }
                  className="w-full p-2 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 font-mono text-xs"
                />
                {formData.fileUrl && !validateExternalFileUrl(formData.fileUrl).isValid && (
                  <p className="text-[11px] text-rose-600 font-semibold">
                    {validateExternalFileUrl(formData.fileUrl).error}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* 5. Summary */}
          <div>
            <label className="block text-neutral-500 font-medium mb-1">Gysgaça Mazmuny *</label>
            <textarea
              rows={4}
              required
              placeholder="Işiň maksady, ulanylan usullar we gazanylan esasy netijeler barada gysgaça mazmun..."
              value={formData.summary}
              onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
              className="w-full p-2.5 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 leading-relaxed"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-neutral-100 dark:border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg cursor-pointer"
            >
              Ýatyr
            </button>
            <button
              type="submit"
              disabled={saving || uploadingFile}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-lg font-semibold cursor-pointer"
            >
              {saving ? 'Ýatda saklanýar...' : 'Ýatda Sakla'}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
};
