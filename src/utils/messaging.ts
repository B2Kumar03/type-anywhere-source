/** URLs where content scripts can run */
export function isInjectableUrl(url: string | undefined): boolean {
  if (!url) return false;
  try {
    const { protocol } = new URL(url);
    return protocol === 'http:' || protocol === 'https:' || protocol === 'file:';
  } catch {
    return false;
  }
}

export const CONTENT_SCRIPT_PATH = 'content/content.js';
