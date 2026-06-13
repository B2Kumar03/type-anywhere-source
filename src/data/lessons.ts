export type LessonDifficulty = 'beginner' | 'intermediate' | 'advanced';
export type LessonSource = 'static' | 'page' | 'code';

export interface Lesson {
  id: string;
  title: string;
  description: string;
  difficulty: LessonDifficulty;
  source: LessonSource;
  /** Static lesson text — ignored when source is page or code */
  text?: string;
  xpReward: number;
}

export interface LessonTrack {
  id: LessonDifficulty;
  label: string;
  lessons: Lesson[];
}

export const LESSON_TRACKS: LessonTrack[] = [
  {
    id: 'beginner',
    label: 'Beginner',
    lessons: [
      {
        id: 'beginner-home-row',
        title: 'Home Row (ASDF JKL;)',
        description: 'Master the foundation keys your fingers rest on.',
        difficulty: 'beginner',
        source: 'static',
        text: 'asdf jkl; asdf jkl; fjdk sla; ask lad; fall asks; salad flask; jkl; asdf jkl; fad lad asks;',
        xpReward: 100,
      },
      {
        id: 'beginner-top-row',
        title: 'Top Row',
        description: 'Reach confidently to QWERTY and friends.',
        difficulty: 'beginner',
        source: 'static',
        text: 'qwer tyui op qwer tyui op write type quote quiet power tower wire tire tore ripe rope pore port',
        xpReward: 100,
      },
      {
        id: 'beginner-bottom-row',
        title: 'Bottom Row',
        description: 'Strengthen your bottom-row finger reach.',
        difficulty: 'beginner',
        source: 'static',
        text: 'zxcv bnm zxcv bnm zoom mix box vine maze buzz jazz vex quiz fix vex box maze buzz',
        xpReward: 100,
      },
      {
        id: 'beginner-numbers',
        title: 'Numbers',
        description: 'Practice the number row with rhythm.',
        difficulty: 'beginner',
        source: 'static',
        text: '1234567890 9876543210 2026 42 100 365 1234 5678 9012 314159 271828',
        xpReward: 100,
      },
      {
        id: 'beginner-common-words',
        title: 'Common Words',
        description: 'Type the most frequent English words fluently.',
        difficulty: 'beginner',
        source: 'static',
        text: 'the and for are but not you all can had her was one our out day get has him his how man new now old see two way who boy did its let put say she too use',
        xpReward: 100,
      },
      {
        id: 'beginner-simple-sentences',
        title: 'Simple Sentences',
        description: 'Connect words into smooth, readable sentences.',
        difficulty: 'beginner',
        source: 'static',
        text: 'The quick brown fox jumps over the lazy dog. Practice makes perfect. Start slow and build speed over time. Focus on accuracy before speed.',
        xpReward: 100,
      },
    ],
  },
  {
    id: 'intermediate',
    label: 'Intermediate',
    lessons: [
      {
        id: 'intermediate-paragraph',
        title: 'Paragraph Practice',
        description: 'Sustain focus across a full paragraph.',
        difficulty: 'intermediate',
        source: 'static',
        text: 'Typing is a skill that improves with consistent practice. Set aside a few minutes each day to train your fingers and build muscle memory. Over time, you will notice fewer errors, smoother rhythm, and higher words per minute. Stay relaxed, keep your eyes on the text, and let accuracy lead your progress.',
        xpReward: 150,
      },
      {
        id: 'intermediate-punctuation',
        title: 'Punctuation',
        description: 'Handle commas, periods, and symbols cleanly.',
        difficulty: 'intermediate',
        source: 'static',
        text: 'Hello, world! Did you finish? Yes; I did. She said, "Practice daily." Costs: $19.99 (50% off). Email: user@example.com — keep going!',
        xpReward: 150,
      },
      {
        id: 'intermediate-capitals',
        title: 'Capital Letters',
        description: 'Mix uppercase and lowercase with control.',
        difficulty: 'intermediate',
        source: 'static',
        text: 'Type Anywhere helps You Practice Every Day. Chrome Extensions make Learning Fun. Keep Your Posture Straight and Your Fingers Light.',
        xpReward: 150,
      },
      {
        id: 'intermediate-mixed',
        title: 'Mixed Text',
        description: 'Combine numbers, symbols, and varied casing.',
        difficulty: 'intermediate',
        source: 'static',
        text: 'Order #1042 — 3 items ($24.50 total). Ship to: 42 Main St., Apt 7B. ETA: March 15, 2026. Contact: support@typeanywhere.app (ref: TA-2026).',
        xpReward: 150,
      },
    ],
  },
  {
    id: 'advanced',
    label: 'Advanced',
    lessons: [
      {
        id: 'advanced-long-article',
        title: 'Long Articles',
        description: 'Maintain accuracy through extended passages.',
        difficulty: 'advanced',
        source: 'static',
        text: 'Professional typists combine speed with precision. They develop consistent finger placement, minimize unnecessary movement, and recover quickly from mistakes without breaking rhythm. Advanced practice should challenge both endurance and accuracy. Read ahead slightly, trust your muscle memory, and resist the urge to look at the keyboard. With deliberate training, your WPM will rise naturally while errors fall. Celebrate small improvements and track progress over weeks, not hours.',
        xpReward: 200,
      },
      {
        id: 'advanced-website-content',
        title: 'Real Website Content',
        description: 'Type text extracted from the current webpage.',
        difficulty: 'advanced',
        source: 'page',
        xpReward: 200,
      },
      {
        id: 'advanced-speed-challenge',
        title: 'Speed Challenges',
        description: 'Push your WPM with fast-paced repetition.',
        difficulty: 'advanced',
        source: 'static',
        text: 'speed speed speed type type type fast fast fast flow flow flow rhythm rhythm rhythm focus focus focus go go go now now now',
        xpReward: 200,
      },
      {
        id: 'advanced-code',
        title: 'Code Typing Practice',
        description: 'Practice symbols and syntax from real code.',
        difficulty: 'advanced',
        source: 'code',
        text: 'function greet(name: string): string {\n  return `Hello, ${name}!`;\n}\n\nconst items = [1, 2, 3].map((n) => n * 2);',
        xpReward: 200,
      },
    ],
  },
];

export const ALL_LESSONS: Lesson[] = LESSON_TRACKS.flatMap((t) => t.lessons);

export function getLessonById(id: string): Lesson | undefined {
  return ALL_LESSONS.find((l) => l.id === id);
}

export function getLessonsByDifficulty(difficulty: LessonDifficulty): Lesson[] {
  return ALL_LESSONS.filter((l) => l.difficulty === difficulty);
}

export function getFirstLesson(): Lesson {
  return LESSON_TRACKS[0].lessons[0];
}

export function getNextLesson(currentId: string | null): Lesson | null {
  const idx = ALL_LESSONS.findIndex((l) => l.id === currentId);
  if (idx === -1) return ALL_LESSONS[0] ?? null;
  return ALL_LESSONS[idx + 1] ?? null;
}
