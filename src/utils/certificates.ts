import { jsPDF } from 'jspdf';
import {
  LearningProgress,
  getOverallBestWPM,
  getTrackAverageAccuracy,
  isTrackComplete,
  getLearningProgress,
  saveLearningProgress,
} from './learning';
import { getStorage } from './storage';

export type CertificateLevel =
  | 'beginner'
  | 'intermediate'
  | 'advanced'
  | 'master';

export interface CertificateDefinition {
  id: CertificateLevel;
  title: string;
  subtitle: string;
  requirements: string[];
}

export interface CertificateStatus extends CertificateDefinition {
  eligible: boolean;
  earned: boolean;
  missing: string[];
}

export interface CertificateMetrics {
  wpm: number;
  accuracy: number;
  streak: number;
}

export const CERTIFICATE_DEFINITIONS: CertificateDefinition[] = [
  {
    id: 'beginner',
    title: 'Beginner Certificate',
    subtitle: 'Foundation of touch typing',
    requirements: ['Complete Beginner course', 'Accuracy ≥ 85%'],
  },
  {
    id: 'intermediate',
    title: 'Intermediate Certificate',
    subtitle: 'Confident everyday typing',
    requirements: ['Complete Intermediate course', 'Accuracy ≥ 90%', '25+ WPM'],
  },
  {
    id: 'advanced',
    title: 'Advanced Certificate',
    subtitle: 'Professional-level precision',
    requirements: ['Complete Advanced course', 'Accuracy ≥ 95%', '40+ WPM'],
  },
  {
    id: 'master',
    title: 'Master Typist Certificate',
    subtitle: 'Elite speed and consistency',
    requirements: ['60+ WPM', 'Accuracy ≥ 97%', '30-day streak'],
  },
];

async function getMetrics(): Promise<CertificateMetrics & { progress: LearningProgress }> {
  const [learningProgress, streakDays] = await Promise.all([
    getLearningProgress(),
    getStorage('streakDays'),
  ]);

  const wpm = getOverallBestWPM(learningProgress);
  const accuracy = Math.max(
    getTrackAverageAccuracy(learningProgress, 'advanced'),
    getTrackAverageAccuracy(learningProgress, 'intermediate'),
    getTrackAverageAccuracy(learningProgress, 'beginner')
  );

  return {
    progress: learningProgress,
    wpm,
    accuracy,
    streak: Math.max(streakDays ?? 0, learningProgress.learningStreak ?? 0),
  };
}

function checkEligibility(
  cert: CertificateDefinition,
  progress: LearningProgress,
  metrics: CertificateMetrics
): { eligible: boolean; missing: string[] } {
  const missing: string[] = [];

  switch (cert.id) {
    case 'beginner': {
      if (!isTrackComplete(progress, 'beginner')) missing.push('Complete all Beginner lessons');
      const acc = getTrackAverageAccuracy(progress, 'beginner');
      if (acc < 85) missing.push(`Accuracy ≥ 85% (current: ${acc}%)`);
      break;
    }
    case 'intermediate': {
      if (!isTrackComplete(progress, 'intermediate')) missing.push('Complete all Intermediate lessons');
      const acc = getTrackAverageAccuracy(progress, 'intermediate');
      if (acc < 90) missing.push(`Accuracy ≥ 90% (current: ${acc}%)`);
      if (metrics.wpm < 25) missing.push(`25+ WPM (current: ${metrics.wpm})`);
      break;
    }
    case 'advanced': {
      if (!isTrackComplete(progress, 'advanced')) missing.push('Complete all Advanced lessons');
      const acc = getTrackAverageAccuracy(progress, 'advanced');
      if (acc < 95) missing.push(`Accuracy ≥ 95% (current: ${acc}%)`);
      if (metrics.wpm < 40) missing.push(`40+ WPM (current: ${metrics.wpm})`);
      break;
    }
    case 'master': {
      if (metrics.wpm < 60) missing.push(`60+ WPM (current: ${metrics.wpm})`);
      if (metrics.accuracy < 97) missing.push(`Accuracy ≥ 97% (current: ${metrics.accuracy}%)`);
      if (metrics.streak < 30) missing.push(`30-day streak (current: ${metrics.streak})`);
      break;
    }
  }

  return { eligible: missing.length === 0, missing };
}

export async function getCertificateStatuses(): Promise<CertificateStatus[]> {
  const { progress, wpm, accuracy, streak } = await getMetrics();

  return CERTIFICATE_DEFINITIONS.map((cert) => {
    const { eligible, missing } = checkEligibility(cert, progress, { wpm, accuracy, streak });
    return {
      ...cert,
      eligible,
      earned: progress.earnedCertificates.includes(cert.id),
      missing,
    };
  });
}

export function generateCertificateId(serial: number): string {
  const year = new Date().getFullYear();
  return `TA-${year}-${String(serial).padStart(6, '0')}`;
}

export async function issueCertificate(
  level: CertificateLevel
): Promise<{ certificateId: string } | { error: string }> {
  const statuses = await getCertificateStatuses();
  const status = statuses.find((s) => s.id === level);
  if (!status) return { error: 'Unknown certificate.' };
  if (!status.eligible) return { error: 'Requirements not met yet.' };

  const progress = await getLearningProgress();
  if (progress.earnedCertificates.includes(level)) {
    const existingId = progress.certificateIds[level];
    if (existingId) return { certificateId: existingId };
    return { certificateId: generateCertificateId(Math.max(1, (progress.nextCertificateSerial ?? 1) - 1)) };
  }

  const certificateId = generateCertificateId(progress.nextCertificateSerial ?? 1);
  await saveLearningProgress({
    ...progress,
    earnedCertificates: [...progress.earnedCertificates, level],
    certificateIds: { ...progress.certificateIds, [level]: certificateId },
    nextCertificateSerial: (progress.nextCertificateSerial ?? 1) + 1,
  });

  return { certificateId };
}

export async function downloadCertificatePdf(
  level: CertificateLevel,
  certificateId?: string
): Promise<void> {
  const [{ progress, wpm, accuracy, streak }, statuses] = await Promise.all([
    getMetrics(),
    getCertificateStatuses(),
  ]);

  const cert = CERTIFICATE_DEFINITIONS.find((c) => c.id === level)!;
  const status = statuses.find((s) => s.id === level);
  if (!status?.eligible && !status?.earned) {
    throw new Error('Certificate requirements not met.');
  }

  const id =
    certificateId ??
    progress.certificateIds[level] ??
    generateCertificateId(Math.max(1, (progress.nextCertificateSerial ?? 1) - 1));
  const userName = progress.userName || 'Typist';
  const dateStr = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();

  doc.setDrawColor(37, 99, 235);
  doc.setLineWidth(1.2);
  doc.rect(10, 10, w - 20, h - 20);
  doc.setLineWidth(0.4);
  doc.rect(14, 14, w - 28, h - 28);

  doc.setFillColor(37, 99, 235);
  doc.roundedRect(w / 2 - 12, 22, 24, 24, 4, 4, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('T', w / 2, 38, { align: 'center' });

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(28);
  doc.text('Type Anywhere', w / 2, 58, { align: 'center' });

  doc.setFontSize(14);
  doc.setTextColor(100, 116, 139);
  doc.text('Certificate of Achievement', w / 2, 66, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(37, 99, 235);
  doc.text(cert.title, w / 2, 78, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.setTextColor(51, 65, 85);
  doc.text('This certifies that', w / 2, 92, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(26);
  doc.setTextColor(15, 23, 42);
  doc.text(userName, w / 2, 104, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.setTextColor(51, 65, 85);
  doc.text(`has demonstrated ${cert.subtitle.toLowerCase()}`, w / 2, 114, { align: 'center' });

  doc.setFontSize(11);
  doc.text(`WPM: ${wpm}`, w / 2 - 50, 128, { align: 'center' });
  doc.text(`Accuracy: ${accuracy}%`, w / 2, 128, { align: 'center' });
  doc.text(`Streak: ${streak} days`, w / 2 + 50, 128, { align: 'center' });

  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(`Issued: ${dateStr}`, w / 2, 140, { align: 'center' });
  doc.text(`Certificate ID: ${id}`, w / 2, 147, { align: 'center' });

  doc.setDrawColor(226, 232, 240);
  doc.line(w / 2 - 40, h - 38, w / 2 + 40, h - 38);
  doc.setFontSize(9);
  doc.text('Authorized Signature', w / 2, h - 32, { align: 'center' });

  doc.save(`TypeAnywhere-${level}-certificate.pdf`);
}

export async function shareCertificateAchievement(level: CertificateLevel): Promise<boolean> {
  const [{ wpm, accuracy, streak, progress }, statuses] = await Promise.all([
    getMetrics(),
    getCertificateStatuses(),
  ]);
  const cert = CERTIFICATE_DEFINITIONS.find((c) => c.id === level);
  const status = statuses.find((s) => s.id === level);
  if (!cert || (!status?.eligible && !status?.earned)) return false;

  const text = `I earned the ${cert.title} on Type Anywhere! WPM: ${wpm} · Accuracy: ${accuracy}% · Streak: ${streak} days — ${progress.userName}`;

  if (navigator.share) {
    try {
      await navigator.share({ title: cert.title, text });
      return true;
    } catch {
      // fall through to clipboard
    }
  }

  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
