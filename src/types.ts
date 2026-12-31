export type AppTab =
  | 'hub'
  | 'login'
  | 'codes'
  | 'ministerial'
  | 'topics'
  | 'types'
  | 'exams'
  | 'paperExams'
  | 'level'
  | 'lectures'
  | 'diagrams'
  | 'chat'
  | 'database';

export const ADMIN_EMAILS: readonly string[] = [
  'mohammed.29626@gmail.com',
  'hdya4477@gmail.com',
  'karamhaq033@gmail.com',
];

const ADMIN_DISPLAY_NAMES: Readonly<Record<string, string>> = {
  'karamhaq033@gmail.com': 'أستاذ علي غالب',
};

export function isAllowedAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return ADMIN_EMAILS.some((allowed) => allowed.toLowerCase() === normalized);
}

export function getAdminDisplayName(email?: string | null): string | null {
  if (!email) return null;
  const normalized = email.trim().toLowerCase();
  return ADMIN_DISPLAY_NAMES[normalized] ?? null;
}

export const FIELD_LIMITS = {
  ID_MAX: 128,
  ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
  DISPLAY_NAME_MAX: 100,
  FULL_NAME_MAX: 120,
  PHONE_MAX: 24,
  GUARDIAN_NAME_MAX: 120,
  SCHOOL_NAME_MAX: 120,
  EMAIL_MAX: 160,
  NOTE_MAX: 1000,
  CODE_LABEL_MAX: 120,
  CODE_NOTE_MAX: 300,
  EXAM_TITLE_MAX: 160,
  CHAT_MESSAGE_MAX: 1200,
  CHAT_PREVIEW_MAX: 300,
  LECTURE_TITLE_MAX: 160,
  LECTURE_CHAPTER_MAX: 120,
  LECTURE_TOPIC_MAX: 120,
  LECTURE_PAGE_MAX: 60,
  LECTURE_SUMMARY_MAX: 3000,
  LECTURE_TIP_MAX: 600,
  LECTURE_VIDEO_MAX: 500,
  LECTURE_POINTS_MAX: 20,
  EXAM_CHAPTER_MAX: 120,
  EXAM_DESC_MAX: 600,
  EXAM_QUESTION_MAX: 600,
  EXAM_OPTION_MAX: 240,
  EXAM_EXPLANATION_MAX: 600,
  EXAM_SOURCE_MAX: 120,
  PAPER_QUESTIONS_MAX: 4000,
  PAPER_MODEL_ANSWER_MAX: 5000,
  PAPER_INSTRUCTIONS_MAX: 600,
  PAPER_FEEDBACK_MAX: 2000,
  PAPER_STRENGTHS_MAX: 1000,
  PAPER_NOTE_MAX: 600,
  PAPER_FILENAME_MAX: 160,
} as const;

export type MinisterialQuestionType =
  | 'تعريف'
  | 'علل'
  | 'فراغات'
  | 'اختيارات'
  | 'مقارنة'
  | 'موقع وأهمية'
  | 'تركيب كيميائي'
  | 'حدد المسؤول'
  | 'مثل لما يأتي'
  | 'رسم'
  | 'شرح وتعداد';

export interface ComparisonTable {
  headers: string[];
  rows: string[][];
}

export interface MinisterialQuestion {
  id: string;
  pageNumber: number; // printed page (3..22)
  pdfPage: number; // PDF page (1..20)
  section: string;
  type: MinisterialQuestionType;
  question: string;
  answer: string;
  table?: ComparisonTable;
  years: string;
  note?: string;
}

export interface BioLesson {
  id: string;
  chapterNumber: number;
  chapterTitle: string;
  topic: string;
  title: string;
  pageRange: string;
  summary: string;
  keyPoints: string[];
  ministerialTip: string;
  videoUrl: string;
  createdAtIso: string;
}

export interface ExamQuestion {
  id: string;
  text: string;
  options: string[];
  correctIndex: number;
  points: number;
  explanation: string;
  source: string;
}

export interface BioExam {
  id: string;
  title: string;
  chapterLabel: string;
  durationMinutes: number;
  totalPoints: number;
  examType: 'يومي' | 'فصلي' | 'وزاري شامل';
  description: string;
  questions: ExamQuestion[];
}

export interface PaperExamRecord {
  id: string;
  title: string;
  chapterLabel: string;
  durationMinutes: number;
  totalPoints: number;
  questionsText: string;
  modelAnswer: string;
  instructions: string;
  authorId: string;
  createdAtIso: string;
}

export interface PaperQuestionGrade {
  questionLabel: string;
  earnedPoints: number;
  maxPoints: number;
  status: 'correct' | 'partial' | 'wrong';
  studentAnswerSummary: string;
  feedback: string;
}

export interface PaperSubmissionRecord {
  id: string;
  examId: string;
  examTitle: string;
  studentId: string;
  studentName: string;
  score: number;
  totalPoints: number;
  percentage: number;
  overallFeedback: string;
  strengths: string;
  improvements: string;
  questionGrades: PaperQuestionGrade[];
  teacherNote: string;
  reviewedByTeacher: boolean;
  imageFileName: string;
  submittedAtIso: string;
}

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  email: string;
  role: 'student';
  fullName?: string;
  phoneNumber?: string;
  guardianName?: string;
  guardianPhone?: string;
  phoneVerified?: boolean;
  schoolName?: string;
  targetAverage?: number;
  activeCode?: string;
  viewerMode?: ViewerMode;
  activeSessionId?: string;
  activeDeviceId?: string;
}

export interface LessonProgressRecord {
  userId: string;
  lessonId: string;
  subjectId: 'biology';
  completed: boolean;
  note: string;
  updatedAtIso: string;
}

export interface ExamAttemptRecord {
  id: string;
  userId: string;
  examId: string;
  subjectId: 'biology';
  examTitle: string;
  score: number;
  totalPoints: number;
  percentage: number;
  correctCount: number;
  totalQuestions: number;
  durationSeconds: number;
  status: 'submitted';
  submittedAtIso: string;
}

export interface ChatThreadRecord {
  studentId: string;
  studentName: string;
  lastMessage: string;
  lastSenderRole: 'student' | 'teacher';
  updatedAtIso: string;
}

export interface ChatMessageRecord {
  id: string;
  studentId: string;
  senderId: string;
  senderName: string;
  senderRole: 'student' | 'teacher';
  text: string;
  createdAtIso: string;
}

export type AccessCodeStatus = 'active' | 'used' | 'revoked';
export type ViewerMode = 'student' | 'guardian';

export interface AccessCodeRecord {
  code: string;
  label: string;
  note: string;
  status: AccessCodeStatus;
  maxUses: number;
  usedCount: number;
  activatedByDevice: string;
  activatedStudentName: string;
  boundUid: string;
  authorId: string;
  expiresAtIso: string | null;
  lastUsedAtIso: string | null;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface AccessCodePrivateRecord {
  code: string;
  studentPhone: string;
  guardianName: string;
  guardianPhone: string;
  authorId: string;
  updatedAtIso: string;
}

export interface StudentCodeSession {
  code: string;
  studentName: string;
  label: string;
  deviceId: string;
  redeemedAtIso: string;
  viewerMode?: ViewerMode;
}

export function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, FIELD_LIMITS.ID_MAX);
}

export function clampText(raw: string, max: number): string {
  return raw.trim().slice(0, max);
}
