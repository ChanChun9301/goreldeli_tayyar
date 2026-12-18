/**
 * SQLite3 + Drizzle ORM REST API Client Service
 * Connected to the Express + Drizzle ORM backend (`database.sqlite`).
 */

import {
  Person,
  Competition,
  Category,
  Faculty,
  LeaderboardStudent,
  LeaderboardSupervisor,
  StaticFileRecord,
  ExemplaryContest,
  ExemplaryEntry,
  StudentWork,
} from '../types';

const API_BASE = '';

// Admin Bearer token kept strictly in JS memory (never localStorage / sessionStorage)
let adminAuthToken: string | null = null;

export function setAdminAuthToken(token: string | null): void {
  adminAuthToken = token;
}

export function getAdminAuthToken(): string | null {
  return adminAuthToken;
}

export function getAuthHeaders(): Record<string, string> {
  return adminAuthToken ? { Authorization: `Bearer ${adminAuthToken}` } : {};
}

export interface AuthStatusResponse {
  configured: boolean;
  usesEnvCredentials: boolean;
  authenticated: boolean;
  username?: string;
}

export interface AuthLoginResponse {
  success: boolean;
  token: string;
  username: string;
}

// Helper to make API requests with readable error handling
async function apiRequest<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
      ...(options?.headers || {}),
    },
  });

  if (res.status === 401 && adminAuthToken) {
    adminAuthToken = null;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('goreldeli-auth-expired'));
    }
  }

  if (!res.ok) {
    const errorText = await res.text();
    let readableError = errorText;
    try {
      const parsed = JSON.parse(errorText);
      if (parsed?.error) readableError = parsed.error;
    } catch {}
    throw new Error(readableError || `Request failed with status ${res.status}`);
  }

  return res.json() as Promise<T>;
}

// 0. Authentication
export async function getAuthStatus(): Promise<AuthStatusResponse> {
  return apiRequest<AuthStatusResponse>('/api/auth/status');
}

export async function setupAdminAccount(username: string, password: string): Promise<AuthLoginResponse> {
  const data = await apiRequest<AuthLoginResponse>('/api/auth/setup', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  setAdminAuthToken(data.token);
  return data;
}

export async function loginAdmin(username: string, password: string): Promise<AuthLoginResponse> {
  const data = await apiRequest<AuthLoginResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  setAdminAuthToken(data.token);
  return data;
}

export async function logoutAdmin(): Promise<void> {
  try {
    await apiRequest('/api/auth/logout', { method: 'POST' });
  } catch {
    // Ignore logout transport errors
  } finally {
    setAdminAuthToken(null);
  }
}

// 1. People (Talyplar, Uçurymlar, Mugallymlar)
export async function getPeople(): Promise<Person[]> {
  try {
    return await apiRequest<Person[]>('/api/people');
  } catch (err) {
    console.warn('getPeople API error:', err);
    return [];
  }
}

export async function savePerson(person: Person): Promise<void> {
  await apiRequest('/api/people', {
    method: 'POST',
    body: JSON.stringify(person),
  });
}

export async function deletePerson(id: string): Promise<void> {
  await apiRequest(`/api/people/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// 2. Competitions (Bäsleşikler & Gatnaşyjylar)
export async function getCompetitions(): Promise<Competition[]> {
  try {
    return await apiRequest<Competition[]>('/api/competitions');
  } catch (err) {
    console.warn('getCompetitions API error:', err);
    return [];
  }
}

export async function saveCompetition(comp: Competition): Promise<void> {
  await apiRequest('/api/competitions', {
    method: 'POST',
    body: JSON.stringify(comp),
  });
}

export async function deleteCompetition(id: string): Promise<void> {
  await apiRequest(`/api/competitions/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// 3. Categories (Ugur / Kategoriýalar)
export async function getCategories(): Promise<Category[]> {
  try {
    return await apiRequest<Category[]>('/api/categories');
  } catch (err) {
    console.warn('getCategories API error:', err);
    return [];
  }
}

export async function saveCategory(category: Category): Promise<void> {
  await apiRequest('/api/categories', {
    method: 'POST',
    body: JSON.stringify(category),
  });
}

export async function deleteCategory(id: string): Promise<void> {
  await apiRequest(`/api/categories/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// 4. Faculties (Fakultetler)
export async function getFaculties(): Promise<Faculty[]> {
  try {
    return await apiRequest<Faculty[]>('/api/faculties');
  } catch (err) {
    console.warn('getFaculties API error:', err);
    return [];
  }
}

export async function saveFaculty(faculty: Faculty): Promise<void> {
  await apiRequest('/api/faculties', {
    method: 'POST',
    body: JSON.stringify(faculty),
  });
}

export async function deleteFaculty(id: string): Promise<void> {
  await apiRequest(`/api/faculties/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// 5. Leaderboard Ranking Calculation
export async function getStudentLeaderboard(): Promise<LeaderboardStudent[]> {
  const people = await getPeople();
  const students = people.filter((p) => p.type === 'talyp' || p.type === 'gutaran');

  const sorted = [...students].sort((a, b) => {
    if (b.goldMedals !== a.goldMedals) return b.goldMedals - a.goldMedals;
    if (b.silverMedals !== a.silverMedals) return b.silverMedals - a.silverMedals;
    if (b.bronzeMedals !== a.bronzeMedals) return b.bronzeMedals - a.bronzeMedals;
    return b.totalAwards - a.totalAwards;
  });

  return sorted.map((s, idx) => ({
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
}

export async function getSupervisorLeaderboard(): Promise<LeaderboardSupervisor[]> {
  const people = await getPeople();
  const supervisors = people.filter((p) => p.type === 'mugallym');

  const sorted = [...supervisors].sort((a, b) => {
    if (b.goldMedals !== a.goldMedals) return b.goldMedals - a.goldMedals;
    if (b.silverMedals !== a.silverMedals) return b.silverMedals - a.silverMedals;
    if (b.bronzeMedals !== a.bronzeMedals) return b.bronzeMedals - a.bronzeMedals;
    return b.totalAwards - a.totalAwards;
  });

  return sorted.map((m, idx) => ({
    rank: idx + 1,
    id: m.id,
    fullName: `${m.lastName} ${m.firstName} ${m.fatherName || ''}`.trim(),
    academicTitle: m.academicTitle,
    department: m.groupName,
    photoUrl: m.photoUrl,
    mentoredStudentsCount: m.totalAwards,
    goldCount: m.goldMedals,
    silverCount: m.silverMedals,
    bronzeCount: m.bronzeMedals,
    points: m.points,
  }));
}

// 6. App Settings
export async function getSetting(key: string, defaultValue = ''): Promise<string> {
  try {
    const data = await apiRequest<{ value: string | null }>(`/api/settings/${encodeURIComponent(key)}`);
    return data.value !== null ? data.value : defaultValue;
  } catch (err) {
    console.warn(`Setting '${key}' okalmady:`, err);
    return defaultValue;
  }
}

export async function setSetting(key: string, value: string): Promise<void> {
  await apiRequest('/api/settings', {
    method: 'POST',
    body: JSON.stringify({ key, value }),
  });

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('goreldeli-settings-updated', {
        detail: { key, value },
      })
    );
  }
}

export async function getMainHeroImage(): Promise<string> {
  return getSetting('main_hero_image', '/assets/images/hero_students_award_1791991763853.jpg');
}

export async function setMainHeroImage(imageUrl: string): Promise<void> {
  await setSetting('main_hero_image', imageUrl);
}

export async function resetMainHeroImage(): Promise<void> {
  await setSetting('main_hero_image', '/assets/images/hero_students_award_1791991763853.jpg');
}

export const DEFAULT_SYSTEM_LOGO_URL = '/assets/images/goreldeli_logo.png';

export async function getSystemLogo(): Promise<string> {
  const val = await getSetting('system_logo_url', DEFAULT_SYSTEM_LOGO_URL);
  return val && val.trim() ? val : DEFAULT_SYSTEM_LOGO_URL;
}

export async function setSystemLogo(logoUrl: string): Promise<void> {
  await setSetting('system_logo_url', logoUrl);
}

export async function resetSystemLogo(): Promise<void> {
  await setSetting('system_logo_url', DEFAULT_SYSTEM_LOGO_URL);
}

// 7. Static Files Upload & Metadata
export async function uploadStaticFile(
  file: File,
  category = 'general',
  entityId?: string
): Promise<{ url: string; file: StaticFileRecord }> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('category', category);
  if (entityId) {
    formData.append('entityId', entityId);
  }

  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: formData,
  });

  if (res.status === 401 && adminAuthToken) {
    adminAuthToken = null;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('goreldeli-auth-expired'));
    }
  }

  if (!res.ok) {
    const errText = await res.text();
    let readableError = errText;
    try {
      const parsed = JSON.parse(errText);
      if (parsed?.error) readableError = parsed.error;
    } catch {}
    throw new Error(readableError || 'Faýly ýükläp bolmady');
  }

  return res.json();
}

export async function getStaticFiles(): Promise<StaticFileRecord[]> {
  try {
    return await apiRequest<StaticFileRecord[]>('/api/static-files');
  } catch (err) {
    console.warn('getStaticFiles error:', err);
    return [];
  }
}

export async function deleteStaticFile(id: string): Promise<void> {
  await apiRequest(`/api/static-files/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// 8. Database Backup & Reset
export async function exportSqliteBinaryFile(): Promise<Blob> {
  const res = await fetch('/api/database/export', {
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    throw new Error('Maglumat binýadyny eksport edip bolmady');
  }
  return res.blob();
}

export async function importSqliteBinaryFile(fileOrBytes: File | Uint8Array): Promise<void> {
  const formData = new FormData();
  if (fileOrBytes instanceof File) {
    formData.append('file', fileOrBytes);
  } else {
    const bufferCopy = new Uint8Array(fileOrBytes.byteLength);
    bufferCopy.set(fileOrBytes);
    const blob = new Blob([bufferCopy.buffer], { type: 'application/x-sqlite3' });
    formData.append('file', blob, 'backup.sqlite');
  }

  const res = await fetch('/api/database/import', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: formData,
  });

  if (!res.ok) {
    const errText = await res.text();
    let readableError = errText;
    try {
      const parsed = JSON.parse(errText);
      if (parsed?.error) readableError = parsed.error;
    } catch {}
    throw new Error(readableError || 'SQLite faýlyndan dikeldip bolmady');
  }
}

export async function resetDatabaseToDefault(): Promise<void> {
  await apiRequest('/api/database/reset', {
    method: 'POST',
  });
}

// 9. Exemplary Contests (Göreldeli Talyp & Göreldeli Topar)
export async function getExemplaryContests(): Promise<ExemplaryContest[]> {
  try {
    return await apiRequest<ExemplaryContest[]>('/api/exemplary-contests');
  } catch (err) {
    console.warn('getExemplaryContests API error:', err);
    return [];
  }
}

export async function saveExemplaryContest(contest: ExemplaryContest): Promise<void> {
  await apiRequest('/api/exemplary-contests', {
    method: 'POST',
    body: JSON.stringify(contest),
  });
}

export async function deleteExemplaryContest(id: string): Promise<void> {
  await apiRequest(`/api/exemplary-contests/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function saveExemplaryEntry(contestId: string, entry: ExemplaryEntry): Promise<void> {
  await apiRequest(`/api/exemplary-contests/${encodeURIComponent(contestId)}/entries`, {
    method: 'POST',
    body: JSON.stringify(entry),
  });
}

export async function saveExemplaryScoresBulk(
  contestId: string,
  updates: Array<{ entryId: string; conditionScores: Record<string, number>; notes?: string }>
): Promise<void> {
  await apiRequest(`/api/exemplary-contests/${encodeURIComponent(contestId)}/scores`, {
    method: 'PUT',
    body: JSON.stringify({ updates }),
  });
}

export async function deleteExemplaryEntry(contestId: string, entryId: string): Promise<void> {
  await apiRequest(
    `/api/exemplary-contests/${encodeURIComponent(contestId)}/entries/${encodeURIComponent(entryId)}`,
    {
      method: 'DELETE',
    }
  );
}

// 10. Student Works (Diplom işleri & Ýyllyk işleri)
export async function getStudentWorks(): Promise<StudentWork[]> {
  try {
    return await apiRequest<StudentWork[]>('/api/student-works');
  } catch (err) {
    console.warn('getStudentWorks API error:', err);
    return [];
  }
}

export async function saveStudentWork(work: StudentWork): Promise<void> {
  await apiRequest('/api/student-works', {
    method: 'POST',
    body: JSON.stringify(work),
  });
}

export async function deleteStudentWork(id: string): Promise<void> {
  await apiRequest(`/api/student-works/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}
