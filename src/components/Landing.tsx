import { useEffect, useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { useIntroReady } from "../experience/useExperience";

const SUBTITLE = "Design✧Develop✧Model";

const subtitlePieces = [...SUBTITLE].map((char, index) => ({
  id: `${index}-${char}`,
  text: char === " " ? "\u00A0" : char,
  accent: char === "✧",
}));

const revealMask = (x: number, y: number) =>
  `radial-gradient(circle 280px at ${x}px ${y}px, black 30%, transparent 100%)`;

const Landing = () => {
  const subtitleRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const heroWrapperRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const introReady = useIntroReady();

  useLayoutEffect(() => {
    const scope = heroWrapperRef.current;
    if (!introReady || !scope) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const context = gsap.context(() => {
      if (reducedMotion) {
        if (titleRef.current) gsap.set(titleRef.current, { opacity: 1, y: 0 });
        const chars = subtitleRef.current?.querySelectorAll(".char");
        if (chars?.length) gsap.set(chars, { opacity: 1, y: 0 });
        return;
      }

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
  }, [introReady]);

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
            {subtitlePieces.map((piece) => (
              <span key={piece.id} className={piece.accent ? "char span" : "char"}>
                {piece.text}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Landing;
