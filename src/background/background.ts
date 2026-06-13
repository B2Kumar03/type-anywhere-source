// Background service worker — Manifest V3

import { buildLessonLaunchPayload } from '../utils/lessonLaunch';
import { sendToInjectableTab, sendToTab, findInjectableTab } from '../utils/tabMessaging';
import { isInjectableUrl } from '../utils/messaging';
import { saveSessionStats, SessionSnapshot } from '../utils/storage';
import { recordLessonCompletion } from '../utils/learning';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'practice-selected',
    title: 'Practice Typing This Text',
    contexts: ['selection'],
  });
});

async function sendToActiveTab(
  message: { type: string; payload?: ReturnType<typeof buildLessonLaunchPayload> }
): Promise<{ success: boolean; error?: string }> {
  if (message.type === 'START_LESSON' && message.payload?.lessonId) {
    const resolved = buildLessonLaunchPayload(message.payload.lessonId);
    if (resolved) {
      message = { ...message, payload: { ...resolved, ...message.payload } };

      if (resolved.source === 'static' && resolved.text) {
        const tab = await findInjectableTab();
        if (tab?.id) {
          const legacyResult = await sendToTab(tab.id, {
            type: 'PRACTICE_SELECTED_TEXT',
            text: resolved.text,
            lessonId: resolved.lessonId,
            title: resolved.title,
          });
          if (legacyResult.success) return legacyResult;
        }
      }
    }
  }

  return sendToInjectableTab(message);
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== 'practice-selected' || !info.selectionText || !tab?.id) return;
  if (!isInjectableUrl(tab.url)) return;

  await sendToTab(tab.id, {
    type: 'PRACTICE_SELECTED_TEXT',
    text: info.selectionText,
  });
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'GET_STORAGE') {
    chrome.storage.local.get(message.key, (result) => {
      sendResponse(result[message.key]);
    });
    return true;
  }

  if (message.type === 'SET_STORAGE') {
    chrome.storage.local.set({ [message.key]: message.value }, () => {
      sendResponse(true);
    });
    return true;
  }

  if (message.type === 'OPEN_OVERLAY' || message.type === 'PRACTICE_CODE' || message.type === 'START_LESSON') {
    sendToActiveTab(message).then(sendResponse);
    return true;
  }

  if (message.type === 'RECORD_LESSON') {
    recordLessonCompletion(message.payload)
      .then((result) => sendResponse({ success: true, result }))
      .catch((err: Error) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (message.type === 'RECORD_SESSION') {
    saveSessionStats(message.payload as SessionSnapshot)
      .then(() => sendResponse({ success: true }))
      .catch((err: Error) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  sendResponse({ success: false, error: 'Unknown message type.' });
  return false;
});
