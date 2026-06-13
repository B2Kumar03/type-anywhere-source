import { DailyStats } from '../utils/storage';
import { IconTrendingUp, IconFlame } from './Icons';

interface StatsPanelProps {
  stats7: DailyStats[];
  stats30: DailyStats[];
  today: DailyStats | null;
  totalWords: number;
  totalTime: number;
  streak: number;
}

function ChartEmptyState({ message }: { message: string }) {
  return (
    <div className="chart-empty" role="status">
      <IconTrendingUp size={20} className="chart-empty-icon" />
      <span>{message}</span>
    </div>
  );
}

function MiniBarChart({ data, color, emptyMessage }: { data: number[]; color: string; emptyMessage: string }) {
  const hasData = data.some((v) => v > 0);
  const max = Math.max(...data, 1);

  if (!hasData) {
    return <ChartEmptyState message={emptyMessage} />;
  }

  return (
    <div className="mini-chart">
      {data.map((val, i) => (
        <div key={i} className="mini-chart-bar-wrap">
          <div
            className="mini-chart-bar"
            style={{
              height: `${(val / max) * 100}%`,
              background: val > 0 ? color : 'var(--border-subtle)',
            }}
            title={`${val}`}
          />
        </div>
      ))}
    </div>
  );
}

export function StatsPanel({ stats7, stats30, today, totalWords, totalTime, streak }: StatsPanelProps) {
  const hours = Math.floor(totalTime / 3600);
  const mins = Math.floor((totalTime % 3600) / 60);

  const wpmAvg = Math.round(stats7.reduce((a, b) => a + b.averageWPM, 0) / 7);
  const activeDays30 = stats30.filter((s) => s.sessions > 0);
  const accAvg = Math.round(
    activeDays30.reduce((a, b) => a + b.averageAccuracy, 0) / Math.max(activeDays30.length, 1)
  );

  return (
    <div className="stats-panel">
      {/* Today */}
      <div className="sp-today">
        <div className="sp-today-header">
          <span className="sp-today-label">Today</span>
          {streak > 0 && (
            <span className="sp-streak">
              <IconFlame size={12} />
              {streak} day{streak !== 1 ? 's' : ''} streak
            </span>
          )}
        </div>
        <div className="sp-today-metrics">
          <div className="sp-metric">
            <span className="sp-metric-val">{today?.averageWPM ?? 0}</span>
            <span className="sp-metric-label">Avg WPM</span>
          </div>
          <div className="sp-metric">
            <span className="sp-metric-val" style={{ color: 'var(--success)' }}>
              {today?.bestWPM ?? 0}
            </span>
            <span className="sp-metric-label">Best WPM</span>
          </div>
          <div className="sp-metric">
            <span className="sp-metric-val">{today?.sessions ?? 0}</span>
            <span className="sp-metric-label">Sessions</span>
          </div>
          <div className="sp-metric">
            <span className="sp-metric-val">{today?.averageAccuracy ?? 0}%</span>
            <span className="sp-metric-label">Accuracy</span>
          </div>
        </div>
      </div>

      {/* 7-day WPM chart */}
      <div className="sp-chart-section">
        <div className="sp-chart-header">
          <span className="sp-chart-label">Last 7 Days — WPM</span>
          <span className="sp-chart-avg">avg {wpmAvg}</span>
        </div>
        <MiniBarChart
          data={stats7.map((s) => s.averageWPM)}
          color="var(--primary)"
          emptyMessage="No WPM data yet — start typing!"
        />
        <div className="sp-chart-days">
          {stats7.map((s, i) => {
            const d = new Date(s.date + 'T00:00:00');
            return (
              <span key={i} className="sp-chart-day">
                {d.toLocaleDateString('en', { weekday: 'short' }).slice(0, 1)}
              </span>
            );
          })}
        </div>
      </div>

      {/* 30-day accuracy chart */}
      <div className="sp-chart-section">
        <div className="sp-chart-header">
          <span className="sp-chart-label">Last 30 Days — Accuracy</span>
          <span className="sp-chart-avg">avg {accAvg}%</span>
        </div>
        <MiniBarChart
          data={stats30.map((s) => s.averageAccuracy)}
          color="var(--success)"
          emptyMessage="No accuracy data yet"
        />
      </div>

      {/* Totals */}
      <div className="sp-totals">
        <div className="sp-total">
          <span className="sp-total-val">{totalWords.toLocaleString()}</span>
          <span className="sp-total-label">Words typed</span>
        </div>
        <div className="sp-total">
          <span className="sp-total-val">
            {hours > 0 ? `${hours}h ${mins}m` : `${mins}m`}
          </span>
          <span className="sp-total-label">Practice time</span>
        </div>
      </div>
    </div>
  );
}
