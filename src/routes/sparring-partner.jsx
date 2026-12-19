import { SITE_URL, buildMeta } from "../lib/seo";

export { default } from "../pages/sparring/SparringPartner.jsx";

export const meta = () =>
  buildMeta({
    title: "Sparring Partner | Eric Tan",
    description:
      "A first-person boxing game in the browser. Read his tell, slip or block, then counter. Drawn and rigged in Rive, playable with a keyboard or on a phone.",
    path: "/playground/sparring-partner",
    image: `${SITE_URL}/og-sparring.jpg`,
    imageAlt: "Sparring Partner: a cartoon boxer in a lit ring, about to throw, with the prompt Slip right",
  });
