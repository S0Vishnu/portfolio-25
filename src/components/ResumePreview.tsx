import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import resumeUrl from '../assets/files/Vishnu Resume.pdf?url';
import '../styles/ResumePreview.css';

type ResumePreviewProps = {
  onClose: () => void;
};

const ResumePreview = ({ onClose }: ResumePreviewProps) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    rootRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const sheet = sheetRef.current;
    if (!canvas || !sheet) return;

    let cancelled = false;
    let renderTask: { cancel: () => void; promise: Promise<unknown> } | null = null;

    const draw = async () => {
      const pdfjs = await import('pdfjs-dist');
      const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;

      const pdf = await pdfjs.getDocument({ url: resumeUrl }).promise;
      if (cancelled) return;

      const page = await pdf.getPage(1);
      const base = page.getViewport({ scale: 1 });
      const width = sheet.clientWidth || Math.min(760, window.innerWidth - 48);
      const scale = (width / base.width) * Math.min(window.devicePixelRatio || 1, 2);
      const viewport = page.getViewport({ scale });

      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);

      renderTask = page.render({ canvas, viewport });
      await renderTask.promise;
      if (!cancelled) setReady(true);
    };

    draw().catch(() => {
      if (!cancelled) setReady(false);
    });

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, []);

  const downloadResume = () => {
    const link = document.createElement('a');
    link.href = resumeUrl;
    link.download = 'Vishnu Resume.pdf';
    link.click();
  };

  return createPortal(
    <div
      ref={rootRef}
      className="resume-preview"
      role="dialog"
      aria-modal="true"
      aria-label="Resume"
      tabIndex={-1}
      onClick={onClose}
    >
      <div
        ref={sheetRef}
        className={`resume-sheet${ready ? ' ready' : ''}`}
        onClick={(event) => event.stopPropagation()}
      >
        <canvas ref={canvasRef} aria-label="Vishnu resume" />
      </div>
      <button
        type="button"
        className="resume-download"
        onClick={(event) => {
          event.stopPropagation();
          downloadResume();
        }}
      >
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
