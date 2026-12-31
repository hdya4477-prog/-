import { useEffect, useRef, useState } from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { AlertTriangle, Bell, CheckCheck, X } from 'lucide-react';
import { db } from '../firebase';
import { useBackClose } from '../hooks/useBackClose';
import type { AppTab } from '../types';

export interface AppNotification {
  id: string;
  studentId: string;
  studentName: string;
  examId: string;
  examTitle: string;
  score: number;
  totalPoints: number;
  percentage: number;
  type: 'low_score';
  message: string;
  readByAdmin: boolean;
  readByGuardian: boolean;
  createdAtIso: string;
}

interface NotificationsBellProps {
  userId: string;
  isAdmin: boolean;
  onNavigate: (tab: AppTab) => void;
  onNewAlertToast: (message: string) => void;
}

function toIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function formatArabicTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('ar-IQ', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function NotificationsBell({
  userId,
  isAdmin,
  onNavigate,
  onNewAlertToast,
}: NotificationsBellProps) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    return window.Notification.permission;
  });

  const initializedRef = useRef(false);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const toastRef = useRef(onNewAlertToast);
  toastRef.current = onNewAlertToast;

  useBackClose('notifications-panel', open, () => setOpen(false));

  useEffect(() => {
    initializedRef.current = false;
    seenIdsRef.current = new Set();

    const q = isAdmin
      ? query(
          collection(db, 'notifications'),
          orderBy('createdAt', 'desc'),
          limit(50),
        )
      : query(
          collection(db, 'notifications'),
          where('studentId', '==', userId),
          limit(50),
        );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const mapped: AppNotification[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              studentId: String(data.studentId ?? ''),
              studentName: String(data.studentName ?? 'طالب'),
              examId: String(data.examId ?? ''),
              examTitle: String(data.examTitle ?? ''),
              score: Number(data.score ?? 0),
              totalPoints: Number(data.totalPoints ?? 100),
              percentage: Number(data.percentage ?? 0),
              type: 'low_score' as const,
              message: String(data.message ?? ''),
              readByAdmin: Boolean(data.readByAdmin),
              readByGuardian: Boolean(data.readByGuardian),
              createdAtIso: toIso(data.createdAt),
            };
          })
          .sort(
            (a, b) =>
              new Date(b.createdAtIso).getTime() - new Date(a.createdAtIso).getTime(),
          );

        // Alert live only for brand-new unread notifications arriving after initial load
        if (initializedRef.current) {
          for (const n of mapped) {
            const isRead = isAdmin ? n.readByAdmin : n.readByGuardian;
            if (!isRead && !seenIdsRef.current.has(n.id)) {
              toastRef.current(n.message);
              if (
                typeof window !== 'undefined' &&
                'Notification' in window &&
                window.Notification.permission === 'granted'
              ) {
                try {
                  new window.Notification('تنبيه درجة أقل من 80%', {
                    body: n.message,
                  });
                } catch {
                  // ignore browser notification restrictions
                }
              }
            }
          }
        } else {
          initializedRef.current = true;
        }

        const nextSeen = new Set<string>();
        for (const n of mapped) nextSeen.add(n.id);
        seenIdsRef.current = nextSeen;
        setItems(mapped);
      },
      (err) => {
        console.warn('Notifications subscription warning:', err);
      },
    );

    return unsub;
  }, [userId, isAdmin]);

  const unreadCount = items.reduce(
    (acc, n) => acc + ((isAdmin ? n.readByAdmin : n.readByGuardian) ? 0 : 1),
    0,
  );

  const markAsRead = async (n: AppNotification) => {
    const isRead = isAdmin ? n.readByAdmin : n.readByGuardian;
    if (isRead) return;
    try {
      await updateDoc(
        doc(db, 'notifications', n.id),
        isAdmin ? { readByAdmin: true } : { readByGuardian: true },
      );
    } catch {
      // ignore transient error
    }
  };

  const markAllRead = async () => {
    const unread = items.filter((n) => !(isAdmin ? n.readByAdmin : n.readByGuardian));
    await Promise.all(unread.map((n) => markAsRead(n)));
  };

  const requestDeviceNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const result = await window.Notification.requestPermission();
      setPermission(result);
    } catch {
      // ignore permission errors
    }
  };

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="الإشعارات"
        className="relative h-9 w-9 rounded-lg bg-white/80 dark:bg-[#0B0E23]/80 border border-[#C7D2FE] dark:border-[#4338CA] text-[#312E81] dark:text-[#E0E7FF] hover:bg-white dark:hover:bg-[#1E1B4B] flex items-center justify-center transition-colors cursor-pointer"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -left-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold font-mono-nums flex items-center justify-center shadow-sm">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="قائمة الإشعارات"
          className="fixed sm:absolute left-4 right-4 sm:right-auto sm:left-0 top-16 sm:top-auto sm:mt-2 sm:w-96 max-h-[75vh] flex flex-col rounded-2xl bg-white dark:bg-[#131736] border border-[#C7D2FE] dark:border-[#312E81] shadow-2xl z-50 overflow-hidden"
        >
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[#EEF2FF] dark:border-[#272B57] shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="h-4 w-4 text-rose-500 shrink-0" />
              <h3 className="font-display text-sm font-bold text-[#1E1B4B] dark:text-white truncate">
                إشعارات الدرجات (&lt; 80%)
              </h3>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => void markAllRead()}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-[#4338CA] dark:text-[#A5B4FC] hover:bg-[#EEF2FF] dark:hover:bg-[#1E1B4B] cursor-pointer"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  <span>قراءة الكل</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="إغلاق"
                className="h-7 w-7 rounded-lg text-[#64748B] hover:bg-[#EEF2FF] dark:hover:bg-[#1E1B4B] flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {permission === 'default' && (
            <div className="px-4 py-2.5 bg-[#EEF2FF] dark:bg-[#1E1B4B]/70 border-b border-[#C7D2FE] dark:border-[#312E81] flex items-center justify-between gap-2 shrink-0">
              <p className="text-[11px] text-[#312E81] dark:text-[#C7D2FE]">
                فعّل إشعارات الجهاز لتصلك التنبيهات فوراً.
              </p>
              <button
                type="button"
                onClick={() => void requestDeviceNotifications()}
                className="rounded-lg bg-[#4338CA] text-white px-2.5 py-1 text-[11px] font-semibold hover:bg-[#3730A3] shrink-0 cursor-pointer"
              >
                تفعيل
              </button>
            </div>
          )}

          <div className="flex-1 overflow-y-auto divide-y divide-[#EEF2FF] dark:divide-[#272B57]">
            {items.length === 0 ? (
              <div className="p-8 text-center space-y-1">
                <Bell className="h-8 w-8 mx-auto text-[#94A3B8]" />
                <p className="text-xs font-semibold text-[#1E1B4B] dark:text-white">
                  لا توجد تنبيهات حالياً
                </p>
                <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                  عندما تقل درجة أي طالب عن 80% سيظهر التنبيه هنا فوراً.
                </p>
              </div>
            ) : (
              items.map((n) => {
                const isRead = isAdmin ? n.readByAdmin : n.readByGuardian;
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      void markAsRead(n);
                      setOpen(false);
                      onNavigate('level');
                    }}
                    className={`w-full text-right p-3.5 transition-colors hover:bg-[#F5F7FF] dark:hover:bg-[#1E1B4B]/50 flex items-start gap-3 cursor-pointer ${
                      isRead ? 'opacity-75' : 'bg-rose-50/60 dark:bg-rose-950/20'
                    }`}
                  >
                    <div
                      className={`mt-1 h-2.5 w-2.5 rounded-full shrink-0 ${
                        isRead ? 'bg-slate-300 dark:bg-slate-600' : 'bg-rose-500'
                      }`}
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-rose-700 dark:text-rose-400">
                          {n.studentName}
                        </span>
                        <span className="font-mono-nums font-bold text-rose-600 dark:text-rose-400">
                          {n.percentage}%
                        </span>
                      </div>
                      <p className="text-xs text-[#1E1B4B] dark:text-slate-100 leading-relaxed">
                        {n.message}
                      </p>
                      <p className="text-[10px] text-[#64748B] dark:text-slate-400">
                        {formatArabicTime(n.createdAtIso)}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
