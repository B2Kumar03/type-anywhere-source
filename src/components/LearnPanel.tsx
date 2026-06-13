import { useCallback, useState } from 'react';
import {
  LearningProgress,
  getLessonProgressPercent,
  isLessonCompleted,
  startLearningCourse,
  setCurrentLesson,
  getCompletedCount,
} from '../utils/learning';
import { launchLessonOnActiveTab } from '../utils/lessonLaunch';
import { ALL_LESSONS, getLessonById, LESSON_TRACKS, Lesson } from '../data/lessons';
import { GamificationBar } from './GamificationBar';
import { IconBook, IconCheck, IconChevronRight, IconPlay } from './Icons';

interface LearnPanelProps {
  progress: LearningProgress;
  onProgressChange: () => void;
  onError: (msg: string) => void;
}

function difficultyClass(difficulty: string): string {
  return `learn-difficulty learn-difficulty-${difficulty}`;
}

export function LearnPanel({ progress, onProgressChange, onError }: LearnPanelProps) {
  const [busy, setBusy] = useState<string | null>(null);

  const hasCompletedAny = progress.completedLessons.length > 0;
  const currentLesson = progress.currentLessonId
    ? getLessonById(progress.currentLessonId)
    : ALL_LESSONS[0];
  const currentProgress = currentLesson
    ? getLessonProgressPercent(progress, currentLesson.id)
    : 0;

  const launchLesson = useCallback(
    async (lesson: Lesson) => {
      setBusy(lesson.id);
      onError('');
      try {
        await setCurrentLesson(lesson.id);
        const result = await launchLessonOnActiveTab(lesson.id);
        if (result.success) {
          window.close();
        } else {
          onError(result.error ?? 'Could not start lesson. Open a website tab and try again.');
        }
      } catch {
        onError('Could not connect to the page. Open a website tab and try again.');
      } finally {
        setBusy(null);
      }
    },
    [onError]
  );

  async function handleStartCourse() {
    setBusy('start');
    const updated = await startLearningCourse();
    onProgressChange();
    const lesson = getLessonById(updated.currentLessonId ?? ALL_LESSONS[0].id);
    if (lesson) await launchLesson(lesson);
    setBusy(null);
  }

  return (
    <div className="learn-panel">
      <GamificationBar progress={progress} />

      {!progress.hasStartedLearning && !hasCompletedAny ? (
        <div className="learn-hero-card">
          <div className="learn-hero-icon">
            <IconBook size={28} />
          </div>
          <h2 className="learn-hero-title">Start Your Typing Journey</h2>
          <p className="learn-hero-desc">
            Learn touch typing step-by-step from beginner to advanced.
          </p>
          <button
            className="learn-hero-btn"
            onClick={handleStartCourse}
            disabled={busy === 'start'}
          >
            <IconPlay size={16} />
            Start Beginner Course
          </button>
        </div>
      ) : (
        currentLesson && (
          <div className="learn-continue-card">
            <div className="learn-continue-header">
              <span className="learn-continue-label">Continue Learning</span>
              <span className="learn-continue-count">
                {getCompletedCount(progress)}/{ALL_LESSONS.length} lessons
              </span>
            </div>
            <h3 className="learn-continue-title">{currentLesson.title}</h3>
            <div className="learn-continue-progress">
              <div className="learn-continue-bar">
                <div
                  className="learn-continue-fill"
                  style={{ width: `${currentProgress}%` }}
                />
              </div>
              <span className="learn-continue-pct">{currentProgress}%</span>
            </div>
            <button
              className="learn-continue-btn"
              onClick={() => launchLesson(currentLesson)}
              disabled={busy === currentLesson.id}
            >
              Continue
              <IconChevronRight size={16} />
            </button>
          </div>
        )
      )}

      {LESSON_TRACKS.map((track) => (
        <section key={track.id} className="learn-track">
          <h3 className="learn-track-title">{track.label}</h3>
          <div className="learn-lessons">
            {track.lessons.map((lesson) => {
              const completed = isLessonCompleted(progress, lesson.id);
              const pct = getLessonProgressPercent(progress, lesson.id);

              return (
                <article key={lesson.id} className="learn-lesson-card">
                  <div className="learn-lesson-main">
                    <div className="learn-lesson-head">
                      <h4 className="learn-lesson-title">{lesson.title}</h4>
                      {completed && (
                        <span className="learn-lesson-done" aria-label="Completed">
                          <IconCheck size={14} />
                        </span>
                      )}
                    </div>
                    <p className="learn-lesson-desc">{lesson.description}</p>
                    <div className="learn-lesson-meta">
                      <span className={difficultyClass(lesson.difficulty)}>
                        {lesson.difficulty}
                      </span>
                      <span className="learn-lesson-xp">+{lesson.xpReward} XP</span>
                    </div>
                    <div className="learn-lesson-progress">
                      <div className="learn-lesson-bar">
                        <div
                          className="learn-lesson-fill"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="learn-lesson-pct">{pct}%</span>
                    </div>
                  </div>
                  <button
                    className="learn-lesson-btn"
                    onClick={() => launchLesson(lesson)}
                    disabled={busy === lesson.id}
                    aria-label={`Start ${lesson.title}`}
                  >
                    <IconPlay size={14} />
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
