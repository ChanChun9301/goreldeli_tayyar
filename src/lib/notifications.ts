import { AppNotification, Competition, NotificationType } from '../types';
import { getAuthHeaders } from './sqlite';

function emitNotificationsUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('goreldeli-notifications-updated'));
  }
}

async function parseErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data = await res.json();
    if (data?.error) return data.error;
  } catch {}
  return fallback;
}

export async function getNotifications(): Promise<AppNotification[]> {
  try {
    const res = await fetch('/api/notifications');
    if (!res.ok) return [];
    const list = await res.json();
    return Array.isArray(list) ? list : [];
  } catch (err) {
    console.warn('Bildirişleri okap bolmady:', err);
    return [];
  }
}

export async function saveNotification(notification: AppNotification): Promise<AppNotification> {
  const res = await fetch('/api/notifications', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    body: JSON.stringify(notification),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Bildirişi ýatda saklap bolmady'));
  }
  emitNotificationsUpdated();
  return notification;
}

// Automatically create and dispatch notification when a new competition is added
export async function dispatchCompetitionNotification(comp: Competition): Promise<AppNotification> {
  const newNotif: AppNotification = {
    id: `notif-${Date.now()}`,
    title: `Täze bäsleşik goşuldy: «${comp.title}»`,
    message: `Talyplaryň we mugallymlaryň dykgatyna! «${comp.title}» (${comp.level} derejeli, ${comp.category}) bäsleşiginiň netijeleri ulgama girizildi. Ýolbaşçy: ${comp.supervisorName}. Gatnaşan ${comp.participants?.length || 0} talyp hasaba alyndy.`,
    type: 'competition_added',
    targetRole: 'all',
    competitionId: comp.id,
    competitionTitle: comp.title,
    imageUrl: comp.imageUrl || (comp.mediaPhotos && comp.mediaPhotos.length > 0 ? comp.mediaPhotos[0] : undefined),
    createdAt: new Date().toISOString(),
    isRead: false,
    priority: comp.level === 'Halkara' ? 'high' : 'normal',
  };

  return saveNotification(newNotif);
}

export async function markNotificationAsRead(id: string, isRead = true): Promise<void> {
  const res = await fetch(`/api/notifications/${encodeURIComponent(id)}/read`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    body: JSON.stringify({ isRead }),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Bildiriş ýagdaýyny täzeläp bolmady'));
  }
  emitNotificationsUpdated();
}

export async function markAllNotificationsAsRead(): Promise<void> {
  const res = await fetch('/api/notifications/read-all', {
    method: 'PUT',
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Bildirişleri täzeläp bolmady'));
  }
  emitNotificationsUpdated();
}

export async function deleteNotification(id: string): Promise<void> {
  const res = await fetch(`/api/notifications/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Bildirişi aýryp bolmady'));
  }
  emitNotificationsUpdated();
}

// Create custom notification manually by Admin
export async function createCustomNotification(data: {
  title: string;
  message: string;
  type: NotificationType;
  targetRole: 'all' | 'talyp' | 'mugallym';
  priority?: 'high' | 'normal';
  competitionId?: string;
  competitionTitle?: string;
  imageUrl?: string;
}): Promise<AppNotification> {
  const newNotif: AppNotification = {
    id: `notif-${Date.now()}`,
    title: data.title.trim(),
    message: data.message.trim(),
    type: data.type,
    targetRole: data.targetRole,
    priority: data.priority || 'normal',
    competitionId: data.competitionId || undefined,
    competitionTitle: data.competitionTitle || undefined,
    imageUrl: data.imageUrl || undefined,
    createdAt: new Date().toISOString(),
    isRead: false,
  };

  return saveNotification(newNotif);
}
