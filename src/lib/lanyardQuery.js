// Where the live 3D badge runs on the right of the hero: a mouse to drag it
// with and motion allowed. Shared by HeroLanyard and the pre-paint script in
// root.jsx.
export const LIVE_QUERY =
  "(min-width: 1024px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

// Everywhere else with motion allowed (phones, tablets, touch): the badge
// hangs at the top of the hero and is poked with a finger.
export const MOTION_QUERY = "(prefers-reduced-motion: no-preference)";
