const LINK_LABELS = {
  live: "Live site",
  repo: "Source code",
  devpost: "Devpost",
};

const LINK_CLASS =
  "label-mono inline-flex min-h-11 items-center gap-1 text-text-primary transition-colors hover:text-mint focus-visible:text-mint focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mint";

/**
 * External links only. Rows link to their case study through a stretched
 * title link, so these sit above it (relative z-10) and stay clickable.
 */
const WorkLinks = ({ title, links, className = "" }) => {
  const entries = Object.entries(LINK_LABELS).filter(([key]) => links?.[key]);
  if (entries.length === 0) return null;

  return (
    <ul className={`relative z-10 flex flex-wrap items-center gap-x-5 gap-y-1 ${className}`}>
      {entries.map(([key, label]) => (
        <li key={key}>
          <a
            href={links[key]}
            target="_blank"
            rel="noreferrer"
            aria-label={`${label} for ${title}`}
            className={LINK_CLASS}
          >
            {label} <span aria-hidden="true">↗</span>
          </a>
        </li>
      ))}
    </ul>
  );
};

export default WorkLinks;
