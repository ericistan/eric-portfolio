import { buildMeta } from "../lib/seo";

export { default } from "../pages/case-study/Strikewell.jsx";

export const meta = () =>
  buildMeta({
    title: "Strikewell Case Study | Eric Tan",
    description:
      "A ground-up rebuild of a Vancouver boxing coach's website in Astro: an audit of my own Webflow build, a round clock driven by scroll, and every open decision prototyped in code.",
    path: "/case-study/strikewell",
  });
