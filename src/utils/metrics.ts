export function calculateWPM(charsTyped: number, elapsedSeconds: number): number {
  if (elapsedSeconds === 0) return 0;
  const minutes = elapsedSeconds / 60;
  return Math.round(charsTyped / 5 / minutes);
}

export function calculateAccuracy(correct: number, total: number): number {
  if (total === 0) return 100;
  return Math.round((correct / total) * 100);
}

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  if (m < 60) return `${m}m ${seconds % 60}s`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
}

/** BlueHour semantic colors for performance metrics */
export function getWPMColor(wpm: number): string {
  if (wpm >= 80) return '#22C55E';
  if (wpm >= 60) return '#22C55E';
  if (wpm >= 40) return '#F59E0B';
  return '#EF4444';
}

export function getAccuracyColor(accuracy: number): string {
  if (accuracy >= 98) return '#22C55E';
  if (accuracy >= 95) return '#22C55E';
  if (accuracy >= 90) return '#F59E0B';
  return '#EF4444';
}
