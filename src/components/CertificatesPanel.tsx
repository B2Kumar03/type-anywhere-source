import { useEffect, useState } from 'react';
import {
  CertificateLevel,
  CertificateStatus,
  downloadCertificatePdf,
  getCertificateStatuses,
  issueCertificate,
  shareCertificateAchievement,
} from '../utils/certificates';
import { setUserName } from '../utils/learning';
import { IconAward, IconDownload, IconShare, IconCheck } from './Icons';

interface CertificatesPanelProps {
  userName: string;
  onUserNameChange: () => void;
}

export function CertificatesPanel({ userName, onUserNameChange }: CertificatesPanelProps) {
  const [statuses, setStatuses] = useState<CertificateStatus[]>([]);
  const [name, setName] = useState(userName);
  const [busy, setBusy] = useState<CertificateLevel | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    refresh();
  }, []);

  async function refresh() {
    setStatuses(await getCertificateStatuses());
  }

  async function handleDownload(level: CertificateLevel) {
    setBusy(level);
    setMessage(null);
    try {
      const issued = await issueCertificate(level);
      if ('error' in issued) {
        setMessage(issued.error);
        return;
      }
      await downloadCertificatePdf(level, issued.certificateId);
      await refresh();
      onUserNameChange();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Download failed.');
    } finally {
      setBusy(null);
    }
  }

  async function handleShare(level: CertificateLevel) {
    setBusy(level);
    const ok = await shareCertificateAchievement(level);
    setMessage(ok ? 'Achievement copied to clipboard!' : 'Could not share achievement.');
    setBusy(null);
  }

  async function saveName() {
    await setUserName(name);
    onUserNameChange();
  }

  return (
    <div className="cert-panel">
      <div className="cert-name-card">
        <label className="cert-name-label" htmlFor="cert-user-name">
          Name on certificate
        </label>
        <div className="cert-name-row">
          <input
            id="cert-user-name"
            className="cert-name-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
          />
          <button className="cert-name-save" onClick={saveName}>
            Save
          </button>
        </div>
      </div>

      {message && (
        <div className="cert-message" role="status">
          {message}
        </div>
      )}

      <div className="cert-list">
        {statuses.map((cert) => (
          <article
            key={cert.id}
            className={`cert-card ${cert.earned ? 'cert-card-earned' : cert.eligible ? 'cert-card-ready' : ''}`}
          >
            <div className="cert-card-icon">
              {cert.earned ? <IconCheck size={22} /> : <IconAward size={22} />}
            </div>
            <div className="cert-card-body">
              <h3 className="cert-card-title">{cert.title}</h3>
              <p className="cert-card-sub">{cert.subtitle}</p>
              <ul className="cert-reqs">
                {cert.requirements.map((req) => (
                  <li key={req}>{req}</li>
                ))}
              </ul>
              {!cert.eligible && !cert.earned && cert.missing.length > 0 && (
                <p className="cert-missing">
                  {cert.missing.slice(0, 2).join(' · ')}
                </p>
              )}
              {(cert.eligible || cert.earned) && (
                <div className="cert-actions">
                  <button
                    className="cert-btn cert-btn-primary"
                    onClick={() => handleDownload(cert.id)}
                    disabled={busy === cert.id}
                  >
                    <IconDownload size={14} />
                    Download PDF
                  </button>
                  <button
                    className="cert-btn cert-btn-secondary"
                    onClick={() => handleShare(cert.id)}
                    disabled={busy === cert.id}
                  >
                    <IconShare size={14} />
                    Share
                  </button>
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
