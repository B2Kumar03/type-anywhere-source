import { getXpProgress } from '../utils/learning';
import { LearningProgress } from '../types/learning';
import { IconFlame, IconStar } from './Icons';

interface GamificationBarProps {
  progress: LearningProgress;
}

export function GamificationBar({ progress }: GamificationBarProps) {
  const xpInfo = getXpProgress(progress.xp);

  return (
    <div className="learn-gamification">
      <div className="learn-gamification-top">
        <div className="learn-level-badge">
          <IconStar size={14} />
          <span>Level {xpInfo.level}</span>
        </div>
        <div className="learn-streak-badge">
          <IconFlame size={12} />
          <span>{progress.learningStreak} day streak</span>
        </div>
      </div>

      <div className="learn-xp-bar-wrap">
        <div className="learn-xp-labels">
          <span>{progress.xp} XP</span>
          <span>
            {xpInfo.current}/{xpInfo.needed} to Level {xpInfo.level + 1}
          </span>
        </div>
        <div className="learn-xp-bar">
          <div className="learn-xp-fill" style={{ width: `${xpInfo.percent}%` }} />
        </div>
      </div>

      <p className="learn-next-reward">
        Next reward: <strong>{xpInfo.nextReward}</strong>
      </p>
    </div>
  );
}
