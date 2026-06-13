import { getStorage, setStorage, getTodayKey } from './storage';
import {
  ALL_LESSONS,
  getLessonById,
  getLessonsByDifficulty,
  LessonDifficulty,
} from '../data/lessons';
import {
  DEFAULT_LEARNING_PROGRESS,
  LearningProgress,
  LessonCompletionPayload,
  LessonCompletionResult,
  LessonProgressEntry,
} from '../types/learning';

export type {
  LearningProgress,
  LessonCompletionPayload,
  LessonCompletionResult,
  LessonProgressEntry,
} from '../types/learning';

export { DEFAULT_LEARNING_PROGRESS } from '../types/learning';

const savedLessonKeys = new Set<string>();

function lessonDedupKey(payload: LessonCompletionPayload): string {
  return `${payload.lessonId}-${payload.progress}-${payload.completed}-${payload.wpm}`;
}

export function getLevelFromXp(xp: number): number {
  return Math.floor(xp / 500) + 1;
}

export function getXpForLevel(level: number): number {
  return Math.max(0, (level - 1) * 500);
}

export function getXpProgress(xp: number): {
  level: number;
  current: number;
  needed: number;
  percent: number;
  nextReward: string;
} {
  const level = getLevelFromXp(xp);
  const currentLevelXp = getXpForLevel(level);
  const nextLevelXp = getXpForLevel(level + 1);
  const current = xp - currentLevelXp;
  const needed = nextLevelXp - currentLevelXp;
  const percent = needed > 0 ? Math.round((current / needed) * 100) : 100;

  const rewards: Record<number, string> = {
    2: 'Intermediate badge unlock',
    3: 'Speed challenge boost',
    4: 'Certificate frame upgrade',
    5: 'Master streak bonus',
  };

  return {
    level,
    current,
    needed,
    percent,
    nextReward: rewards[level + 1] ?? `Level ${level + 1} title`,
  };
}

export async function getLearningProgress(): Promise<LearningProgress> {
  const data = await getStorage('learningProgress');
  return { ...DEFAULT_LEARNING_PROGRESS, ...data };
}

export async function saveLearningProgress(progress: LearningProgress): Promise<void> {
  const level = getLevelFromXp(progress.xp);
  await setStorage('learningProgress', { ...progress, level });
}

export function isTrackComplete(
  progress: LearningProgress,
  difficulty: LessonDifficulty
): boolean {
  const lessons = getLessonsByDifficulty(difficulty);
  return lessons.every((l) => progress.completedLessons.includes(l.id));
}

export function getTrackAverageAccuracy(
  progress: LearningProgress,
  difficulty: LessonDifficulty
): number {
  const lessons = getLessonsByDifficulty(difficulty);
  const entries = lessons
    .map((l) => progress.lessonProgress[l.id])
    .filter((e): e is LessonProgressEntry => !!e && e.completed);

  if (entries.length === 0) return 0;
  return Math.round(
    entries.reduce((sum, e) => sum + e.bestAccuracy, 0) / entries.length
  );
}

export function getOverallBestWPM(progress: LearningProgress): number {
  return Object.values(progress.lessonProgress).reduce(
    (max, e) => Math.max(max, e.bestWPM ?? 0),
    0
  );
}

export function getLessonProgressPercent(
  progress: LearningProgress,
  lessonId: string
): number {
  return progress.lessonProgress[lessonId]?.progress ?? 0;
}

export function isLessonCompleted(progress: LearningProgress, lessonId: string): boolean {
  return progress.completedLessons.includes(lessonId);
}

export function getCompletedCount(progress: LearningProgress): number {
  return progress.completedLessons.length;
}

function computeBonusXp(wpm: number, accuracy: number): number {
  let bonus = 0;
  if (accuracy >= 98) bonus += 50;
  else if (accuracy >= 95) bonus += 25;
  if (wpm >= 60) bonus += 50;
  else if (wpm >= 40) bonus += 25;
  return bonus;
}

function updateLearningStreak(progress: LearningProgress): LearningProgress {
  const today = getTodayKey();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = getTodayKey(yesterday);

  let streak = progress.learningStreak;
  if (progress.lastLearningDate === yesterdayStr) {
    streak += 1;
  } else if (progress.lastLearningDate !== today) {
    streak = 1;
  }

  return { ...progress, learningStreak: streak, lastLearningDate: today };
}

export async function recordLessonCompletion(
  payload: LessonCompletionPayload
): Promise<LessonCompletionResult> {
  const progress = await getLearningProgress();
  const lesson = getLessonById(payload.lessonId);
  if (!lesson) {
    return { xpEarned: 0, leveledUp: false, newLevel: progress.level, lessonCompleted: false };
  }

  const prevLevel = getLevelFromXp(progress.xp);
  const existing = progress.lessonProgress[payload.lessonId] ?? {
    progress: 0,
    completed: false,
    bestWPM: 0,
    bestAccuracy: 0,
  };

  const newProgress = Math.max(existing.progress, payload.progress);
  const newlyCompleted = payload.completed && !existing.completed;
  const updatedEntry: LessonProgressEntry = {
    progress: newProgress,
    completed: existing.completed || payload.completed,
    bestWPM: Math.max(existing.bestWPM, payload.wpm),
    bestAccuracy: Math.max(existing.bestAccuracy, payload.accuracy),
    completedAt: payload.completed
      ? existing.completedAt ?? new Date().toISOString()
      : existing.completedAt,
  };

  let xpEarned = 0;
  if (newlyCompleted) {
    xpEarned += lesson.xpReward;
    xpEarned += computeBonusXp(payload.wpm, payload.accuracy);
    xpEarned += 50;
  } else if (payload.progress > existing.progress) {
    xpEarned += 10;
  }

  const completedLessons = existing.completed
    ? progress.completedLessons
    : payload.completed
      ? [...new Set([...progress.completedLessons, payload.lessonId])]
      : progress.completedLessons;

  let updated: LearningProgress = {
    ...progress,
    hasStartedLearning: true,
    currentLessonId: payload.completed
      ? (ALL_LESSONS.find((l) => !completedLessons.includes(l.id))?.id ?? payload.lessonId)
      : payload.lessonId,
    completedLessons,
    lessonProgress: {
      ...progress.lessonProgress,
      [payload.lessonId]: updatedEntry,
    },
    xp: progress.xp + xpEarned,
  };

  updated = updateLearningStreak(updated);
  updated.level = getLevelFromXp(updated.xp);

  await saveLearningProgress(updated);

  return {
    xpEarned,
    leveledUp: updated.level > prevLevel,
    newLevel: updated.level,
    lessonCompleted: newlyCompleted,
  };
}

export async function requestRecordLesson(
  payload: LessonCompletionPayload
): Promise<LessonCompletionResult | null> {
  if (!payload.lessonId || payload.progress <= 0) return null;

  const dedupKey = lessonDedupKey(payload);
  if (savedLessonKeys.has(dedupKey)) return null;

  try {
    const response = await chrome.runtime.sendMessage({
      type: 'RECORD_LESSON',
      payload,
    });
    if (response?.success) {
      savedLessonKeys.add(dedupKey);
      return response.result as LessonCompletionResult;
    }
  } catch {
    // Fall through to direct save
  }

  const result = await recordLessonCompletion(payload);
  savedLessonKeys.add(dedupKey);
  return result;
}

export async function startLearningCourse(): Promise<LearningProgress> {
  const progress = await getLearningProgress();
  const firstIncomplete =
    ALL_LESSONS.find((l) => !progress.completedLessons.includes(l.id)) ?? ALL_LESSONS[0];

  const updated: LearningProgress = {
    ...progress,
    hasStartedLearning: true,
    currentLessonId: firstIncomplete.id,
  };

  await saveLearningProgress(updated);
  return updated;
}

export async function setCurrentLesson(lessonId: string): Promise<void> {
  const progress = await getLearningProgress();
  await saveLearningProgress({
    ...progress,
    hasStartedLearning: true,
    currentLessonId: lessonId,
  });
}

export async function setUserName(name: string): Promise<void> {
  const progress = await getLearningProgress();
  await saveLearningProgress({ ...progress, userName: name.trim() || 'Typist' });
}

function sessionMetrics(session: {
  correctChars: number;
  currentIndex: number;
  startTime: number | null;
  endTime: number | null;
  text: string;
}): { wpm: number; accuracy: number; progress: number; completed: boolean } {
  const endTime = session.endTime ?? Date.now();
  const elapsed = session.startTime
    ? Math.max((endTime - session.startTime) / 1000, 1)
    : 1;
  const wpm = Math.round((session.correctChars / 5) / (elapsed / 60));
  const accuracy = Math.round(
    (session.correctChars / Math.max(session.currentIndex, 1)) * 100
  );
  const progress =
    session.text.length > 0
      ? Math.round((session.currentIndex / session.text.length) * 100)
      : 0;
  const completed = session.currentIndex >= session.text.length;

  return { wpm, accuracy, progress, completed };
}

export function buildLessonPayloadFromSession(session: {
  lessonId: string | null;
  correctChars: number;
  currentIndex: number;
  startTime: number | null;
  endTime: number | null;
  text: string;
}): LessonCompletionPayload | null {
  if (!session.lessonId || session.currentIndex === 0 || !session.startTime) return null;
  const metrics = sessionMetrics(session);
  return {
    lessonId: session.lessonId,
    ...metrics,
  };
}
