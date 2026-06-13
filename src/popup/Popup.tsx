import { StrictMode, useState, useEffect, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import { loadDashboardData, applyDashboardData, setStorage, DailyStats } from '../utils/storage';
import { getLearningProgress } from '../utils/learning';
import { LearningProgress } from '../types/learning';
import { StatsPanel } from '../components/StatsPanel';
import { KeyboardHeatmap } from '../components/KeyboardHeatmap';
import { LearnPanel } from '../components/LearnPanel';
import { CertificatesPanel } from '../components/CertificatesPanel';
import { BrandIcon } from '../components/BrandIcon';
import {
  IconSun,
  IconMoon,
  IconPlay,
  IconCode,
  IconBarChart,
  IconKeyboard,
  IconSettings,
  IconBook,
  IconAward,
} from '../components/Icons';
import '../styles/popup.css';

type Tab = 'learn' | 'stats' | 'heatmap' | 'certificates';

function Popup() {
  const [tab, setTab] = useState<Tab>('learn');
  const [theme, setTheme] = useState<'dark' | 'light'>('light');
  const [fabVisible, setFabVisible] = useState(true);
  const [stats7, setStats7] = useState<DailyStats[]>([]);
  const [stats30, setStats30] = useState<DailyStats[]>([]);
  const [todayStats, setTodayStats] = useState<DailyStats | null>(null);
  const [totalWords, setTotalWords] = useState(0);
  const [totalTime, setTotalTime] = useState(0);
  const [streak, setStreak] = useState(0);
  const [learningProgress, setLearningProgress] = useState<LearningProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);
  const [heatmapKey, setHeatmapKey] = useState(0);

  const refreshDashboard = useCallback(async () => {
    const [data, learning] = await Promise.all([
      loadDashboardData(),
      getLearningProgress(),
    ]);
    applyDashboardData(data, {
      setStats7,
      setStats30,
      setTodayStats,
      setTotalWords,
      setTotalTime,
      setStreak,
      setTheme,
    });
    setLearningProgress(learning);
    setHeatmapKey((k) => k + 1);
    setFabVisible(data.fabVisible !== false);
    setLoading(false);
  }, []);

  useEffect(() => {
    refreshDashboard();

    const onStorageChanged = (
      changes: { [key: string]: chrome.storage.StorageChange },
      area: string
    ) => {
      if (area !== 'local') return;
      if (
        changes.dailyStats ||
        changes.keyHeatmap ||
        changes.streakDays ||
        changes.theme ||
        changes.fabVisible ||
        changes.learningProgress
      ) {
        refreshDashboard();
      }
    };

    const onFocus = () => refreshDashboard();

    chrome.storage.onChanged.addListener(onStorageChanged);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);

    return () => {
      chrome.storage.onChanged.removeListener(onStorageChanged);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [refreshDashboard]);

  async function sendTypingAction(type: 'OPEN_OVERLAY' | 'PRACTICE_CODE') {
    setActionError(null);
    try {
      const response = await chrome.runtime.sendMessage({ type });
      if (response?.success) {
        window.close();
      } else {
        setActionError(response?.error ?? 'Could not start typing on this page.');
      }
    } catch {
      setActionError('Could not connect to the page. Open a website and try again.');
    }
  }

  async function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    await setStorage('theme', next);
  }

  async function showFloatingButton() {
    await setStorage('fabVisible', true);
    setFabVisible(true);
  }

  return (
    <div className={`popup-root ${theme}`}>
      <div className="popup-header">
        <div className="popup-brand">
          <span className="popup-logo">
            <BrandIcon size={36} />
          </span>
          <div>
            <div className="popup-title">Type Anywhere</div>
            <div className="popup-subtitle">Typing Practice</div>
          </div>
        </div>
        <button
          className="popup-theme-btn"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          {theme === 'dark' ? <IconSun size={16} /> : <IconMoon size={16} />}
        </button>
      </div>

      {actionError && (
        <div className="popup-error" role="alert">
          {actionError}
        </div>
      )}

      <div className="popup-actions">
        <button className="popup-action-primary" onClick={() => sendTypingAction('OPEN_OVERLAY')}>
          <IconPlay size={16} />
          Start Typing
        </button>
        <button className="popup-action-secondary" onClick={() => sendTypingAction('PRACTICE_CODE')}>
          <IconCode size={16} />
          Code Mode
        </button>
      </div>

      {!fabVisible && (
        <div className="popup-fab-bar">
          <button className="popup-fab-show-btn" onClick={showFloatingButton}>
            <BrandIcon size={20} />
            Show floating button
          </button>
          <p className="popup-fab-hint">Re-enable the page shortcut you closed with ×</p>
        </div>
      )}

      <div className="popup-tabs" role="tablist">
        <button
          className={`popup-tab ${tab === 'learn' ? 'popup-tab-active' : ''}`}
          onClick={() => setTab('learn')}
          aria-selected={tab === 'learn'}
          role="tab"
        >
          <IconBook size={14} />
          Learn
        </button>
        <button
          className={`popup-tab ${tab === 'stats' ? 'popup-tab-active' : ''}`}
          onClick={() => setTab('stats')}
          aria-selected={tab === 'stats'}
          role="tab"
        >
          <IconBarChart size={14} />
          Stats
        </button>
        <button
          className={`popup-tab ${tab === 'heatmap' ? 'popup-tab-active' : ''}`}
          onClick={() => setTab('heatmap')}
          aria-selected={tab === 'heatmap'}
          role="tab"
        >
          <IconKeyboard size={14} />
          Heatmap
        </button>
        <button
          className={`popup-tab ${tab === 'certificates' ? 'popup-tab-active' : ''}`}
          onClick={() => setTab('certificates')}
          aria-selected={tab === 'certificates'}
          role="tab"
        >
          <IconAward size={14} />
          Certs
        </button>
      </div>

      <div className="popup-content">
        {loading || !learningProgress ? (
          <div className="popup-loading">
            <div className="popup-spinner" />
            <span>Loading…</span>
          </div>
        ) : tab === 'learn' ? (
          <LearnPanel
            progress={learningProgress}
            onProgressChange={refreshDashboard}
            onError={setActionError}
          />
        ) : tab === 'stats' ? (
          <StatsPanel
            stats7={stats7}
            stats30={stats30}
            today={todayStats}
            totalWords={totalWords}
            totalTime={totalTime}
            streak={streak}
          />
        ) : tab === 'certificates' ? (
          <CertificatesPanel
            userName={learningProgress.userName}
            onUserNameChange={refreshDashboard}
          />
        ) : (
          <KeyboardHeatmap key={heatmapKey} />
        )}
      </div>

      <div className="popup-footer">
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            chrome.runtime.openOptionsPage();
          }}
          className="popup-footer-link"
        >
          <IconSettings size={12} />
          Options
        </a>
      </div>
    </div>
  );
}

const root = createRoot(document.getElementById('popup-root')!);
root.render(<StrictMode><Popup /></StrictMode>);
