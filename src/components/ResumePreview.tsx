import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import resumeUrl from '../assets/files/Vishnu Resume.pdf?url';
import '../styles/ResumePreview.css';

let pdfjsReady: Promise<typeof import('pdfjs-dist')> | null = null;

const loadPdfjs = () => {
  if (!pdfjsReady) {
    pdfjsReady = (async () => {
      const pdfjs = await import('pdfjs-dist');
      const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
      return pdfjs;
    })();
  }
  return pdfjsReady;
};

const PAGE_RATIO = 1656.59 / 780;

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type Box = {
  top: number;
  left: number;
  width: number;
  height: number;
  radius: number;
};

const measureAnchor = (anchor: HTMLElement | null): Box => {
  const rect = anchor?.getBoundingClientRect();
  if (!rect || rect.width < 2) {
    return {
      top: window.innerHeight - 72,
      left: window.innerWidth / 2 - 70,
      width: 140,
      height: 44,
      radius: 999,
    };
  }
  return {
    top: rect.top,
    left: rect.left,
    width: rect.width,
    height: rect.height,
    radius: 999,
  };
};

const boxesMatch = (a: Box, b: Box) =>
  a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height && a.radius === b.radius;

const openBox = (): Box => {
  const margin = 28;
  const width = Math.min(760, window.innerWidth - margin * 2);
  const height = Math.min(window.innerHeight - margin * 2, width * PAGE_RATIO);
  return {
    top: (window.innerHeight - height) / 2,
    left: (window.innerWidth - width) / 2,
    width,
    height,
    radius: 16,
  };
};

type ResumePreviewProps = {
  anchorRef: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
};

const ResumePreview = ({ anchorRef, onClose }: ResumePreviewProps) => {
  const sheetRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const closeTimer = useRef(0);
  const closingRef = useRef(false);
  const closedRef = useRef(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [settled, setSettled] = useState(false);
  const [phase, setPhase] = useState<'wrapped' | 'open' | 'closing'>(
    reducedMotion() ? 'open' : 'wrapped',
  );
  const [frame, setFrame] = useState(0);
  const [scrollMetrics, setScrollMetrics] = useState({ top: 0, view: 1, full: 1 });
  const [anchorBox, setAnchorBox] = useState<Box | null>(null);
  const renderWidth = Math.round(openBox().width);

  const rememberAnchor = useCallback(() => {
    const next = measureAnchor(anchorRef.current);
    setAnchorBox((current) => (current && boxesMatch(current, next) ? current : next));
  }, [anchorRef]);

  useLayoutEffect(() => {
    rememberAnchor();
  }, [rememberAnchor]);

  useLayoutEffect(() => {
    if (reducedMotion()) return;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setPhase('open'));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, []);

  const finishClose = useCallback(() => {
    if (closedRef.current) return;
    closedRef.current = true;
    window.clearTimeout(closeTimer.current);
    onClose();
  }, [onClose]);

  const requestClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    rememberAnchor();
    setSettled(false);
    if (reducedMotion()) {
      finishClose();
      return;
    }
    setPhase('closing');
    closeTimer.current = window.setTimeout(finishClose, 700);
  }, [finishClose, rememberAnchor]);

  useEffect(() => {
    document.body.classList.add('resume-lock');
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') requestClose();
    };
    document.addEventListener('keydown', onKeyDown);
    const onResize = () => setFrame((value) => value + 1);
    window.addEventListener('resize', onResize);
    return () => {
      document.body.classList.remove('resume-lock');
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      window.clearTimeout(closeTimer.current);
    };
  }, [requestClose]);

  const anchorReady = anchorBox !== null;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!anchorReady || !canvas) return;

    let cancelled = false;
    let loadingTask: { destroy: () => Promise<void> } | null = null;
    let renderTask: { cancel: () => void; promise: Promise<unknown> } | null = null;

    const draw = async () => {
      const pdfjs = await loadPdfjs();
      const task = pdfjs.getDocument({ url: resumeUrl });
      loadingTask = task;
      const loaded = await task.promise;
      if (cancelled) {
        await task.destroy();
        return;
      }

      const page = await loaded.getPage(1);
      const base = page.getViewport({ scale: 1 });
      const pixelRatio = Math.min(Math.max(window.devicePixelRatio || 1, 2), 3);
      const scale = (renderWidth / base.width) * pixelRatio;
      const viewport = page.getViewport({ scale });

      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);

      renderTask = page.render({ canvas, viewport });
      await renderTask.promise;
      if (!cancelled) setReady(true);
    };

    draw().catch((error: { name?: string }) => {
      if (!cancelled && error?.name !== 'RenderingCancelledException') setFailed(true);
    });

    return () => {
      cancelled = true;
      try {
        renderTask?.cancel();
      } catch {
        // Cancelling rejects the in-flight render.
      }
      void loadingTask?.destroy().catch(() => undefined);
    };
  }, [anchorReady, renderWidth]);

  const onSheetTransitionEnd = (event: React.TransitionEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || event.propertyName !== 'width') return;
    if (phase === 'open') setSettled(true);
    if (phase === 'closing') finishClose();
  };

  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet || !settled) return;
    const sync = () => {
      setScrollMetrics({
        top: sheet.scrollTop,
        view: sheet.clientHeight,
        full: sheet.scrollHeight,
      });
    };
    sync();
    sheet.addEventListener('scroll', sync, { passive: true });
    return () => sheet.removeEventListener('scroll', sync);
  }, [settled, frame, phase]);

  const overflow = Math.max(0, scrollMetrics.full - scrollMetrics.view);
  const showScroll = settled && phase === 'open' && overflow > 2;
  const thumbHeight = Math.max(36, (scrollMetrics.view / scrollMetrics.full) * scrollMetrics.view);
  const thumbTravel = Math.max(1, scrollMetrics.view - thumbHeight);
  const thumbTop = (scrollMetrics.top / overflow) * thumbTravel || 0;

  const onThumbPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const sheet = sheetRef.current;
    if (!sheet) return;
    const startY = event.clientY;
    const startTop = sheet.scrollTop;
    const maxScroll = sheet.scrollHeight - sheet.clientHeight;
    const thumb = Math.max(36, (sheet.clientHeight / sheet.scrollHeight) * sheet.clientHeight);
    const travel = Math.max(1, sheet.clientHeight - thumb);
    const target = event.currentTarget;
    target.setPointerCapture(event.pointerId);
    const move = (ev: PointerEvent) => {
      sheet.scrollTop = startTop + ((ev.clientY - startY) / travel) * maxScroll;
    };
    const up = () => {
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', up);
    };
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', up);
  };

  const downloadResume = () => {
    const link = document.createElement('a');
    link.href = resumeUrl;
    link.download = 'Vishnu Resume.pdf';
    link.click();
  };

  if (!anchorBox) return null;
  const box = phase === 'open' ? openBox() : anchorBox;

  return createPortal(
    <div
      className={`resume-preview${phase === 'open' ? ' is-open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Resume"
      data-frame={frame}
    >
      <button
        type="button"
        className="resume-backdrop"
        aria-label="Close resume"
        onClick={requestClose}
      />
      <div
        ref={sheetRef}
        className={`resume-sheet${ready ? ' ready' : ''}${settled ? ' is-settled' : ''}`}
        style={{
          top: box.top,
          left: box.left,
          width: box.width,
          height: box.height,
          borderRadius: box.radius,
        }}
        onTransitionEnd={onSheetTransitionEnd}
      >
        <canvas ref={canvasRef} aria-label="Vishnu resume" />
        {phase === 'open' && !ready && (
          <div className="resume-loader" role="status">
            {failed ? (
              <p>Resume didn’t load. Use download to open the file.</p>
            ) : (
              <span className="resume-loader-spin" aria-hidden="true" />
            )}
            <span className="resume-loader-label">{failed ? 'Resume unavailable' : 'Loading resume'}</span>
          </div>
        )}
      </div>
      {showScroll && (
        <div
          className="resume-scroll"
          style={{ top: box.top, left: box.left + box.width + 6, height: box.height }}
          aria-hidden="true"
        >
          <div
            className="resume-scroll-thumb"
            style={{ height: thumbHeight, transform: `translateY(${thumbTop}px)` }}
            onPointerDown={onThumbPointerDown}
          />
        </div>
      )}
      <button type="button" className="resume-close" onClick={requestClose} aria-label="Close resume">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6l12 12" />
          <path d="M18 6L6 18" />
        </svg>
      </button>
      <button type="button" className="resume-download" onClick={downloadResume}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3v11" />
          <path d="M7 10l5 5 5-5" />
          <path d="M5 21h14" />
        </svg>
        download
      </button>
    </div>,
    document.body,
  );
};

export default ResumePreview;
