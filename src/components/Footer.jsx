import { useLenis } from "lenis/react";
import { FaXTwitter } from "react-icons/fa6";
import { BiLogoGithub, BiLogoLinkedinSquare } from "react-icons/bi";

const linkClasses =
  "inline-flex min-h-8 min-w-8 items-center justify-center gap-1.5 transition-colors duration-150 hover:text-mint focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mint";

const Footer = (props) => {
  const { footerText, builtWith, socialMediaLinks } = {
    ...FooterDefaults,
    ...props,
  };
  const lenis = useLenis();

  const handleBackToTop = () => {
    if (lenis) {
      lenis.scrollTo(0);
    } else {
      window.scrollTo({
        top: 0,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
    }
  };

  return (
    <footer className="mt-auto border-t border-rule px-[5%] py-8">
      <div className="page-container">
        <div className="label-ui flex flex-col gap-4 text-accent md:flex-row md:items-center md:justify-between">
          <p>{footerText}</p>
          <p>{builtWith}</p>
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {socialMediaLinks.map((link) => (
              <li key={link.label} className="flex">
                <a
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={link.iconOnly ? link.label : undefined}
                  className={linkClasses}
                >
                  <link.Icon aria-hidden="true" className="size-4 shrink-0" />
                  {!link.iconOnly && link.label}
                </a>
              </li>
            ))}
            <li className="flex">
              <button type="button" onClick={handleBackToTop} className={linkClasses}>
                ↑ Back to top
              </button>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
};

export const FooterDefaults = {
  footerText: "© 2026 Eric Tan",
  builtWith: "Built with React and Tailwind",
  socialMediaLinks: [
    { label: "GitHub", url: "https://github.com/ericistan", Icon: BiLogoGithub },
    // A lone "X" reads as a close button, so it shows as the logo only.
    { label: "X", url: "https://x.com/ericistan", Icon: FaXTwitter, iconOnly: true },
    {
      label: "LinkedIn",
      url: "https://www.linkedin.com/in/ericistan",
      Icon: BiLogoLinkedinSquare,
    },
  ],
};

export default Footer;
