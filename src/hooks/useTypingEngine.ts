import { useEffect, useRef, useCallback, useState } from 'react';
import { useTypingStore } from '../store/typingStore';
import { calculateWPM, calculateAccuracy } from '../utils/metrics';

export function useTypingEngine() {
  const isOverlayOpen = useTypingStore((s) => s.isOverlayOpen);
  const session = useTypingStore((s) => s.session);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (session.phase === 'typing') {
      timerRef.current = setInterval(() => setTick((t) => t + 1), 200);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [session.phase]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    const {
      isOverlayOpen: open,
      session: current,
      closeOverlay,
      startTyping,
      backspace,
      typeCharacter,
      resetSession,
    } = useTypingStore.getState();

    if (!open) return;

    if (e.key === 'Escape') {

      e.preventDefault();
      e.stopPropagation();
      closeOverlay();
      return;
    }

    if (current.phase === 'idle') {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        startTyping();
      }
      return;
    }

    if (current.phase === 'typing') {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Backspace') {
        backspace();
        return;
      }
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        typeCharacter(e.key);
      }
      return;
    }

    if (current.phase === 'completed') {
      if (e.key === 'Enter' || e.key === 'r') {
        e.preventDefault();
        e.stopPropagation();
        resetSession();
      }
    }
  }, []);

  useEffect(() => {
    if (!isOverlayOpen) return;
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOverlayOpen, handleKeyDown]);

  const elapsedSeconds =
    session.phase === 'typing' && session.startTime
      ? Math.floor((Date.now() - session.startTime) / 1000)
      : session.startTime && session.endTime
        ? Math.floor((session.endTime - session.startTime) / 1000)
        : 0;

  const wpm = calculateWPM(session.correctChars, elapsedSeconds || 1);
  const accuracy = calculateAccuracy(session.correctChars, session.currentIndex || 1);
  const progress =
    session.text.length > 0 ? (session.currentIndex / session.text.length) * 100 : 0;

  void tick;

  return { wpm, accuracy, progress, elapsedSeconds };
}
