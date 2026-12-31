import { useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { Check, MessageSquare, Search, Send, Trash2, Users, X } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  FIELD_LIMITS,
  type ChatMessageRecord,
  type ChatThreadRecord,
} from '../types';
import { getChatCutoffMs, isChatMessageExpired } from '../utils/aiHelpers';

interface TeacherChatViewProps {
  isSignedIn: boolean;
  isAdmin: boolean;
  currentUserId: string | null;
  currentUserName: string;
  onRequireSignIn: () => void;
  onSendMessage: (
    studentId: string,
    studentName: string,
    text: string,
  ) => Promise<void>;
}

interface RosterStudent {
  uid: string;
  name: string;
  phoneNumber: string;
  email: string;
}

interface MergedConversation {
  studentId: string;
  studentName: string;
  phoneNumber: string;
  lastMessage: string;
  hasThread: boolean;
  updatedAtIso: string;
}

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return '';
}

export function TeacherChatView({
  isSignedIn,
  isAdmin,
  currentUserId,
  currentUserName,
  onRequireSignIn,
  onSendMessage,
}: TeacherChatViewProps) {
  const [threads, setThreads] = useState<ChatThreadRecord[]>([]);
  const [roster, setRoster] = useState<RosterStudent[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(
    isAdmin ? null : currentUserId,
  );
  const [messages, setMessages] = useState<ChatMessageRecord[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  // Sync selected thread when student logs in
  useEffect(() => {
    if (!isAdmin) {
      setSelectedStudentId(currentUserId);
    }
  }, [isAdmin, currentUserId]);

  // Admin: load all real registered students so EVERY student has a dedicated chat
  useEffect(() => {
    if (!isSignedIn || !isAdmin) {
      setRoster([]);
      return;
    }
    let cancelled = false;
    const loadRoster = async () => {
      try {
        const snap = await getDocs(query(collection(db, 'users'), limit(100)));
        if (cancelled) return;
        const rows: RosterStudent[] = snap.docs
          .filter((d) => d.id !== currentUserId)
          .map((d) => {
            const data = d.data();
            return {
              uid: d.id,
              name:
                String(data.fullName ?? '').trim() ||
                String(data.displayName ?? '').trim() ||
                String(data.email ?? '').trim() ||
                'طالب مسجل',
              phoneNumber: String(data.phoneNumber ?? ''),
              email: String(data.email ?? ''),
            };
          });
        setRoster(rows);
      } catch (err) {
        console.warn('Could not load student roster for chat:', err);
      }
    };
    void loadRoster();
    return () => {
      cancelled = true;
    };
  }, [isSignedIn, isAdmin, currentUserId]);

  // Admin: listen to real active student threads
  useEffect(() => {
    if (!isSignedIn || !isAdmin) return;
    const path = 'chatThreads';
    const q = query(
      collection(db, path),
      orderBy('updatedAt', 'desc'),
      limit(50),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const rows: ChatThreadRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            studentId: d.id,
            studentName: String(data.studentName ?? 'طالب'),
            lastMessage: String(data.lastMessage ?? ''),
            lastSenderRole:
              data.lastSenderRole === 'teacher' ? 'teacher' : 'student',
            updatedAtIso: tsToIso(data.updatedAt),
          };
        });
        setThreads(rows);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, path);
      },
    );
    return unsub;
  }, [isSignedIn, isAdmin]);

  // Merge active threads + all registered students so teacher can message ANY student
  const conversations: MergedConversation[] = useMemo(() => {
    const map = new Map<string, MergedConversation>();

    for (const t of threads) {
      const expired = isChatMessageExpired(t.updatedAtIso);
      map.set(t.studentId, {
        studentId: t.studentId,
        studentName: t.studentName,
        phoneNumber: '',
        lastMessage: expired ? 'انتهت مدة المحادثة (أكثر من 24 ساعة)' : t.lastMessage,
        hasThread: !expired,
        updatedAtIso: t.updatedAtIso,
      });
    }

    for (const s of roster) {
      const existing = map.get(s.uid);
      if (existing) {
        existing.phoneNumber = s.phoneNumber;
        if (!existing.studentName || existing.studentName === 'طالب') {
          existing.studentName = s.name;
        }
      } else {
        map.set(s.uid, {
          studentId: s.uid,
          studentName: s.name,
          phoneNumber: s.phoneNumber,
          lastMessage: '',
          hasThread: false,
          updatedAtIso: '',
        });
      }
    }

    const list = Array.from(map.values());
    list.sort((a, b) => {
      if (a.hasThread !== b.hasThread) return a.hasThread ? -1 : 1;
      if (a.updatedAtIso || b.updatedAtIso) {
        return (b.updatedAtIso || '').localeCompare(a.updatedAtIso || '');
      }
      return a.studentName.localeCompare(b.studentName, 'ar');
    });
    return list;
  }, [threads, roster]);

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) =>
      `${c.studentName} ${c.phoneNumber}`.toLowerCase().includes(q),
    );
  }, [conversations, searchQuery]);

  // Auto-select first student for admin if none selected
  useEffect(() => {
    if (isAdmin && !selectedStudentId && conversations.length > 0) {
      setSelectedStudentId(conversations[0].studentId);
    }
  }, [isAdmin, selectedStudentId, conversations]);

  // Active thread messages listener (strictly last 24 hours + economical limit)
  useEffect(() => {
    if (!isSignedIn || !selectedStudentId) {
      setMessages([]);
      return;
    }

    const cutoffTs = Timestamp.fromMillis(getChatCutoffMs());
    const messagesRef = collection(db, 'chatThreads', selectedStudentId, 'messages');

    // Best-effort cleanup of expired messages (>24h) that this user is allowed to delete
    let cancelled = false;
    void (async () => {
      try {
        const expiredSnap = await getDocs(
          query(messagesRef, where('createdAt', '<', cutoffTs), limit(50)),
        );
        if (cancelled || expiredSnap.empty) return;
        const deletable = expiredSnap.docs.filter(
          (d) => isAdmin || String(d.data().senderId ?? '') === currentUserId,
        );
        if (deletable.length === 0) return;
        const batch = writeBatch(db);
        for (const d of deletable) {
          batch.delete(d.ref);
        }
        await batch.commit();
      } catch {
        // Non-critical background cleanup
      }
    })();

    const q = query(
      messagesRef,
      where('createdAt', '>=', cutoffTs),
      orderBy('createdAt', 'asc'),
      limit(60),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const rows: ChatMessageRecord[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              studentId: selectedStudentId,
              senderId: String(data.senderId ?? ''),
              senderName: String(data.senderName ?? ''),
              senderRole: (data.senderRole === 'teacher' ? 'teacher' : 'student') as
                | 'teacher'
                | 'student',
              text: String(data.text ?? ''),
              createdAtIso: tsToIso(data.createdAt) || new Date().toISOString(),
            };
          })
          .filter((m) => !isChatMessageExpired(m.createdAtIso));
        setMessages(rows);
      },
      (err) => {
        console.warn('Chat messages listener warning:', err);
      },
    );

    // Drop messages crossing the 24-hour window while tab stays open (zero Firestore reads)
    const pruneTimer = window.setInterval(() => {
      setMessages((prev) => {
        const next = prev.filter((m) => !isChatMessageExpired(m.createdAtIso));
        return next.length === prev.length ? prev : next;
      });
    }, 60_000);

    return () => {
      cancelled = true;
      window.clearInterval(pruneTimer);
      unsub();
    };
  }, [isSignedIn, selectedStudentId, isAdmin, currentUserId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.studentId === selectedStudentId) ?? null,
    [conversations, selectedStudentId],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = draft.trim();
    if (!clean || !selectedStudentId) return;
    setSendError('');
    setSending(true);
    try {
      const studentName = isAdmin
        ? activeConversation?.studentName ?? 'طالب'
        : currentUserName;
      await onSendMessage(
        selectedStudentId,
        studentName,
        clean.slice(0, FIELD_LIMITS.CHAT_MESSAGE_MAX),
      );
      setDraft('');
    } catch {
      setSendError('تعذر إرسال الرسالة. تأكد من اتصالك بالإنترنت.');
    } finally {
      setSending(false);
    }
  };

  const handleDeleteMessage = async (msg: ChatMessageRecord) => {
    if (!selectedStudentId) return;
    setSendError('');
    setDeletingId(msg.id);
    const path = `chatThreads/${selectedStudentId}/messages/${msg.id}`;
    try {
      await deleteDoc(doc(db, 'chatThreads', selectedStudentId, 'messages', msg.id));

      // Keep the thread preview honest if the latest message was deleted
      const latestMsg = messages[messages.length - 1];
      if (latestMsg && latestMsg.id === msg.id) {
        const prev = messages.length >= 2 ? messages[messages.length - 2] : null;
        const canUpdatePreview =
          isAdmin || (prev?.senderRole === 'student' && msg.senderId === currentUserId);
        if (canUpdatePreview) {
          try {
            await updateDoc(doc(db, 'chatThreads', selectedStudentId), {
              lastMessage: prev
                ? prev.text.slice(0, FIELD_LIMITS.CHAT_PREVIEW_MAX)
                : 'تم حذف الرسالة',
              lastSenderRole: isAdmin ? 'teacher' : 'student',
              updatedAt: serverTimestamp(),
            });
          } catch {
            // Non-critical preview sync
          }
        }
      }

      setConfirmDeleteId(null);
    } catch (err) {
      setSendError('تعذر حذف الرسالة.');
      handleFirestoreError(err, OperationType.DELETE, path);
    } finally {
      setDeletingId(null);
    }
  };

  if (!isSignedIn) {
    return (
      <div className="max-w-xl mx-auto bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-2xl p-8 md:p-10 text-center space-y-5">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEF2FF] dark:bg-[#1E1B4B] text-[#4338CA] dark:text-[#A5B4FC]">
          <MessageSquare className="h-6 w-6" />
        </div>
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-bold text-[#1E1B4B] dark:text-white">
            دردشة المدرس المباشرة
          </h1>
          <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
            محادثة خاصة مستقلة لكل طالب مع الأستاذ علي غالب لطرح استفساراتك في مادة الأحياء. يرجى تسجيل الدخول للبدء.
          </p>
        </div>
        <button
          type="button"
          onClick={onRequireSignIn}
          className="rounded-lg bg-[#4338CA] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#3730A3] transition-colors cursor-pointer"
        >
          تسجيل الدخول لبدء المحادثة
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-bold text-[#1E1B4B] dark:text-white">
          دردشة المدرس
        </h1>
        <p className="text-sm text-[#475569] dark:text-slate-300 mt-1">
          {isAdmin
            ? 'محادثة خاصة مستقلة لكل طالب — تُحذف الرسائل تلقائياً بعد 24 ساعة لتوفير مساحة قاعدة البيانات.'
            : 'تواصل خاص ومباشر مع الأستاذ علي غالب — تُحذف الرسائل تلقائياً بعد 24 ساعة لتوفير مساحة قاعدة البيانات.'}
        </p>
      </div>

      <div
        className={`grid grid-cols-1 ${
          isAdmin ? 'lg:grid-cols-12' : ''
        } gap-6 items-stretch`}
      >
        {/* Admin Sidebar: Dedicated chat entry for EVERY registered student */}
        {isAdmin && (
          <aside className="lg:col-span-4 bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-2xl overflow-hidden flex flex-col max-h-[640px]">
            <div className="px-4 py-3.5 bg-[#F5F7FF] dark:bg-[#0B0E23] border-b border-[#E0E7FF] dark:border-[#272B57] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#312E81] dark:text-[#C7D2FE]">
                  <Users className="h-3.5 w-3.5" />
                  محادثات الطلاب ({conversations.length})
                </span>
              </div>
              <div className="relative">
                <Search className="pointer-events-none h-3.5 w-3.5 text-[#64748B] absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث باسم الطالب أو رقمه..."
                  className="w-full rounded-lg border border-[#C7D2FE] dark:border-[#312E81] bg-white dark:bg-[#131736] pr-8 pl-3 py-1.5 text-xs text-[#1E1B4B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/30"
                />
              </div>
            </div>

            {filteredConversations.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#64748B] dark:text-slate-400">
                {conversations.length === 0
                  ? 'لا يوجد طلاب مسجلون بعد.'
                  : 'لا توجد نتائج مطابقة للبحث.'}
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto divide-y divide-[#E0E7FF] dark:divide-[#272B57]">
                {filteredConversations.map((c) => {
                  const active = selectedStudentId === c.studentId;
                  return (
                    <button
                      key={c.studentId}
                      type="button"
                      onClick={() => {
                        setSelectedStudentId(c.studentId);
                        setConfirmDeleteId(null);
                      }}
                      className={`w-full text-right p-4 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#EEF2FF] dark:bg-[#1E1B4B]'
                          : 'hover:bg-[#F8FAFF] dark:hover:bg-[#1A1F4A]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-[#1E1B4B] dark:text-white truncate">
                          {c.studentName}
                        </p>
                        {!c.hasThread && (
                          <span className="rounded-md bg-[#EEF2FF] dark:bg-[#312E81] px-1.5 py-0.5 text-[10px] font-medium text-[#4338CA] dark:text-[#C7D2FE] shrink-0">
                            جديد
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#64748B] dark:text-slate-400 truncate mt-1">
                        {c.hasThread
                          ? c.lastMessage || 'محادثة مفتوحة'
                          : 'اضغط لبدء محادثة خاصة مع الطالب'}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </aside>
        )}

        {/* Chat Conversation Stage */}
        <section
          className={`${
            isAdmin ? 'lg:col-span-8' : 'max-w-3xl w-full mx-auto'
          } bg-white dark:bg-[#131736] border border-[#E0E7FF] dark:border-[#272B57] rounded-2xl flex flex-col min-h-[460px] max-h-[640px] overflow-hidden`}
        >
          <div className="px-5 py-3.5 bg-[#F5F7FF] dark:bg-[#0B0E23] border-b border-[#E0E7FF] dark:border-[#272B57] flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#1E1B4B] dark:text-white truncate">
                {isAdmin
                  ? activeConversation?.studentName ?? 'اختر طالباً لبدء المحادثة'
                  : 'الأستاذ علي غالب — الأحياء'}
              </p>
              {isAdmin && activeConversation?.phoneNumber && (
                <p
                  className="text-[11px] font-mono-nums text-[#64748B] dark:text-slate-400 text-right"
                  dir="ltr"
                >
                  {activeConversation.phoneNumber}
                </p>
              )}
            </div>
            <span className="text-[11px] font-medium text-[#64748B] dark:text-slate-400 shrink-0">
              تُحفظ 24 ساعة فقط
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-3.5">
            {messages.length === 0 ? (
              <div className="h-full flex items-center justify-center text-center text-sm text-[#64748B] dark:text-slate-400 py-12">
                {isAdmin && !selectedStudentId
                  ? 'اختر طالباً من القائمة لبدء محادثة خاصة معه.'
                  : isAdmin
                    ? `لا توجد رسائل مع ${activeConversation?.studentName ?? 'هذا الطالب'} بعد. اكتب رسالتك الأولى بالأسفل.`
                    : 'لا توجد رسائل بعد. اكتب سؤالك الأول للأستاذ علي غالب بالأسفل.'}
              </div>
            ) : (
              messages.map((msg) => {
                const isMine = msg.senderId === currentUserId;
                const canDelete = isAdmin || isMine;
                const isConfirming = confirmDeleteId === msg.id;
                const isDeleting = deletingId === msg.id;

                return (
                  <div
                    key={msg.id}
                    className={`group flex flex-col ${
                      isMine ? 'items-start' : 'items-end'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1 px-1">
                      <span className="text-[11px] text-[#64748B] dark:text-slate-400">
                        {msg.senderRole === 'teacher'
                          ? 'الأستاذ علي غالب'
                          : msg.senderName}
                      </span>
                      {canDelete && !isConfirming && (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(msg.id)}
                          aria-label="حذف الرسالة"
                          title="حذف الرسالة"
                          className="inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] text-[#94A3B8] hover:text-[#DC2626] dark:hover:text-[#F87171] hover:bg-rose-500/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>حذف</span>
                        </button>
                      )}
                      {isConfirming && (
                        <div className="inline-flex items-center gap-1 rounded-md bg-rose-500/10 px-1.5 py-0.5">
                          <span className="text-[10px] font-medium text-rose-700 dark:text-rose-300">
                            حذف؟
                          </span>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => void handleDeleteMessage(msg).catch(() => {})}
                            aria-label="تأكيد حذف الرسالة"
                            className="rounded p-0.5 text-rose-700 dark:text-rose-300 hover:bg-rose-500/20 disabled:opacity-50 cursor-pointer"
                          >
                            <Check className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => setConfirmDeleteId(null)}
                            aria-label="إلغاء الحذف"
                            className="rounded p-0.5 text-[#64748B] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </div>

                    <div
                      className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                        isMine
                          ? 'bg-[#4338CA] text-white'
                          : 'bg-[#EEF2FF] dark:bg-[#1E1B4B] text-[#1E1B4B] dark:text-[#EEF2FF]'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="border-t border-[#E0E7FF] dark:border-[#272B57] p-4 space-y-2 bg-[#F8FAFF] dark:bg-[#0B0E23]"
          >
            {sendError && (
              <p className="text-xs text-[#DC2626] dark:text-[#F87171]">
                {sendError}
              </p>
            )}
            <div className="flex items-end gap-2">
              <textarea
                rows={2}
                maxLength={FIELD_LIMITS.CHAT_MESSAGE_MAX}
                value={draft}
                disabled={!selectedStudentId || sending}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="اكتب سؤالك أو رسالتك هنا..."
                className="flex-1 resize-none rounded-xl border border-[#C7D2FE] dark:border-[#312E81] bg-white dark:bg-[#131736] px-3.5 py-2.5 text-sm text-[#1E1B4B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6366F1]/30 disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={!selectedStudentId || !draft.trim() || sending}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#4338CA] px-4 py-3 text-sm font-semibold text-white hover:bg-[#3730A3] disabled:opacity-50 transition-colors cursor-pointer shrink-0"
              >
                <Send className="h-4 w-4" />
                إرسال
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
