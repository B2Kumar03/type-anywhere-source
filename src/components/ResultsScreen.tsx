import { useEffect, useState } from 'react';
import { useTypingStore } from '../store/typingStore';
import { getStorage, getTodayKey } from '../utils/storage';
import { getWPMColor, getAccuracyColor, formatTime } from '../utils/metrics';
import { IconTrophy, IconRotateCw } from './Icons';

interface ResultsScreenProps {
  wpm: number;
  accuracy: number;
  elapsedSeconds: number;
}

export function ResultsScreen({ wpm, accuracy, elapsedSeconds }: ResultsScreenProps) {
  const { session, resetSession, closeOverlay, openOverlay } = useTypingStore();
  const [isPersonalBest, setIsPersonalBest] = useState(false);

  useEffect(() => {
    checkPersonalBest();
  }, []);

  async function checkPersonalBest() {
    const today = getTodayKey();
    const stats = await getStorage('dailyStats');
    const todayStats = stats[today];
    if (todayStats && wpm >= todayStats.bestWPM) {
      setIsPersonalBest(true);
    }
  }

  const completionPct = Math.round((session.correctChars / session.text.length) * 100);

  return (
    <div className="results-screen">
      <div className="results-header">
        {isPersonalBest && (
          <div className="results-pb-badge">
            <IconTrophy size={14} />
            <span>Personal Best</span>
          </div>
        )}
        <h2 className="results-title">Session Complete</h2>
        <p className="results-sub">Here's how you did</p>
      </div>

      <div className="results-metrics">
        <div className="results-metric results-metric-primary">
          <span
            className="results-metric-val"
            style={{ color: getWPMColor(wpm) }}
          >
            {wpm}
          </span>
          <span className="results-metric-label">Words Per Minute</span>
        </div>

        <div className="results-metrics-row">
          <div className="results-metric">
            <span
              className="results-metric-val results-metric-sm"
              style={{ color: getAccuracyColor(accuracy) }}
            >
              {accuracy}%
            </span>
            <span className="results-metric-label">Accuracy</span>
          </div>
          <div className="results-metric">
            <span className="results-metric-val results-metric-sm">{session.errors}</span>
            <span className="results-metric-label">Errors</span>
          </div>
          <div className="results-metric">
            <span className="results-metric-val results-metric-sm">{formatTime(elapsedSeconds)}</span>
            <span className="results-metric-label">Time</span>
          </div>
          <div className="results-metric">
            <span className="results-metric-val results-metric-sm">{completionPct}%</span>
            <span className="results-metric-label">Complete</span>
          </div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="results-progress-wrap">
        <div className="results-progress-bar">
          <div
            className="results-progress-fill"
            style={{
              width: `${completionPct}%`,
              background: accuracy >= 95 ? 'var(--success)' : 'var(--warning)',
            }}
          />
        </div>
      </div>

      <div className="results-actions">
        <button className="results-btn results-btn-primary" onClick={resetSession}>
          <IconRotateCw size={15} />
          Retry
        </button>
        <button
          className="results-btn results-btn-secondary"
          onClick={() => {
            // Open with same page but different text segment
            closeOverlay();
          }}
        >
          New Exercise
        </button>
        <button className="results-btn results-btn-ghost" onClick={closeOverlay}>
          Close
        </button>
      </div>

      <p className="results-hint">Press <kbd>R</kbd> to retry · <kbd>Esc</kbd> to close</p>
    </div>
  );
}
