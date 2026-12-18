import React, { useState, useEffect, useRef } from 'react';
import { AppNotification } from '../types';
import {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
} from '../lib/notifications';
import {
  Bell,
  Check,
  CheckCheck,
  Trophy,
  Award,
  X,
  ExternalLink,
  Trash2,
  Sparkles,
  Megaphone,
} from 'lucide-react';
import { ModalPortal, useModalBehavior } from './Modal';

interface NotificationCenterProps {
  onSelectCompetitionId?: (competitionId: string) => void;
  isAdminAuthenticated?: boolean;
  className?: string;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  onSelectCompetitionId,
  isAdminAuthenticated = false,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [activeFilter, setActiveFilter] = useState<'all' | 'unread' | 'talyp' | 'mugallym'>('all');
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  useModalBehavior(Boolean(previewImage), () => setPreviewImage(null));

  // Load notifications from SQLite backend and listen for updates
  const refreshNotifications = async () => {
    const list = await getNotifications();
    setNotifications(list);
  };

  useEffect(() => {
    void refreshNotifications();

    const handleUpdate = () => {
      void refreshNotifications();
    };

    window.addEventListener('goreldeli-notifications-updated', handleUpdate);
    return () => {
      window.removeEventListener('goreldeli-notifications-updated', handleUpdate);
    };
  }, []);

  // Close when clicked outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  // Filtered notifications
  const filteredNotifications = notifications.filter((n) => {
    if (activeFilter === 'unread') return !n.isRead;
    if (activeFilter === 'talyp') return n.targetRole === 'talyp' || n.targetRole === 'all';
    if (activeFilter === 'mugallym') return n.targetRole === 'mugallym' || n.targetRole === 'all';
    return true;
  });

  // Relative time formatter
  const formatTimeAgo = (dateStr: string) => {
    try {
      const now = Date.now();
      const past = new Date(dateStr).getTime();
      const diffMs = now - past;
      const diffMins = Math.floor(diffMs / (1000 * 60));
      const diffHours = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHours / 24);

      if (diffMins < 1) return 'Ýaňyja';
      if (diffMins < 60) return `${diffMins} minut öň`;
      if (diffHours < 24) return `${diffHours} sagat öň`;
      if (diffDays === 1) return 'Düýn';
      return `${diffDays} gün öň`;
    } catch {
      return dateStr.split('T')[0];
    }
  };

  const getNotifIcon = (type: string) => {
    switch (type) {
      case 'competition_added':
        return <Trophy className="w-4 h-4 text-emerald-600" />;
      case 'award_ceremony':
        return <Award className="w-4 h-4 text-amber-500" />;
      case 'ranking_update':
        return <Sparkles className="w-4 h-4 text-sky-500" />;
      case 'announcement':
        return <Megaphone className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />;
      default:
        return <Bell className="w-4 h-4 text-emerald-600" />;
    }
  };

  return (
    <div className={`relative ${className}`} ref={panelRef}>
      {/* Trigger Bell Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl transition-all focus:outline-none cursor-pointer"
        title="Bildirişler Merkezi"
        aria-label="Bildirişler"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-rose-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-md animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div
          className="absolute right-0 mt-2 w-80 sm:w-96 max-w-[95vw] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col z-[1000] animate-fade-in"
          style={{ maxHeight: '82vh' }}
        >
          {/* Header */}
          <div className="p-4 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between bg-neutral-50/70 dark:bg-neutral-900/90">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-neutral-900 dark:text-neutral-100 font-display">
                  Bildirişler Merkezi
                </h4>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Talyplar we mugallymlar üçin habarnamalar
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  onClick={() => void markAllNotificationsAsRead()}
                  className="p-1.5 text-neutral-500 hover:text-emerald-600 dark:hover:text-emerald-400 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors text-xs font-semibold cursor-pointer"
                  title="Hemmesini okalan diýip belle"
                >
                  <CheckCheck className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="px-4 py-2 border-b border-neutral-100 dark:border-neutral-800 flex items-center gap-1.5 overflow-x-auto text-[11px] scrollbar-none bg-neutral-50/40 dark:bg-neutral-900/50">
            <button
              onClick={() => setActiveFilter('all')}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-colors shrink-0 ${
                activeFilter === 'all'
                  ? 'bg-emerald-600 text-white'
                  : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
            >
              Ählisi ({notifications.length})
            </button>
            <button
              onClick={() => setActiveFilter('unread')}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-colors shrink-0 ${
                activeFilter === 'unread'
                  ? 'bg-emerald-600 text-white'
                  : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
            >
              Okalmadyk ({unreadCount})
            </button>
            <button
              onClick={() => setActiveFilter('talyp')}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-colors shrink-0 ${
                activeFilter === 'talyp'
                  ? 'bg-emerald-600 text-white'
                  : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
            >
              Talyplar
            </button>
            <button
              onClick={() => setActiveFilter('mugallym')}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-colors shrink-0 ${
                activeFilter === 'mugallym'
                  ? 'bg-emerald-600 text-white'
                  : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
            >
              Mugallymlar
            </button>
          </div>

          {/* Notifications List */}
          <div className="overflow-y-auto divide-y divide-neutral-100 dark:divide-neutral-800 max-h-[55vh]">
            {filteredNotifications.length === 0 ? (
              <div className="py-10 px-4 text-center text-xs text-neutral-400 space-y-1">
                <Bell className="w-6 h-6 mx-auto text-neutral-300 dark:text-neutral-700 opacity-70 mb-2" />
                <p className="font-semibold text-neutral-600 dark:text-neutral-300">
                  Täze bildiriş ýok
                </p>
                <p className="text-[11px] text-neutral-400">
                  Täze bäsleşikler goşulanda bu ýerde awtomatiki habarnamalar peýda bolar.
                </p>
              </div>
            ) : (
              filteredNotifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-3.5 transition-colors flex items-start gap-3 ${
                    !n.isRead
                      ? 'bg-emerald-50/40 dark:bg-emerald-950/20'
                      : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/40'
                  }`}
                >
                  {/* Icon */}
                  <div className="w-8 h-8 rounded-lg bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center shrink-0 mt-0.5">
                    {getNotifIcon(n.type)}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h5 className="font-bold text-xs text-neutral-900 dark:text-neutral-100 line-clamp-1">
                        {n.title}
                      </h5>
                      {!n.isRead && (
                        <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                      )}
                    </div>

                    <p className="text-[11px] text-neutral-600 dark:text-neutral-300 leading-relaxed line-clamp-3">
                      {n.message}
                    </p>

                    {/* Notification Attached Image */}
                    {n.imageUrl && (
                      <div className="mt-1.5 rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-800">
                        <img
                          src={n.imageUrl}
                          alt={n.title}
                          className="w-full h-24 object-cover cursor-pointer hover:scale-105 transition-transform"
                          onClick={() => setPreviewImage(n.imageUrl!)}
                        />
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[10px] text-neutral-400">
                      <span>{formatTimeAgo(n.createdAt)}</span>

                      <div className="flex items-center gap-2">
                        {n.competitionId && onSelectCompetitionId && (
                          <button
                            onClick={() => {
                              void markNotificationAsRead(n.id);
                              onSelectCompetitionId(n.competitionId!);
                              setIsOpen(false);
                            }}
                            className="font-bold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <span>Bäsleşigi gör</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </button>
                        )}

                        {!n.isRead ? (
                          <button
                            onClick={() => void markNotificationAsRead(n.id)}
                            className="text-neutral-400 hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer"
                            title="Okalan diýip belle"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                        ) : null}

                        {isAdminAuthenticated && (
                          <button
                            onClick={() => void deleteNotification(n.id)}
                            className="text-neutral-400 hover:text-rose-600 cursor-pointer"
                            title="Aýyrmak"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="p-2.5 bg-neutral-50 dark:bg-neutral-900 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-[11px] text-neutral-400">
              <span>Jemi: {notifications.length} habarnama</span>
              <button
                onClick={() => void markAllNotificationsAsRead()}
                className="text-emerald-700 dark:text-emerald-400 hover:underline font-semibold cursor-pointer"
              >
                Ählisini okalan diýip belle
              </button>
            </div>
          )}
        </div>
      )}

      {/* Image Preview Modal */}
      {previewImage && (
        <ModalPortal>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Bildiriş suraty"
            className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-fade-in"
            onClick={() => setPreviewImage(null)}
          >
            <div
              className="relative max-w-2xl w-full bg-white dark:bg-neutral-900 rounded-2xl overflow-hidden shadow-2xl p-2"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                aria-label="Penjire ýapmak"
                className="absolute top-4 right-4 z-10 p-2 rounded-full bg-black/70 hover:bg-black text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <img
                src={previewImage}
                alt="Bildiriş suraty"
                className="w-full max-h-[80vh] object-contain rounded-xl"
              />
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
};
