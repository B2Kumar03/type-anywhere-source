export function extractReadableText(): string {
  // Remove unwanted elements
  const ignoreSelectors = [
    'script', 'style', 'noscript', 'svg', 'canvas', 'iframe',
    'nav', 'header', 'footer', 'aside',
    '[role="navigation"]', '[role="banner"]', '[role="complementary"]',
    '.nav', '.navbar', '.navigation', '.sidebar', '.advertisement',
    '.ads', '.ad', '.cookie', '.popup', '.modal-overlay',
    '[aria-hidden="true"]', '[hidden]',
  ];

  const cloned = document.body.cloneNode(true) as HTMLElement;
  ignoreSelectors.forEach((sel) => {
    cloned.querySelectorAll(sel).forEach((el) => el.remove());
  });

  // Priority content selectors
  const prioritySelectors = [
    'article',
    '[role="main"]',
    'main',
    '.post-content',
    '.article-content',
    '.entry-content',
    '.post-body',
    '.content-body',
    '.markdown-body',
    '.prose',
    '.documentation',
    '.doc-content',
    '#content',
    '#main-content',
  ];

  let textContent = '';

  for (const sel of prioritySelectors) {
    const el = cloned.querySelector(sel);
    if (el) {
      textContent = extractTextFromElement(el);
      if (textContent.length > 200) break;
    }
  }

  if (textContent.length < 200) {
    textContent = extractTextFromElement(cloned);
  }

  return cleanText(textContent);
}

function extractTextFromElement(el: Element): string {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) => {
      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      const style = window.getComputedStyle(parent);
      if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
        return NodeFilter.FILTER_REJECT;
      }
      const tag = parent.tagName.toLowerCase();
      if (['script', 'style', 'noscript'].includes(tag)) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  const texts: string[] = [];
  let node: Node | null;
  while ((node = walker.nextNode())) {
    const text = node.textContent?.trim();
    if (text && text.length > 1) texts.push(text);
  }
  return texts.join(' ');
}

function cleanText(text: string): string {
  return text
    .replace(/\s+/g, ' ')
    .replace(/[^\x20-\x7E\u00A0-\u024F]/g, '') // Keep basic Latin + extended
    .trim()
    .substring(0, 5000); // Max 5000 chars for performance
}

export function extractCodeBlocks(): string[] {
  const codeBlocks: string[] = [];
  document.querySelectorAll('pre, code').forEach((el) => {
    const text = el.textContent?.trim();
    if (text && text.length > 50) {
      codeBlocks.push(text.substring(0, 1000));
    }
  });
  return codeBlocks;
}

export function getPageTitle(): string {
  return document.title || window.location.hostname;
}
