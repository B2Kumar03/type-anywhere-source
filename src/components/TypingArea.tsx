import { useRef, useEffect } from 'react';
import { useTypingStore } from '../store/typingStore';
import { BrandIcon } from './BrandIcon';
import { getWPMColor, getAccuracyColor } from '../utils/metrics';

interface TypingAreaProps {
  wpm: number;
  accuracy: number;
  elapsedSeconds: number;
}

export function TypingArea({ wpm, accuracy, elapsedSeconds }: TypingAreaProps) {
  const { session } = useTypingStore();
  const containerRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLSpanElement>(null);

  // Scroll cursor within the text area only — never scroll the page or header
  useEffect(() => {
    const container = containerRef.current;
    const cursor = cursorRef.current;
    if (!container || !cursor || session.phase !== 'typing') return;

    const containerRect = container.getBoundingClientRect();
    const cursorRect = cursor.getBoundingClientRect();
    const padding = 80;

    if (cursorRect.top < containerRect.top + padding) {
      container.scrollTop -= containerRect.top + padding - cursorRect.top;
    } else if (cursorRect.bottom > containerRect.bottom - padding) {
      container.scrollTop += cursorRect.bottom - containerRect.bottom + padding;
    }
  }, [session.currentIndex, session.phase]);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  if (session.phase === 'idle') {
    return (
      <div className="ta-idle">
        <div className="ta-idle-icon">
          <BrandIcon size={56} />
        </div>
        <h2 className="ta-idle-title">Ready to type?</h2>
        <p className="ta-idle-sub">Press <kbd>Space</kbd> or <kbd>Enter</kbd> to begin</p>
        <button
          type="button"
          className="ta-start-btn"
          onClick={() => useTypingStore.getState().startTyping()}
        >
          Start Typing
        </button>
        <div className="ta-preview">
          <p className="ta-preview-text">
            {session.text.substring(0, 120)}
            {session.text.length > 120 ? '…' : ''}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="ta-wrapper">
      {/* Stats bar */}
      <div className="ta-stats-bar">
        <div className="ta-stat">
          <span className="ta-stat-val" style={{ color: getWPMColor(wpm) }}>
            {wpm}
          </span>
          <span className="ta-stat-label">WPM</span>
        </div>
        <div className="ta-stat">
          <span className="ta-stat-val" style={{ color: getAccuracyColor(accuracy) }}>
            {accuracy}%
          </span>
          <span className="ta-stat-label">ACC</span>
        </div>
        <div className="ta-stat">
          <span className="ta-stat-val ta-stat-time">{formatTime(elapsedSeconds)}</span>
          <span className="ta-stat-label">TIME</span>
        </div>
        <div className="ta-stat">
          <span className="ta-stat-val ta-stat-err">{session.errors}</span>
          <span className="ta-stat-label">ERR</span>
        </div>
      </div>

      {/* Text display */}
      <div
        ref={containerRef}
        className={`ta-text-area ${session.isCodeMode ? 'ta-code-mode' : ''}`}
      >
        {session.text.split('').map((char, i) => {
          let cls = 'ta-char';
          if (i < session.currentIndex) {
            cls += session.mistakeMap[i] ? ' ta-char-error' : ' ta-char-correct';
          } else if (i === session.currentIndex) {
            cls += ' ta-char-current';
          } else {
            cls += ' ta-char-pending';
          }

          if (char === '\n') {
            return (
              <span key={i} className={cls}>
                {i === session.currentIndex && <span ref={cursorRef} className="ta-cursor" />}
                <br />
              </span>
            );
          }

          return (
            <span key={i} className={cls}>
              {i === session.currentIndex && <span ref={cursorRef} className="ta-cursor" />}
              {char === ' ' ? '\u00A0' : char}
            </span>
          );
        })}
      </div>
    </div>
  );
}
