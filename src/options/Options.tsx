import { StrictMode, useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { getAllStorage, setStorage, StorageData } from '../utils/storage';
import { BrandIcon } from '../components/BrandIcon';
import { IconSun, IconMoon, IconDownload, IconTrash, IconCheck } from '../components/Icons';
import '../styles/options.css';

function Options() {
  const [theme, setThemeState] = useState<'dark' | 'light'>('light');
  const [typingSoundEnabled, setTypingSoundEnabled] = useState(true);
  const [saved, setSaved] = useState(false);
  const [data, setData] = useState<Partial<StorageData>>({});

  useEffect(() => {
    getAllStorage().then((d) => {
      setThemeState(d.theme || 'light');
      setTypingSoundEnabled(d.typingSoundEnabled !== false);
      setData(d);
    });

    const refresh = () => {
      getAllStorage().then(setData);
    };

    chrome.storage.onChanged.addListener(refresh);
    window.addEventListener('focus', refresh);
    return () => {
      chrome.storage.onChanged.removeListener(refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  async function saveSettings() {
    await setStorage('theme', theme);
    await setStorage('typingSoundEnabled', typingSoundEnabled);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  async function exportCSV() {
    const rows = [
      ['Date', 'Sessions', 'Words Typed', 'Avg WPM', 'Best WPM', 'Avg Accuracy', 'Total Time (s)'],
      ...Object.values(data.dailyStats ?? {}).map((s) => [
        s.date, s.sessions, s.wordsTyped, s.averageWPM, s.bestWPM, s.averageAccuracy, s.totalTimeSeconds,
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `type-anywhere-stats-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function clearData() {
    if (confirm('Clear all typing stats? This cannot be undone.')) {
      await setStorage('dailyStats', {});
      await setStorage('keyHeatmap', {});
      await setStorage('streakDays', 0);
      await setStorage('lastActiveDate', '');
      alert('Data cleared.');
    }
  }

  return (
    <div className={`options-root ${theme}`}>
      <div className="options-container">
        <div className="options-header">
          <span className="options-logo">
            <BrandIcon size={48} />
          </span>
          <div>
            <h1 className="options-title">Type Anywhere</h1>
            <p className="options-sub">Settings & Preferences</p>
          </div>
        </div>

        <div className="options-section">
          <h2 className="options-section-title">Appearance</h2>
          <div className="options-field">
            <label className="options-label">Theme</label>
            <div className="options-toggle-group">
              <button
                className={`options-toggle-btn ${theme === 'dark' ? 'active' : ''}`}
                onClick={() => setThemeState('dark')}
              >
                <IconMoon size={14} />
                Dark
              </button>
              <button
                className={`options-toggle-btn ${theme === 'light' ? 'active' : ''}`}
                onClick={() => setThemeState('light')}
              >
                <IconSun size={14} />
                Light
              </button>
            </div>
          </div>
        </div>

        <div className="options-section">
          <h2 className="options-section-title">Typing</h2>
          <div className="options-field">
            <label className="options-label">Key sounds</label>
            <p className="options-hint">Play a subtle click when you type during practice sessions.</p>
            <div className="options-toggle-group">
              <button
                className={`options-toggle-btn ${typingSoundEnabled ? 'active' : ''}`}
                onClick={() => setTypingSoundEnabled(true)}
              >
                On
              </button>
              <button
                className={`options-toggle-btn ${!typingSoundEnabled ? 'active' : ''}`}
                onClick={() => setTypingSoundEnabled(false)}
              >
                Off
              </button>
            </div>
          </div>
        </div>

        <div className="options-section">
          <h2 className="options-section-title">Data</h2>
          <div className="options-data-actions">
            <button className="options-btn options-btn-secondary" onClick={exportCSV}>
              <IconDownload size={16} />
              Export Stats as CSV
            </button>
            <button className="options-btn options-btn-danger" onClick={clearData}>
              <IconTrash size={16} />
              Clear All Data
            </button>
          </div>
        </div>

        <div className="options-section">
          <h2 className="options-section-title">Stats Overview</h2>
          <div className="options-stats-grid">
            <div className="options-stat">
              <span className="options-stat-val">
                {Object.keys(data.dailyStats ?? {}).length}
              </span>
              <span className="options-stat-label">Active days</span>
            </div>
            <div className="options-stat">
              <span className="options-stat-val">
                {Object.values(data.dailyStats ?? {}).reduce((a, b) => a + b.sessions, 0)}
              </span>
              <span className="options-stat-label">Total sessions</span>
            </div>
            <div className="options-stat">
              <span className="options-stat-val">
                {Object.values(data.dailyStats ?? {}).reduce((a, b) => a + b.wordsTyped, 0).toLocaleString()}
              </span>
              <span className="options-stat-label">Words typed</span>
            </div>
            <div className="options-stat">
              <span className="options-stat-val">
                {Math.max(...Object.values(data.dailyStats ?? {}).map(s => s.bestWPM), 0)}
              </span>
              <span className="options-stat-label">All-time best WPM</span>
            </div>
          </div>
        </div>

        <button
          className={`options-btn options-btn-primary ${saved ? 'options-btn-saved' : ''}`}
          onClick={saveSettings}
        >
          {saved ? (
            <>
              <IconCheck size={16} />
              Saved!
            </>
          ) : (
            'Save Settings'
          )}
        </button>
      </div>
    </div>
  );
}

const root = createRoot(document.getElementById('options-root')!);
root.render(<StrictMode><Options /></StrictMode>);
