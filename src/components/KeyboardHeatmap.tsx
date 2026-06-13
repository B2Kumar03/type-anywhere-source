import { useState, useEffect } from 'react';
import { getStorage, KeyHeatmap } from '../utils/storage';
import { BrandIcon } from './BrandIcon';

const ROWS = [
  ['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='],
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '[', ']', '\\'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';', "'"],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'],
];

const ROW_OFFSETS = [0, 1, 2, 3];

function getHeatColor(count: number, max: number): string {
  if (max === 0 || count === 0) return 'transparent';
  const intensity = count / max;
  if (intensity < 0.25) return `rgba(250, 204, 21, ${intensity * 2})`;
  if (intensity < 0.5) return `rgba(251, 146, 60, ${0.4 + intensity})`;
  if (intensity < 0.75) return `rgba(239, 68, 68, ${0.5 + intensity * 0.5})`;
  return `rgba(220, 38, 38, 0.95)`;
}

function formatKeyLabel(key: string): string {
  if (key === ' ') return 'Space';
  if (key === '\\') return '\\';
  return key;
}

export function KeyboardHeatmap() {
  const [heatmap, setHeatmap] = useState<KeyHeatmap>({});
  const maxCount = Math.max(...Object.values(heatmap), 1);
  const hasData = Object.values(heatmap).some((v) => v > 0);

  useEffect(() => {
    getStorage('keyHeatmap').then(setHeatmap);
  }, []);

  const topMistakes = Object.entries(heatmap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  return (
    <div className="heatmap-wrap">
      <div className="heatmap-card">
        <h3 className="heatmap-title">Keyboard Heatmap</h3>
        <p className="heatmap-sub">Keys that give you trouble</p>

        {!hasData ? (
          <div className="heatmap-empty" role="status">
            <BrandIcon size={40} className="heatmap-empty-icon" />
            <span>No mistake data yet.<br />Complete a session to see your heatmap.</span>
          </div>
        ) : (
          <div className="heatmap-keyboard-scroll">
            <div className="heatmap-keyboard">
              {ROWS.map((row, ri) => (
                <div
                  key={ri}
                  className={`heatmap-row heatmap-row-offset-${ROW_OFFSETS[ri]}`}
                >
                  {row.map((key) => {
                    const count = heatmap[key] ?? 0;
                    const bg = getHeatColor(count, maxCount);
                    return (
                      <div
                        key={key}
                        className="heatmap-key"
                        style={{ background: bg !== 'transparent' ? bg : undefined }}
                        title={count > 0 ? `${key}: ${count} mistakes` : key}
                      >
                        {key}
                      </div>
                    );
                  })}
                </div>
              ))}
              <div className="heatmap-row">
                <div
                  className="heatmap-key heatmap-space"
                  style={{
                    background: getHeatColor(heatmap[' '] ?? 0, maxCount) !== 'transparent'
                      ? getHeatColor(heatmap[' '] ?? 0, maxCount)
                      : undefined,
                  }}
                >
                  space
                </div>
              </div>
            </div>
          </div>
        )}

        {topMistakes.length > 0 && (
          <div className="heatmap-mistakes">
            <p className="heatmap-mistakes-title">Most Missed</p>
            <div className="heatmap-mistakes-list">
              {topMistakes.map(([key, count]) => (
                <div key={key} className="heatmap-mistake-item">
                  <span className="heatmap-mistake-key">{formatKeyLabel(key)}</span>
                  <span className="heatmap-mistake-count">{count}×</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
