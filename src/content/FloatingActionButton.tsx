import { useState, useRef, useEffect, useCallback } from 'react';
import { useTypingStore } from '../store/typingStore';
import { getStorage, setStorage } from '../utils/storage';
import { extractReadableText, getPageTitle } from '../utils/extractReadableText';
import { BrandMark } from '../components/BrandIcon';
import { IconX } from '../components/Icons';

export function FloatingActionButton() {
  const { openOverlay, theme } = useTypingStore();
  const [visible, setVisible] = useState(true);
  const [pos, setPos] = useState({ x: window.innerWidth - 72, y: window.innerHeight - 72 });
  const [isDragging, setIsDragging] = useState(false);
  const [hasMoved, setHasMoved] = useState(false);
  const [tooltip, setTooltip] = useState(false);
  const dragStart = useRef<{ mx: number; my: number; bx: number; by: number } | null>(null);

  useEffect(() => {
    getStorage('fabVisible').then((v) => setVisible(v !== false));
    getStorage('fabPosition').then((saved) => {
      if (saved && saved.x && saved.y) {
        const x = Math.min(Math.max(saved.x, 0), window.innerWidth - 56);
        const y = Math.min(Math.max(saved.y, 0), window.innerHeight - 56);
        setPos({ x, y });
      }
    });

    const onStorageChanged = (
      changes: { fabVisible?: chrome.storage.StorageChange },
      area: string
    ) => {
      if (area !== 'local' || !changes.fabVisible) return;
      setVisible(changes.fabVisible.newValue !== false);
    };

    chrome.storage.onChanged.addListener(onStorageChanged);
    return () => chrome.storage.onChanged.removeListener(onStorageChanged);
  }, []);

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.ta-fab-dismiss')) return;
    e.preventDefault();
    setIsDragging(true);
    setHasMoved(false);
    dragStart.current = { mx: e.clientX, my: e.clientY, bx: pos.x, by: pos.y };
  }, [pos]);

  useEffect(() => {
    if (!isDragging) return;
    const onMove = (e: MouseEvent) => {
      if (!dragStart.current) return;
      const dx = e.clientX - dragStart.current.mx;
      const dy = e.clientY - dragStart.current.my;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) setHasMoved(true);
      const newX = Math.min(Math.max(dragStart.current.bx + dx, 0), window.innerWidth - 56);
      const newY = Math.min(Math.max(dragStart.current.by + dy, 0), window.innerHeight - 56);
      setPos({ x: newX, y: newY });
    };
    const onUp = () => {
      setIsDragging(false);
      setStorage('fabPosition', pos);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [isDragging, pos]);

  const handleClick = () => {
    if (hasMoved) return;
    const text = extractReadableText();
    const title = getPageTitle();
    openOverlay(text || 'No readable content found on this page.', title);
  };

  async function dismissFab(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setVisible(false);
    await setStorage('fabVisible', false);
  }

  if (!visible) return null;

  return (
    <div className={`ta-root ${theme}`}>
      <div
        className={`ta-fab-wrap ${isDragging ? 'ta-fab-wrap-dragging' : ''}`}
        style={{ left: pos.x, top: pos.y }}
        onMouseEnter={() => setTooltip(true)}
        onMouseLeave={() => setTooltip(false)}
      >
        <button
          type="button"
          className="ta-fab-dismiss"
          onClick={dismissFab}
          aria-label="Hide floating button"
          title="Hide floating button"
        >
          <IconX size={10} />
        </button>
        <button
          type="button"
          className={`ta-fab ${isDragging ? 'ta-fab-dragging' : ''}`}
          onMouseDown={onMouseDown}
          onClick={handleClick}
          aria-label="Open Type Anywhere"
        >
          <BrandMark size={22} />
        </button>
        {tooltip && !isDragging && (
          <div className="ta-fab-tooltip">Type Anywhere</div>
        )}
      </div>
    </div>
  );
}
