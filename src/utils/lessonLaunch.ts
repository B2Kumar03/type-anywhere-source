import { getLessonById, Lesson } from '../data/lessons';

export interface LessonLaunchPayload {
  lessonId: string;
  title: string;
  source: Lesson['source'];
  text?: string;
  isCode: boolean;
}

/** Build the message payload for launching a lesson on the active tab */
export function buildLessonLaunchPayload(lessonId: string): LessonLaunchPayload | null {
  const lesson = getLessonById(lessonId);
  if (!lesson) return null;

  return {
    lessonId: lesson.id,
    title: lesson.title,
    source: lesson.source,
    text: lesson.source === 'static' ? lesson.text : undefined,
    isCode: lesson.source === 'code',
  };
}

export async function launchLessonOnActiveTab(
  lessonId: string
): Promise<{ success: boolean; error?: string }> {
  const payload = buildLessonLaunchPayload(lessonId);
  if (!payload) {
    return { success: false, error: 'Lesson not found.' };
  }

  try {
    const response = await chrome.runtime.sendMessage({
      type: 'START_LESSON',
      payload,
    });
    if (response?.success) return { success: true };
    return {
      success: false,
      error:
        response?.error ??
        'Could not start lesson. Open a website tab (e.g. google.com) and try again.',
    };
  } catch {
    return {
      success: false,
      error: 'Could not connect to the page. Open a website tab and try again.',
    };
  }
}
