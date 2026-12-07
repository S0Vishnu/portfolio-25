import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import "../styles/Cursor.css";

const Cursor = () => {
  const cursorRef = useRef<HTMLDivElement>(null);
  const rotationRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const animationFrameRef = useRef<number | null>(null);
  const isHoveredRef = useRef(false);
  const mouseRef = useRef({ x: 0, y: 0 });
  const posRef = useRef({ x: 0, y: 0 });
  const lastTimeRef = useRef(0);
  const isAnimatingRef = useRef(false);
  const currentLabelRef = useRef("");
  const location = useLocation();

  useEffect(() => {
    if (labelRef.current) {
      labelRef.current.classList.remove("cb-cursor-label-visible");
      labelRef.current.textContent = "";
      currentLabelRef.current = "";
    }
    if (isHoveredRef.current) {
      document.body.classList.remove("button-hovered");
      isHoveredRef.current = false;
    }
  }, [location.pathname]);

  useEffect(() => {
    const desktop = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 1025px)");
    if (!desktop.matches) return;

    const threshold = 0.4;

    const setLabel = (text: string | null) => {
      if (!labelRef.current) return;
      if (text) {
        if (currentLabelRef.current !== text) {
          currentLabelRef.current = text;
          labelRef.current.textContent = text;
        }
        labelRef.current.classList.add("cb-cursor-label-visible");
      } else if (currentLabelRef.current) {
        currentLabelRef.current = "";
        labelRef.current.textContent = "";
        labelRef.current.classList.remove("cb-cursor-label-visible");
      }
    };

    let hoverTarget: Element | null = null;

    const updateMouse = (e: MouseEvent) => {
      mouseRef.current.x = e.clientX;
      mouseRef.current.y = e.clientY;

      if (!isAnimatingRef.current) {
        isAnimatingRef.current = true;
        lastTimeRef.current = performance.now();
        animationFrameRef.current = requestAnimationFrame(animate);
      }
    };

    const handleHover = (e: MouseEvent) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const interactive = target.closest("a, button, [data-cursor-label], [data-timeline-image]");
      if (interactive === hoverTarget) return;
      hoverTarget = interactive;

      const isInteractive = Boolean(interactive?.matches("a, button"));
      if (isInteractive && !isHoveredRef.current) {
        document.body.classList.add("button-hovered");
        isHoveredRef.current = true;
      } else if (!isInteractive && isHoveredRef.current) {
        document.body.classList.remove("button-hovered");
        isHoveredRef.current = false;
      }

      if (interactive?.hasAttribute("data-cursor-label")) {
        setLabel(interactive.getAttribute("data-cursor-label") || "");
      } else if (interactive?.hasAttribute("data-timeline-image")) {
        setLabel(interactive.getAttribute("data-timeline-image") || "");
      } else {
        setLabel(null);
      }
    };

    document.addEventListener("mousemove", updateMouse, { passive: true });
    document.addEventListener("pointerover", handleHover);

    const animate = (now: number) => {
      if (!cursorRef.current || !rotationRef.current || !innerRef.current) {
        isAnimatingRef.current = false;
        return;
      }

      const dt = Math.min(32, now - lastTimeRef.current);
      lastTimeRef.current = now;
      const follow = 1 - Math.exp(-dt / 45);
      posRef.current.x += (mouseRef.current.x - posRef.current.x) * follow;
      posRef.current.y += (mouseRef.current.y - posRef.current.y) * follow;

      const remainX = mouseRef.current.x - posRef.current.x;
      const remainY = mouseRef.current.y - posRef.current.y;

      if (Math.hypot(remainX, remainY) < threshold) {
        posRef.current.x = mouseRef.current.x;
        posRef.current.y = mouseRef.current.y;
        cursorRef.current.style.transform = `translate3d(${posRef.current.x}px, ${posRef.current.y}px, 0)`;
        isAnimatingRef.current = false;
        animationFrameRef.current = null;
        return;
      }

      cursorRef.current.style.transform = `translate3d(${posRef.current.x}px, ${posRef.current.y}px, 0)`;

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    return () => {
      document.removeEventListener("mousemove", updateMouse);
      document.removeEventListener("pointerover", handleHover);
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      isAnimatingRef.current = false;
      setLabel(null);
    };
  }, []);

  return (
    <div className="cb-cursor" ref={cursorRef}>
      <div className="cb-cursor-rotation" ref={rotationRef}>
        <div className="cb-cursor-inner" ref={innerRef}></div>
      </div>
      <div className="cb-cursor-label" ref={labelRef}></div>
    </div>
  );
};

export default Cursor;
