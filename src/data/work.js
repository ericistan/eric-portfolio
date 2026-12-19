import formjoHeroImage from "../assets/case-study_formjo-hero_thumb.webp";
import koinSightHeroImage from "../assets/case-study_koin-sight_portfolio-dashboard_thumb.webp";
import startSearchHeroImage from "../assets/case-study_start-search_portfolio-dashboard_thumb.webp";
import raincityHeroImage from "../assets/case-study_raincity-boxing-hero_thumb.webp";
import strikewellHeroImage from "../assets/strikewell/hero-thumb.webp";
import sparringThumb from "../assets/sparring/thumb.webp";

/**
 * Single source of truth for everything listed on /work (and the case study
 * cards on the home page). To add a project, append an object to `work`.
 *
 * Entry schema (all fields optional unless marked required):
 *   slug      string, required. Unique, kebab-case.
 *   type      string, required. One of the WORK_TYPES ids below.
 *   title     string, required.
 *   summary   string, required. One or two sentences.
 *   year      string, e.g. "2026".
 *   role      string, e.g. "Solo designer and developer".
 *   credit    string, e.g. "Solo · 2026" or "Team of 3 · 2026". Shown as the
 *             meta label on /work cards; falls back to `year` when absent.
 *   tags      string[].
 *   image     { src, alt, position? }. Import the file at the top of this file. Side
 *             quest rows show it as a thumbnail; without one they show the
 *             title's initials, so add a screenshot where you can.
 *             `position` is the CSS object-position for the crop; defaults
 *             to "top".
 *   href      string. Internal route, used by case studies ("/case-study/x").
 *   links     { live, repo, devpost }. External URLs; only present ones render.
 *   client    string. Client entries. May be anonymised ("Fintech startup").
 *   kind      string. Side quests: "Hackathon", "Side project", "Experiment"...
 *   event     string. Hackathons, e.g. the event name.
 *   result    string. Hackathons, e.g. "Finalist". Only state what is true.
 *   outcome   string. Client entries, what changed for the client.
 *   learned   string. One sentence on what you took away.
 *   (WORK_TYPES entries may also carry an optional `note`, shown beside the
 *   section title on /work.)
 *   tagline   string. Short mono label used on case study cards.
 *   home      boolean. Show on the home page "Selected work" cards (any type
 *             with an href and tagline).
 *   cta       string. The link text on home page cards; defaults to
 *             "Read case study".
 *
 * A type's section and filter chip appear automatically once it has an entry.
 */

export const WORK_TYPES = [
  {
    id: "case-study",
    label: "Case studies",
    tier: "featured",
    note: "The full process, start to finish",
  },
  {
    id: "client",
    label: "Client",
    tier: "standard",
    note: "Sites for real businesses",
  },
  {
    id: "side-quest",
    label: "Side quests",
    tier: "compact",
    note: "Hackathons and experiments",
  },
];

export const work = [
  {
    slug: "strikewell",
    type: "case-study",
    tagline: "Client Site Rebuild",
    title: "Strikewell",
    year: "2026",
    credit: "Solo · 2026",
    role: "Solo Designer & Developer",
    summary:
      "A ground-up rebuild of a Vancouver boxing coach's website, where the main sections are timed rounds on a clock. I audited my own 2023 Webflow build, prototyped each open decision in code, and rebuilt the site in Astro.",
    tags: ["Web Design", "Motion", "Frontend Development"],
    image: {
      src: strikewellHeroImage,
      alt: "Strikewell homepage hero with the round clock in the top bar",
    },
    href: "/case-study/strikewell",
    home: true,
  },
  {
    slug: "formjo",
    type: "case-study",
    tagline: "Coach Training App",
    title: "Formjo",
    year: "2026",
    credit: "Solo · 2026",
    role: "Solo Full-Stack Developer & Designer",
    summary:
      "A platform where coaches assign structured training, review athlete video submissions, and give personalised feedback. Built solo at General Assembly's Software Engineering Bootcamp, from Figma wireframes to a shipped React, Flask, and Postgres app.",
    tags: ["Full-Stack Development", "Product Design", "UX Research"],
    image: {
      src: formjoHeroImage,
      alt: "Formjo case study hero image",
    },
    href: "/case-study/formjo",
    links: { repo: "https://github.com/ericistan/Formjo" },
    home: true,
  },
  {
    slug: "koinsight",
    type: "case-study",
    tagline: "Crypto Portfolio Tracker",
    title: "KoinSight",
    year: "May 2026",
    credit: "Team of 3 · 2026",
    role: "Frontend Developer, UX Engineer",
    summary:
      "A crypto portfolio tracker built with two teammates at General Assembly's Software Engineering Bootcamp. I was the frontend developer and UX engineer. I built the landing page, dashboard, and component system in React and Three.js.",
    tags: ["Frontend Development", "UX Engineering", "Three.js"],
    image: {
      src: koinSightHeroImage,
      alt: "KoinSight case study hero image",
      position: "top",
    },
    href: "/case-study/koinsight",
    links: {
      live: "https://koinsight-tracker.netlify.app/",
      repo: "https://github.com/ericistan/KoinSight-Tracker",
    },
    home: true,
  },
  {
    slug: "sparring-partner",
    type: "side-quest",
    kind: "Game",
    tagline: "Browser Boxing Game",
    title: "Sparring Partner",
    year: "2026",
    credit: "Solo · 2026",
    role: "Solo Designer & Developer",
    summary:
      "A first-person boxing game where you read his tell, slip or block, then counter. The fighter, gloves, ring and lighting are drawn and rigged in Rive, and it plays with a keyboard or on a phone.",
    tags: ["Rive", "Game Design", "Motion"],
    image: {
      src: sparringThumb,
      alt: "A cartoon boxer in a lit ring winding up a punch, with the prompt Slip right",
    },
    href: "/playground/sparring-partner",
    cta: "Play it",
    home: true,
  },
  {
    slug: "startsearch",
    type: "side-quest",
    kind: "Hackathon",
    event: "Build Club Go-to-Market Builders AI Build Lab",
    result: "SMU Prize: Best Startup Ecosystem Build",
    tagline: "AI Agent Dashboard",
    title: "StartSearch",
    year: "2026",
    credit: "Hackathon team · 2026",
    role: "UX Research & Design, Lead Builder (Manus AI)",
    summary:
      "Alumni Intelligence tracks every SMU IIE alumni startup from public signals, so founders don't have to report in. We built it at a hackathon with Manus AI, EXA, and Mem0 for persistent agent memory.",
    tags: ["AI Agents", "Product Design"],
    image: {
      src: startSearchHeroImage,
      alt: "StartSearch case study hero image",
    },
    href: "/case-study/startsearch",
    links: { live: "https://smiietrack-jfeh6whh.manus.space/" },
    home: true,
  },
  {
    slug: "raincityboxing",
    type: "client",
    tagline: "Client Website",
    title: "Raincity Boxing",
    summary:
      "A website for a Richmond, BC boxing gym and wellness studio. It has clear pricing, member testimonials, and a short path to booking a free trial.",
    year: "2026",
    credit: "Solo · 2026",
    role: "Solo Designer & Developer",
    tags: ["Web Design", "Branding", "UI/UX", "Local Business", "Solo Project"],
    image: {
      src: raincityHeroImage,
      alt: "Raincity Boxing website hero",
    },
    href: "/case-study/raincityboxing",
    links: { live: "https://www.raincityboxing.com/" },
    home: false,
  },
];

/** The first sentence of a summary, for list views that show one line of context. */
export const firstSentence = (text = "") => {
  const match = text.match(/^.*?[.!?](?=\s|$)/);
  return match ? match[0] : text;
};
