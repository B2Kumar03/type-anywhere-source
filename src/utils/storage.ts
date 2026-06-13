export interface DailyStats {
  date: string;
  sessions: number;
  wordsTyped: number;
  averageWPM: number;
  bestWPM: number;
  averageAccuracy: number;
  totalTimeSeconds: number;
}

export interface KeyHeatmap {
  [key: string]: number;
}

import { DEFAULT_LEARNING_PROGRESS, LearningProgress } from '../types/learning';

export interface StorageData {
  dailyStats: Record<string, DailyStats>;
  keyHeatmap: KeyHeatmap;
  theme: 'dark' | 'light';
  fabPosition: { x: number; y: number };
  fabVisible: boolean;
  streakDays: number;
  lastActiveDate: string;
  learningProgress: LearningProgress;
  typingSoundEnabled: boolean;
}

const LS_KEY = 'type-anywhere-data';

const DEFAULT_STORAGE: StorageData = {
  dailyStats: {},
  keyHeatmap: {},
  theme: 'light',
  fabPosition: { x: 0, y: 0 },
  fabVisible: true,
  streakDays: 0,
  lastActiveDate: '',
  learningProgress: DEFAULT_LEARNING_PROGRESS,
  typingSoundEnabled: true,
};

function canUseExtensionLocalStorage(): boolean {
  try {
    return window.location.protocol === 'chrome-extension:';
  } catch {
    return false;
  }
}

function readLocalStorage(): StorageData | null {
  if (!canUseExtensionLocalStorage()) return null;
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return null;
    return { ...DEFAULT_STORAGE, ...JSON.parse(raw) } as StorageData;
  } catch {
    return null;
  }
}

function writeLocalStorage(data: StorageData): void {
  if (!canUseExtensionLocalStorage()) return;
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota / private-mode errors
  }
}

function mergeLocalStoragePartial(partial: Partial<StorageData>): void {
  if (!canUseExtensionLocalStorage()) return;
  const current = readLocalStorage() ?? DEFAULT_STORAGE;
  writeLocalStorage({ ...current, ...partial });
}

export async function getStorage<K extends keyof StorageData>(key: K): Promise<StorageData[K]> {
  return new Promise((resolve) => {
    chrome.storage.local.get(key, (result) => {
      const value = (result[key] ?? DEFAULT_STORAGE[key]) as StorageData[K];
      mergeLocalStoragePartial({ [key]: value } as Partial<StorageData>);
      resolve(value);
    });
  });
}

export interface SessionSnapshot {
  correctChars: number;
  currentIndex: number;
  startTime: number;
  endTime: number;
  keyMistakes: Record<string, number>;
}

const savedSessionKeys = new Set<string>();

/** Local calendar date key (YYYY-MM-DD) — avoids UTC timezone mismatches */
export function getTodayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function sessionDedupKey(snapshot: SessionSnapshot): string {
  return `${snapshot.startTime}-${snapshot.endTime}-${snapshot.currentIndex}`;
}

export async function setStorage<K extends keyof StorageData>(key: K, value: StorageData[K]): Promise<void> {
  return new Promise((resolve, reject) => {
    chrome.storage.local.set({ [key]: value }, () => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      mergeLocalStoragePartial({ [key]: value } as Partial<StorageData>);
      resolve();
    });
  });
}

export async function getAllStorage(): Promise<StorageData> {
  return new Promise((resolve) => {
    chrome.storage.local.get(null, (result) => {
      const data = {
        ...DEFAULT_STORAGE,
        ...result,
        learningProgress: {
          ...DEFAULT_LEARNING_PROGRESS,
          ...(result.learningProgress as LearningProgress | undefined),
        },
      } as StorageData;
      writeLocalStorage(data);
      resolve(data);
    });
  });
}

/** Load dashboard data — chrome.storage.local with localStorage fallback */
export async function loadDashboardData(): Promise<StorageData> {
  try {
    return await getAllStorage();
  } catch {
    return readLocalStorage() ?? DEFAULT_STORAGE;
  }
}

export async function recordSession(wpm: number, accuracy: number, words: number, timeSeconds: number): Promise<void> {
  const today = getTodayKey();
  const dailyStats = await getStorage('dailyStats');
  const existing = dailyStats[today] ?? {
    date: today,
    sessions: 0,
    wordsTyped: 0,
    averageWPM: 0,
    bestWPM: 0,
    averageAccuracy: 0,
    totalTimeSeconds: 0,
  };

  const newSessions = existing.sessions + 1;
  const newWordsTyped = existing.wordsTyped + words;
  const newAverageWPM = Math.round((existing.averageWPM * existing.sessions + wpm) / newSessions);
  const newBestWPM = Math.max(existing.bestWPM, wpm);
  const newAverageAccuracy = Math.round((existing.averageAccuracy * existing.sessions + accuracy) / newSessions);
  const newTotalTime = existing.totalTimeSeconds + timeSeconds;

  dailyStats[today] = {
    date: today,
    sessions: newSessions,
    wordsTyped: newWordsTyped,
    averageWPM: newAverageWPM,
    bestWPM: newBestWPM,
    averageAccuracy: newAverageAccuracy,
    totalTimeSeconds: newTotalTime,
  };

  // Keep only 365 days
  const keys = Object.keys(dailyStats).sort();
  if (keys.length > 365) {
    keys.slice(0, keys.length - 365).forEach((k) => delete dailyStats[k]);
  }

  await setStorage('dailyStats', dailyStats);

  // Update streak
  const lastActive = await getStorage('lastActiveDate');
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = getTodayKey(yesterday);

  let streak = await getStorage('streakDays');
  if (lastActive === yesterdayStr) {
    streak += 1;
  } else if (lastActive !== today) {
    streak = 1;
  }
  await setStorage('streakDays', streak);
  await setStorage('lastActiveDate', today);
}

/** Persist a finished or partial session to chrome.storage.local */
export async function saveSessionStats(snapshot: SessionSnapshot): Promise<void> {
  if (snapshot.currentIndex === 0 || !snapshot.startTime) return;

  const elapsed = Math.max((snapshot.endTime - snapshot.startTime) / 1000, 1);
  const wpm = Math.round((snapshot.correctChars / 5) / (elapsed / 60));
  const accuracy = Math.round((snapshot.correctChars / Math.max(snapshot.currentIndex, 1)) * 100);
  const words = Math.round(snapshot.correctChars / 5);

  await recordSession(wpm, accuracy, words, elapsed);

  if (Object.keys(snapshot.keyMistakes).length > 0) {
    await updateHeatmap(snapshot.keyMistakes);
  }
}

/** Save session stats — routes through background worker for reliable storage */
export async function requestSaveSession(snapshot: SessionSnapshot): Promise<void> {
  const dedupKey = sessionDedupKey(snapshot);
  if (savedSessionKeys.has(dedupKey)) return;

  try {
    const response = await chrome.runtime.sendMessage({
      type: 'RECORD_SESSION',
      payload: snapshot,
    });
    if (response?.success) {
      savedSessionKeys.add(dedupKey);
      return;
    }
  } catch {
    // Fall through to direct save (popup/options context or bg unavailable)
  }

  await saveSessionStats(snapshot);
  savedSessionKeys.add(dedupKey);
}

export async function updateHeatmap(mistakes: Record<string, number>): Promise<void> {
  const heatmap = await getStorage('keyHeatmap');
  for (const [key, count] of Object.entries(mistakes)) {
    heatmap[key] = (heatmap[key] ?? 0) + count;
  }
  await setStorage('keyHeatmap', heatmap);
}

export function getRecentStats(dailyStats: Record<string, DailyStats>, days: number): DailyStats[] {
  const result: DailyStats[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = getTodayKey(d);
    result.push(
      dailyStats[key] ?? {
        date: key,
        sessions: 0,
        wordsTyped: 0,
        averageWPM: 0,
        bestWPM: 0,
        averageAccuracy: 0,
        totalTimeSeconds: 0,
      }
    );
  }
  return result;
}

export function applyDashboardData(
  data: StorageData,
  setters: {
    setStats7: (v: DailyStats[]) => void;
    setStats30: (v: DailyStats[]) => void;
    setTodayStats: (v: DailyStats | null) => void;
    setTotalWords: (v: number) => void;
    setTotalTime: (v: number) => void;
    setStreak: (v: number) => void;
    setTheme: (v: 'dark' | 'light') => void;
  }
): void {
  const today = getTodayKey();
  const allStats = Object.values(data.dailyStats);

  setters.setStats7(getRecentStats(data.dailyStats, 7));
  setters.setStats30(getRecentStats(data.dailyStats, 30));
  setters.setTodayStats(data.dailyStats[today] ?? null);
  setters.setTotalWords(allStats.reduce((a, b) => a + b.wordsTyped, 0));
  setters.setTotalTime(allStats.reduce((a, b) => a + b.totalTimeSeconds, 0));
  setters.setStreak(data.streakDays || 0);
  setters.setTheme(data.theme || 'light');
}
