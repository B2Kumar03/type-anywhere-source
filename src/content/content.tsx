import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { useTypingStore, getTypingStoreState } from '../store/typingStore';
import { Overlay } from './overlay';
import { FloatingActionButton } from './FloatingActionButton';
import { getStorage } from '../utils/storage';
import { typingSound } from '../utils/typingSound';
import { extractCodeBlocks, getPageTitle, extractReadableText } from '../utils/extractReadableText';
import { getLessonById } from '../data/lessons';
import type { LessonLaunchPayload } from '../utils/lessonLaunch';
import '../styles/content.css';

const FAB_HOST_ID = 'type-anywhere-fab';
const OVERLAY_HOST_ID = 'type-anywhere-overlay';
const HANDLER_KEY = '__typeAnywhereMessageHandler';

function mountFAB() {
  if (document.getElementById(FAB_HOST_ID)) return;
  const host = document.createElement('div');
  host.id = FAB_HOST_ID;
  document.body.appendChild(host);
  createRoot(host).render(
    <StrictMode>
      <FloatingActionButton />
    </StrictMode>
  );
}

function mountOverlay() {
  if (document.getElementById(OVERLAY_HOST_ID)) return;
  const host = document.createElement('div');
  host.id = OVERLAY_HOST_ID;
  document.body.appendChild(host);
  createRoot(host).render(
    <StrictMode>
      <Overlay />
    </StrictMode>
  );
}

function resolveLessonText(payload: LessonLaunchPayload): { text: string; isCode: boolean } {
  const lesson = getLessonById(payload.lessonId);
  let text = payload.text ?? lesson?.text ?? '';
  let isCode = payload.isCode;

  if (payload.source === 'page') {
    text = extractReadableText() || text;
  } else if (payload.source === 'code') {
    const blocks = extractCodeBlocks();
    text = blocks[0] ?? text ?? lesson?.text ?? '';
    isCode = true;
  }

  return { text: text.trim(), isCode };
}

function handleMessage(
  message: {
    type: string;
    text?: string;
    title?: string;
    lessonId?: string;
    payload?: LessonLaunchPayload;
  },
  sendResponse: (response: { success: boolean; error?: string; ready?: boolean }) => void
) {
  if (message.type === 'PING') {
    sendResponse({ success: true, ready: true });
    return;
  }

  const store = getTypingStoreState();
  const title = message.title ?? getPageTitle();

  try {
    if (message.type === 'PRACTICE_SELECTED_TEXT' && message.text) {
      store.openOverlay(message.text.trim(), title, false, message.lessonId ?? null);
    } else if (message.type === 'PRACTICE_CODE') {
      const blocks = extractCodeBlocks();
      if (blocks.length === 0) {
        sendResponse({ success: false, error: 'No code blocks found on this page.' });
        return;
      }
      store.openOverlay(blocks[0], title, true);
    } else if (message.type === 'START_LESSON' && message.payload?.lessonId) {
      const payload = message.payload;
      const { text, isCode } = resolveLessonText(payload);

      if (!text) {
        sendResponse({
          success: false,
          error:
            payload.source === 'page'
              ? 'No readable content on this page. Try another website.'
              : 'No lesson content available.',
        });
        return;
      }

      store.openOverlay(text, payload.title, isCode, payload.lessonId);
    } else if (message.type === 'OPEN_OVERLAY') {
      const text = extractReadableText();
      store.openOverlay(text || 'No readable content found on this page.', title);
    } else {
      sendResponse({ success: false, error: 'Unknown message type.' });
      return;
    }

    sendResponse({ success: true });
  } catch {
    sendResponse({ success: false, error: 'Failed to open typing overlay.' });
  }
}

function setupMessageListener() {
  const win = window as unknown as Record<string, unknown>;

  const existingHandler = win[HANDLER_KEY] as
    | ((
        message: unknown,
        sender: chrome.runtime.MessageSender,
        sendResponse: (response: unknown) => void
      ) => boolean)
    | undefined;

  if (existingHandler) {
    chrome.runtime.onMessage.removeListener(existingHandler);
  }

  const handler = (
    message: {
      type: string;
      text?: string;
      title?: string;
      lessonId?: string;
      payload?: LessonLaunchPayload;
    },
    _sender: chrome.runtime.MessageSender,
    sendResponse: (response: { success: boolean; error?: string; ready?: boolean }) => void
  ) => {
    handleMessage(message, sendResponse);
    return true;
  };

  win[HANDLER_KEY] = handler;
  chrome.runtime.onMessage.addListener(handler);
}

function bootstrap() {
  setupMessageListener();
  mountFAB();
  mountOverlay();
}

bootstrap();

getStorage('theme').then((theme) => {
  useTypingStore.getState().setTheme(theme || 'light');
});

getStorage('typingSoundEnabled').then((enabled) => {
  typingSound.setEnabled(enabled !== false);
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes.theme) {
    useTypingStore.getState().setTheme(changes.theme.newValue || 'light');
  }
  if (changes.typingSoundEnabled) {
    typingSound.setEnabled(changes.typingSoundEnabled.newValue !== false);
  }
});
