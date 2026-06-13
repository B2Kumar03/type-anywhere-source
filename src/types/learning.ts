export interface LessonProgressEntry {
  progress: number;
  completed: boolean;
  bestWPM: number;
  bestAccuracy: number;
  completedAt?: string;
}

export interface LearningProgress {
  completedLessons: string[];
  currentLessonId: string | null;
  lessonProgress: Record<string, LessonProgressEntry>;
  xp: number;
  level: number;
  learningStreak: number;
  lastLearningDate: string;
  hasStartedLearning: boolean;
  userName: string;
  earnedCertificates: string[];
  certificateIds: Record<string, string>;
  nextCertificateSerial: number;
}

export const DEFAULT_LEARNING_PROGRESS: LearningProgress = {
  completedLessons: [],
  currentLessonId: null,
  lessonProgress: {},
  xp: 0,
  level: 1,
  learningStreak: 0,
  lastLearningDate: '',
  hasStartedLearning: false,
  userName: 'Typist',
  earnedCertificates: [],
  certificateIds: {},
  nextCertificateSerial: 1,
};

export interface LessonCompletionPayload {
  lessonId: string;
  wpm: number;
  accuracy: number;
  progress: number;
  completed: boolean;
}

export interface LessonCompletionResult {
  xpEarned: number;
  leveledUp: boolean;
  newLevel: number;
  lessonCompleted: boolean;
}
