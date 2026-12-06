import { Link, useLocation } from "react-router-dom";
import { GitHubIcon, InstagramIcon, LinkedInIcon } from "../assets/svg/socialMediaSvg";

const FixedContents = () => {
  const { pathname } = useLocation();

  return (
    <div className="fixed-content-wrapper">
      <Link
        to="/"
        className="logo"
        aria-label="Go to home"
        onClick={(event) => {
          if (pathname === "/") {
            event.preventDefault();
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        }}
      >
        vi.
      </Link>
      <div className="social-media-links">
        <a
          href="https://github.com/S0Vishnu"
          target="_blank"
          rel="noopener noreferrer"
        >
          <GitHubIcon />
        </a>
        <a
          href="https://www.instagram.com/vishnu_s.dev"
          target="_blank"
          rel="noopener noreferrer"
        >
          <InstagramIcon />
        </a>
        <a
          href="https://www.linkedin.com/in/vishnu-s-b4b753169"
          target="_blank"
          rel="noopener noreferrer"
        >
          <LinkedInIcon />
        </a>
      </div>
    </div>
  );
};

export default FixedContents;
