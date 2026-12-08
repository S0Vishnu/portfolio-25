import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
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
  const [settled, setSettled] = useState(false);
  const [phase, setPhase] = useState<'wrapped' | 'open' | 'closing'>(
    reducedMotion() ? 'open' : 'wrapped',
  );
  const [frame, setFrame] = useState(0);

  const box = phase === 'open' ? openBox() : measureAnchor(anchorRef.current);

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
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    let pdf: { destroy: () => Promise<void> } | null = null;
    let renderTask: { cancel: () => void; promise: Promise<unknown> } | null = null;

    const draw = async () => {
      const pdfjs = await loadPdfjs();
      const loaded = await pdfjs.getDocument({ url: resumeUrl }).promise;
      pdf = loaded;
      if (cancelled) {
        loaded.destroy();
        return;
      }

      const page = await loaded.getPage(1);
      const base = page.getViewport({ scale: 1 });
      const width = openBox().width;
      const scale = (width / base.width) * Math.min(window.devicePixelRatio || 1, 2);
      const viewport = page.getViewport({ scale });

      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);

      renderTask = page.render({ canvas, viewport });
      await renderTask.promise;
      if (!cancelled) setReady(true);
    };

    draw().catch((error: { name?: string }) => {
      if (!cancelled && error?.name !== 'RenderingCancelledException') setReady(false);
    });

    return () => {
      cancelled = true;
      try {
        renderTask?.cancel();
      } catch {
        // Cancelling rejects the in-flight render.
      }
      const destroy = pdf && (pdf as { destroy?: unknown }).destroy;
      if (typeof destroy === 'function') {
        void Promise.resolve(destroy.call(pdf)).catch(() => undefined);
      }
    };
  }, []);

  const finishClose = () => {
    if (closedRef.current) return;
    closedRef.current = true;
    window.clearTimeout(closeTimer.current);
    onClose();
  };

  const requestClose = () => {
    if (closingRef.current) return;
    closingRef.current = true;
    setSettled(false);
    if (reducedMotion()) {
      finishClose();
      return;
    }
    setPhase('closing');
    closeTimer.current = window.setTimeout(finishClose, 700);
  };

  const onSheetTransitionEnd = (event: React.TransitionEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || event.propertyName !== 'width') return;
    if (phase === 'open') setSettled(true);
    if (phase === 'closing') finishClose();
  };

  const downloadResume = () => {
    const link = document.createElement('a');
    link.href = resumeUrl;
    link.download = 'Vishnu Resume.pdf';
    link.click();
  };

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
      </div>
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
