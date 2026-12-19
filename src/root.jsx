import {
  Links,
  Meta,
  Scripts,
  isRouteErrorResponse,
  useLocation,
  useOutlet,
} from "react-router";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { ReactLenis } from "lenis/react";
import { lazy, Suspense, useEffect, useState } from "react";
import ScrollToTop from "./components/ScrollToTop";
import Navbar from "./components/Navbar.jsx";
import NotFound from "./pages/NotFound.jsx";
import { useSafeReducedMotion } from "./lib/useSafeReducedMotion";
import { LIVE_QUERY, MOTION_QUERY } from "./lib/lanyardQuery";
import interFont from "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url";
import jetbrainsMonoFont from "@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2?url";
import dDinFont from "./assets/fonts/D-DIN.woff2?url";
import dDinBoldFont from "./assets/fonts/D-DIN-Bold.woff2?url";
import "lenis/dist/lenis.css";
import "./index.css";
import "./App.css";

export const links = () =>
  [interFont, jetbrainsMonoFont, dDinFont, dDinBoldFont].map((href) => ({
    rel: "preload",
    href,
    as: "font",
    type: "font/woff2",
    crossOrigin: "anonymous",
  }));

export const Layout = ({ children }) => (
  <html lang="en" suppressHydrationWarning>
    <head>
      <meta charSet="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <meta name="theme-color" content="#040d12" />
      <meta name="color-scheme" content="dark" />
      <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
      <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
      <link rel="shortcut icon" href="/favicon.ico" />
      <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
      {/* Hide the hero before first paint when its intro will play,
          so prerendered text doesn't flash before the animation starts.
          Falls back to visible after 1.5s if hydration never runs. */}
      <script
        dangerouslySetInnerHTML={{
          __html: `try{if(location.pathname==="/"){var d=document.documentElement;if(matchMedia(${JSON.stringify(LIVE_QUERY)}).matches)d.classList.add("lanyard-live");else if(matchMedia(${JSON.stringify(MOTION_QUERY)}).matches)d.classList.add("lanyard-top");if(!matchMedia("(prefers-reduced-motion: reduce)").matches)d.classList.add("hero-intro");setTimeout(function(){d.classList.remove("hero-intro","lanyard-live","lanyard-top")},5000)}}catch(e){}`,
        }}
      />
      <Meta />
      <Links />
    </head>
    <body>
      {children}
      <Scripts />
    </body>
  </html>
);

// Lenis eases toward the target scroll position by `lerp` each frame. The
// default (0.1) trails the wheel by ~400ms and feels floaty; 0.3 catches up
// in ~100ms, close to native scrolling with just the wheel steps smoothed.
// Touch keeps native scrolling (syncTouch off).
// Agentation feedback toolbar, dev only. The dynamic import sits behind
// import.meta.env.DEV so production builds never include it. It syncs
// annotations to the agentation MCP server on its default port.
const Agentation = import.meta.env.DEV
  ? lazy(() => import("agentation").then((m) => ({ default: m.Agentation })))
  : null;

const DevAgentation = () => {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!Agentation || !mounted) return null;
  return (
    <Suspense fallback={null}>
      <Agentation endpoint="http://localhost:4747" />
    </Suspense>
  );
};

const LENIS_OPTIONS = {
  lerp: 0.3,
  wheelMultiplier: 1,
  syncTouch: false,
};

const App = () => {
  const location = useLocation();
  const outlet = useOutlet();
  const isCaseStudy = location.pathname.startsWith("/case-study/");
  // The game covers the whole screen, so the nav under it would only be a
  // row of links the Tab key reaches and nobody can see.
  const isGame = location.pathname.startsWith("/playground/sparring-partner");
  const prefersReducedMotion = useSafeReducedMotion();

  return (
    <MotionConfig reducedMotion="user">
      {!prefersReducedMotion && <ReactLenis root options={LENIS_OPTIONS} />}
      <ScrollToTop />
      {!isGame && <Navbar />}
      <AnimatePresence mode="wait" initial={!prefersReducedMotion}>
        <motion.div
          key={location.pathname}
          initial={isCaseStudy || prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={isCaseStudy || prefersReducedMotion ? false : { opacity: 0 }}
          transition={{ duration: 0.2, ease: "easeInOut" }}
        >
          {outlet}
        </motion.div>
      </AnimatePresence>
      <DevAgentation />
    </MotionConfig>
  );
};

export default App;

export const HydrateFallback = () => <div className="min-h-dvh" />;

export const ErrorBoundary = ({ error }) => {
  if (isRouteErrorResponse(error) && error.status === 404) {
    return <NotFound />;
  }
  return (
    <NotFound
      heading="Something went wrong"
      message="An unexpected error occurred. Please try again."
    />
  );
};
