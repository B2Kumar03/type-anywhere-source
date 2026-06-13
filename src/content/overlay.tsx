import { useEffect, useRef } from 'react';
import { useTypingStore } from '../store/typingStore';
import { useTypingEngine } from '../hooks/useTypingEngine';
import { TypingArea } from '../components/TypingArea';
import { ResultsScreen } from '../components/ResultsScreen';
import { BrandIcon } from '../components/BrandIcon';
import { IconX, IconSun, IconMoon } from '../components/Icons';
import { setStorage } from '../utils/storage';

export function Overlay() {
  const { isOverlayOpen, session, closeOverlay, theme, setTheme } = useTypingStore();
  const { wpm, accuracy, progress, elapsedSeconds } = useTypingEngine();
  const overlayRef = useRef<HTMLDivElement>(null);

  // Focus trap
  useEffect(() => {
    if (isOverlayOpen) {
      document.body.style.overflow = 'hidden';
      requestAnimationFrame(() => overlayRef.current?.focus());
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOverlayOpen]);

  async function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    await setStorage('theme', next);
  }

  if (!isOverlayOpen) return null;

  return (
    <div
      className={`ta-root ${theme}`}
      ref={overlayRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Type Anywhere typing practice"
    >
      {/* Backdrop */}
      <div className="ta-backdrop" onClick={closeOverlay} />

      {/* Panel */}
      <div className="ta-panel">
        {/* Header */}
        <div className="ta-header">
          <div className="ta-header-left">
            <span className="ta-logo">
              <BrandIcon size={34} />
            </span>
            <div>
              <div className="ta-brand">Type Anywhere</div>
              <div className="ta-page-title" title={session.pageTitle}>
                {session.isCodeMode ? '{ } code mode · ' : ''}
                {session.pageTitle.length > 40
                  ? session.pageTitle.slice(0, 40) + '…'
                  : session.pageTitle}
              </div>
            </div>
          </div>
          <div className="ta-header-right">
            {session.phase === 'typing' && (
              <div className="ta-progress-ring-wrap" title={`${Math.round(progress)}% complete`}>
                <svg className="ta-progress-ring" viewBox="0 0 36 36">
                  <circle cx="18" cy="18" r="15.9" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="2.5" />
                  <circle
                    cx="18" cy="18" r="15.9" fill="none"
                    stroke="url(#progressGrad)" strokeWidth="2.5"
                    strokeDasharray={`${progress} ${100 - progress}`}
                    strokeDashoffset="25"
                    strokeLinecap="round"
                    style={{ transition: 'stroke-dasharray 0.3s ease' }}
                  />
                  <defs>
                    <linearGradient id="progressGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#2563EB" />
                      <stop offset="100%" stopColor="#2563EB" />
                    </linearGradient>
                  </defs>
                </svg>
                <span className="ta-progress-pct">{Math.round(progress)}%</span>
              </div>
            )}
            <button
              className="ta-theme-btn"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              {theme === 'dark' ? <IconSun size={16} /> : <IconMoon size={16} />}
            </button>
            <button className="ta-close-btn" onClick={closeOverlay} aria-label="Close overlay">
              <IconX size={16} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="ta-body">
          {session.phase === 'completed' ? (
            <ResultsScreen wpm={wpm} accuracy={accuracy} elapsedSeconds={elapsedSeconds} />
          ) : (
            <TypingArea wpm={wpm} accuracy={accuracy} elapsedSeconds={elapsedSeconds} />
          )}
        </div>

        {/* Footer hint */}
        {session.phase === 'typing' && (
          <div className="ta-footer">
            <span><kbd>Backspace</kbd> to correct</span>
            <span><kbd>Esc</kbd> to close</span>
          </div>
        )}
      </div>
    </div>
  );
}
