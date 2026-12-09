import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link, useLocation } from "react-router";
import { useLenis } from "lenis/react";
import { pillBase, pillOutline } from "./pill";

const useMediaQuery = (query) => {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const mediaQueryList = window.matchMedia(query);
    const listener = () => setMatches(mediaQueryList.matches);
    listener();
    mediaQueryList.addEventListener("change", listener);
    return () => mediaQueryList.removeEventListener("change", listener);
  }, [query]);

  return matches;
};

export const Navbar = (props) => {
  const { logo, navLinks, contactUrl } = {
    ...Navbar1Defaults,
    ...props,
  };

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const isMobile = useMediaQuery("(max-width: 1199px)");
  const location = useLocation();
  const lenis = useLenis();

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  // The open menu covers the screen, so the page behind it must not scroll.
  // Lenis' stopped state clips overflow on <html>.
  useEffect(() => {
    if (!lenis || !isMobileMenuOpen) return undefined;
    lenis.stop();
    return () => lenis.start();
  }, [lenis, isMobileMenuOpen]);

  const handleSamePageClick = (url) => (e) => {
    if (location.pathname !== url) return;
    e.preventDefault();
    setIsMobileMenuOpen(false);
    if (lenis) {
      lenis.scrollTo(0);
    } else {
      window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
  };

  return (
    <header
      className="sticky top-0 z-[999] flex w-full items-center border-b border-rule bg-background-primary px-3 md:px-6 lg:min-h-18"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="mx-auto size-full max-w-(--container-page) lg:flex lg:items-center lg:justify-between">
        <div className="flex min-h-16 items-center justify-between md:min-h-18 lg:min-h-full">
          <Link
            to={logo.url}
            onClick={handleSamePageClick(logo.url)}
            className="inline-flex min-h-11 items-center font-heading text-xl font-normal tracking-[-0.02em] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mint"
          >
            {logo.text}
          </Link>
          <button
            type="button"
            aria-label="Menu"
            aria-expanded={isMobileMenuOpen}
            aria-controls="site-menu"
            className="-mr-2 flex size-12 focus-visible:outline-2 focus-visible:outline-mint flex-col items-center justify-center lg:hidden"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
          >
            <motion.span
              className="my-[3px] h-0.5 w-6 bg-text-primary"
              animate={isMobileMenuOpen ? ["open", "rotatePhase"] : "closed"}
              variants={topLineVariants}
            />
            <motion.span
              className="my-[3px] h-0.5 w-6 bg-text-primary"
              animate={isMobileMenuOpen ? "open" : "closed"}
              variants={middleLineVariants}
            />
            <motion.span
              className="my-[3px] h-0.5 w-6 bg-text-primary"
              animate={isMobileMenuOpen ? ["open", "rotatePhase"] : "closed"}
              variants={bottomLineVariants}
            />
          </button>
        </div>
        <motion.div
          id="site-menu"
          inert={isMobile && !isMobileMenuOpen}
          variants={{
            open: {
              height: "var(--height-open, 100dvh)",
            },
            close: {
              height: "var(--height-closed, 0)",
            },
          }}
          initial="close"
          exit="close"
          animate={isMobileMenuOpen ? "open" : "close"}
          transition={{ duration: 0.25 }}
          className="overflow-hidden lg:flex lg:items-center lg:[--height-closed:auto] lg:[--height-open:auto]"
        >
          <nav aria-label="Primary" className="contents">
            {navLinks.map((navLink, index) => (
              <Link
                key={index}
                to={navLink.url}
                onClick={handleSamePageClick(navLink.url)}
                className="label-ui block py-3 text-text-primary transition-colors first:pt-7 hover:text-mint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint lg:px-4 lg:py-2 first:lg:pt-2"
              >
                {navLink.title}
              </Link>
            ))}
          </nav>
          <div className="mt-6 flex flex-wrap items-center gap-3 pb-6 lg:ml-4 lg:mt-0 lg:pb-0">
            <Link
              to={contactUrl}
              className={`${pillBase} ${pillOutline} min-h-10 py-2.5`}
            >
              Get in touch
            </Link>
          </div>
        </motion.div>
      </div>
    </header>
  );
};

export const Navbar1Defaults = {
  logo: {
    url: "/",
    text: "Eric Tan",
  },
  navLinks: [
    { title: "Home", url: "/" },
    { title: "Work", url: "/work" },
    { title: "Contact", url: "/contact" },
  ],
  contactUrl: "/contact",
};

const topLineVariants = {
  open: {
    translateY: 8,
    transition: { delay: 0.1 },
  },
  rotatePhase: {
    rotate: -45,
    transition: { delay: 0.2 },
  },
  closed: {
    translateY: 0,
    rotate: 0,
    transition: { duration: 0.2 },
  },
};

const middleLineVariants = {
  open: {
    width: 0,
    transition: { duration: 0.1 },
  },
  closed: {
    width: "1.5rem",
    transition: { delay: 0.3, duration: 0.2 },
  },
};

const bottomLineVariants = {
  open: {
    translateY: -8,
    transition: { delay: 0.1 },
  },
  rotatePhase: {
    rotate: 45,
    transition: { delay: 0.2 },
  },
  closed: {
    translateY: 0,
    rotate: 0,
    transition: { duration: 0.2 },
  },
};

export default Navbar;
