import { isInjectableUrl, CONTENT_SCRIPT_PATH } from './messaging';

export async function findInjectableTab(): Promise<chrome.tabs.Tab | undefined> {
  const [active] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (active?.id && isInjectableUrl(active.url)) return active;

  const windowTabs = await chrome.tabs.query({ lastFocusedWindow: true });
  const injectable = windowTabs.filter((t) => t.id && isInjectableUrl(t.url));

  if (injectable.length === 0) return undefined;

  return injectable[injectable.length - 1];
}

export async function injectContentScript(tabId: number): Promise<void> {
  await chrome.scripting.executeScript({
    target: { tabId },
    files: [CONTENT_SCRIPT_PATH],
  });
}

export async function pingTab(tabId: number): Promise<boolean> {
  try {
    const response = await chrome.tabs.sendMessage(tabId, { type: 'PING' });
    return response?.ready === true;
  } catch {
    return false;
  }
}

export async function ensureContentScriptReady(tabId: number): Promise<boolean> {
  if (await pingTab(tabId)) return true;

  try {
    await injectContentScript(tabId);
  } catch {
    return false;
  }

  for (let i = 0; i < 6; i++) {
    await new Promise((r) => setTimeout(r, 150 * (i + 1)));
    if (await pingTab(tabId)) return true;
  }

  return false;
}

export async function sendToTab(
  tabId: number,
  message: object
): Promise<{ success: boolean; error?: string }> {
  const ready = await ensureContentScriptReady(tabId);
  if (!ready) {
    return {
      success: false,
      error: 'Could not connect to this page. Refresh the tab and try again.',
    };
  }

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await chrome.tabs.sendMessage(tabId, message);
      if (response?.success === false) {
        const err = response.error ?? 'Could not open typing overlay.';
        if (attempt < 2) {
          await injectContentScript(tabId);
          await new Promise((r) => setTimeout(r, 200 * (attempt + 1)));
          continue;
        }
        return { success: false, error: err };
      }
      if (response?.success === true) return { success: true };
    } catch {
      if (attempt < 2) {
        await injectContentScript(tabId);
        await new Promise((r) => setTimeout(r, 200 * (attempt + 1)));
        continue;
      }
    }
  }

  return {
    success: false,
    error: 'Could not connect to this page. Refresh the tab and try again.',
  };
}

export async function sendToInjectableTab(
  message: object
): Promise<{ success: boolean; error?: string }> {
  const tab = await findInjectableTab();

  if (!tab?.id) {
    return { success: false, error: 'No active tab found. Open a website and try again.' };
  }

  if (!isInjectableUrl(tab.url)) {
    return {
      success: false,
      error: 'Open a regular website (http/https) in your browser tab, then try again.',
    };
  }

  return sendToTab(tab.id, message);
}
