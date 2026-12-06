import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { useIntroReady } from "../experience/useExperience";

const SUBTITLE = "Design✧Develop✧Model";

type SubtitlePiece = {
  id: string;
  text: string;
  accent: boolean;
  breakAround: boolean;
};

const buildSubtitle = (mobile: boolean): SubtitlePiece[] =>
  [...SUBTITLE].map((char, index) => ({
    id: `${index}-${char}`,
    text: char === " " ? "\u00A0" : char,
    accent: char === "✧",
    breakAround: mobile && char === "✧",
  }));

const revealMask = (x: number, y: number) =>
  `radial-gradient(circle 280px at ${x}px ${y}px, black 30%, transparent 100%)`;

const Landing = () => {
  const subtitleRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const heroWrapperRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const introReady = useIntroReady();
  const [mobile, setMobile] = useState(() => window.innerWidth <= 768);
  const pieces = useMemo(() => buildSubtitle(mobile), [mobile]);

  useEffect(() => {
    let timer = 0;
    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        setMobile(window.innerWidth <= 768);
      }, 150);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      window.clearTimeout(timer);
    };
  }, []);

  useLayoutEffect(() => {
    const scope = heroWrapperRef.current;
    if (!introReady || !scope) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;

    const context = gsap.context(() => {
      if (titleRef.current) {
        gsap.fromTo(
          titleRef.current,
          { y: -40, opacity: 0 },
          { y: 0, opacity: 1, duration: 1, ease: "power3.out", delay: 0.2 }
        );
      }

      const chars = subtitleRef.current?.querySelectorAll(".char");
      if (chars?.length) {
        gsap.fromTo(
          chars,
          { opacity: 0, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.6,
            ease: "power3.out",
            stagger: 0.05,
            delay: 0.3,
          }
        );
      }
    }, scope);

    return () => context.revert();
  }, [introReady, pieces]);

  useEffect(() => {
    const wrapper = heroWrapperRef.current;
    const overlay = overlayRef.current;
    if (!wrapper || !overlay) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;

    const mouse = { x: -999, y: -999 };
    const target = { x: -999, y: -999 };
    let frame = 0;
    let running = false;

    const paint = (x: number, y: number) => {
      const mask = revealMask(x, y);
      overlay.style.maskImage = mask;
      overlay.style.setProperty("-webkit-mask-image", mask);
    };

    const animate = () => {
      target.x += (mouse.x - target.x) * 0.15;
      target.y += (mouse.y - target.y) * 0.15;
      paint(target.x, target.y);

      if (Math.abs(mouse.x - target.x) < 0.4 && Math.abs(mouse.y - target.y) < 0.4) {
        running = false;
        return;
      }
      frame = requestAnimationFrame(animate);
    };

    const onMove = (event: MouseEvent) => {
      const rect = wrapper.getBoundingClientRect();
      mouse.x = event.clientX - rect.left;
      mouse.y = event.clientY - rect.top;
      if (!running) {
        running = true;
        frame = requestAnimationFrame(animate);
      }
    };

    wrapper.addEventListener("mousemove", onMove);
    return () => {
      wrapper.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="hero-main-wrapper" id="hero" ref={heroWrapperRef}>
      <div className="hero-bg-overlay" ref={overlayRef}></div>
      <div className="hero-text-wrapper">
        <div className="hero-title-wrapper">
          <h1 className="hero-title" ref={titleRef}>
            👋, I'm <span>Vishnu</span>
          </h1>
        </div>
        <div className="hero-subtitle">
          <div className="content" ref={subtitleRef}>
            {pieces.map((piece) => (
              <span key={piece.id}>
                {piece.breakAround && <br />}
                <span className={piece.accent ? "char span" : "char"}>
                  {piece.text}
                </span>
                {piece.breakAround && <br />}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Landing;
