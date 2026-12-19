// Sound on or off, the same button on the title, in the fight and in the pause menu.
const SoundToggle = ({ off, onToggle, className = "" }) => (
  <button
    type="button"
    aria-pressed={!off}
    aria-keyshortcuts="M"
    title="Sound (M)"
    onClick={() => onToggle(!off)}
    className={`inline-flex min-h-11 items-center gap-2 px-2 text-sm text-(--sp-muted) hover:text-(--sp-ink) focus-visible:outline-2 focus-visible:outline-(--sp-ink) ${className}`}
  >
    <svg viewBox="0 0 20 20" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 8h3l4-3.5v11L6 12H3z" fill="currentColor" />
      {off ? <path d="M13.5 7.5l5 5m0-5l-5 5" /> : <path d="M13.5 7a4 4 0 0 1 0 6M15.8 4.8a7 7 0 0 1 0 10.4" />}
    </svg>
    Sound
  </button>
);

export default SoundToggle;
