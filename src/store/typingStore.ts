import { create } from 'zustand';
import type { StoreApi, UseBoundStore } from 'zustand';
import { requestSaveSession, SessionSnapshot } from '../utils/storage';
import { buildLessonPayloadFromSession, requestRecordLesson } from '../utils/learning';
import { typingSound } from '../utils/typingSound';

export type TypingPhase = 'idle' | 'countdown' | 'typing' | 'completed';
export type ThemeMode = 'dark' | 'light';

export interface TypingSession {
  text: string;
  typed: string;
  startTime: number | null;
  endTime: number | null;
  errors: number;
  correctChars: number;
  phase: TypingPhase;
  currentIndex: number;
  mistakeMap: Record<number, boolean>;
  keyMistakes: Record<string, number>;
  isCodeMode: boolean;
  pageTitle: string;
  lessonId: string | null;
}

export interface TypingStore {
  session: TypingSession;
  isOverlayOpen: boolean;
  theme: ThemeMode;
  fabPosition: { x: number; y: number };
  selectedText: string;

  openOverlay: (text: string, title: string, isCode?: boolean, lessonId?: string | null) => void;
  closeOverlay: () => void;
  startTyping: () => void;
  typeCharacter: (char: string) => void;
  backspace: () => void;
  resetSession: () => void;
  setTheme: (theme: ThemeMode) => void;
  setFabPosition: (pos: { x: number; y: number }) => void;
  setSelectedText: (text: string) => void;
}

const STORE_KEY = '__typeAnywhereTypingStore';

const defaultSession = (): TypingSession => ({
  text: '',
  typed: '',
  startTime: null,
  endTime: null,
  errors: 0,
  correctChars: 0,
  phase: 'idle',
  currentIndex: 0,
  mistakeMap: {},
  keyMistakes: {},
  isCodeMode: false,
  pageTitle: '',
  lessonId: null,
});

function toSessionSnapshot(session: TypingSession): SessionSnapshot | null {
  if (!session.startTime || session.currentIndex === 0) return null;
  return {
    correctChars: session.correctChars,
    currentIndex: session.currentIndex,
    startTime: session.startTime,
    endTime: session.endTime ?? Date.now(),
    keyMistakes: { ...session.keyMistakes },
  };
}

function saveLessonIfNeeded(session: TypingSession): void {
  const payload = buildLessonPayloadFromSession(session);
  if (payload) void requestRecordLesson(payload);
}

function saveSessionIfNeeded(session: TypingSession): void {
  const snapshot = toSessionSnapshot(session);
  if (snapshot) void requestSaveSession(snapshot);
  saveLessonIfNeeded(session);
}

function createTypingStore(): UseBoundStore<StoreApi<TypingStore>> {
  return create<TypingStore>((set, get) => ({
    session: defaultSession(),
    isOverlayOpen: false,
    theme: 'light',
    fabPosition: { x: 0, y: 0 },
    selectedText: '',

    openOverlay: (text, title, isCode = false, lessonId = null) => {
      set({
        isOverlayOpen: true,
        session: {
          ...defaultSession(),
          text: text.trim(),
          pageTitle: title,
          isCodeMode: isCode,
          lessonId,
          phase: 'idle',
        },
      });
    },

    closeOverlay: () => {
      const { session } = get();
      saveSessionIfNeeded(session);
      set({ isOverlayOpen: false, session: defaultSession() });
    },

    startTyping: () => {
      set((state) => {
        if (state.session.phase !== 'idle') return state;
        return {
          session: {
            ...state.session,
            phase: 'typing',
            startTime: Date.now(),
          },
        };
      });
    },

    typeCharacter: (char: string) => {
      const { session } = get();
      if (session.phase !== 'typing') return;
      if (session.currentIndex >= session.text.length) return;

      const expected = session.text[session.currentIndex];
      const isCorrect = char === expected;
      const newMistakeMap = { ...session.mistakeMap };
      const newKeyMistakes = { ...session.keyMistakes };

      if (!isCorrect) {
        newMistakeMap[session.currentIndex] = true;
        const key = expected.toLowerCase();
        newKeyMistakes[key] = (newKeyMistakes[key] ?? 0) + 1;
        typingSound.play('error');
      } else {
        typingSound.play('correct');
      }

      const newIndex = session.currentIndex + 1;
      const isCompleted = newIndex >= session.text.length;

      set((state) => ({
        session: {
          ...state.session,
          typed: state.session.typed + char,
          currentIndex: newIndex,
          errors: state.session.errors + (isCorrect ? 0 : 1),
          correctChars: state.session.correctChars + (isCorrect ? 1 : 0),
          mistakeMap: newMistakeMap,
          keyMistakes: newKeyMistakes,
          phase: isCompleted ? 'completed' : 'typing',
          endTime: isCompleted ? Date.now() : null,
        },
      }));

      if (isCompleted) {
        saveSessionIfNeeded(get().session);
      }
    },

    backspace: () => {
      const { session } = get();
      if (session.phase !== 'typing') return;
      if (session.currentIndex === 0) return;

      typingSound.play('backspace');

      set((state) => ({
        session: {
          ...state.session,
          typed: state.session.typed.slice(0, -1),
          currentIndex: Math.max(0, state.session.currentIndex - 1),
        },
      }));
    },

    resetSession: () => {
      const { session } = get();
      set({
        session: {
          ...defaultSession(),
          text: session.text,
          pageTitle: session.pageTitle,
          isCodeMode: session.isCodeMode,
          lessonId: session.lessonId,
          phase: 'idle',
        },
      });
    },

    setTheme: (theme) => set({ theme }),
    setFabPosition: (pos) => set({ fabPosition: pos }),
    setSelectedText: (text) => set({ selectedText: text }),
  }));
}

/** Singleton — survives content-script re-injection so UI and messages stay in sync */
function getTypingStore(): UseBoundStore<StoreApi<TypingStore>> {
  if (typeof window !== 'undefined') {
    const win = window as Window & {
      [STORE_KEY]?: UseBoundStore<StoreApi<TypingStore>>;
    };
    if (!win[STORE_KEY]) {
      win[STORE_KEY] = createTypingStore();
    }
    return win[STORE_KEY];
  }
  return createTypingStore();
}

export const useTypingStore = getTypingStore();

/** Always use this in message handlers (not a stale hook snapshot) */
export function getTypingStoreState(): TypingStore {
  return useTypingStore.getState();
}
