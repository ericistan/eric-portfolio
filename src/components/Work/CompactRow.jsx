import { RxChevronRight } from "react-icons/rx";
import { Link } from "react-router";
import { firstSentence } from "../../data/work";
import WorkLinks from "./WorkLinks";

const initialsOf = (title) =>
  title
    .split(/\s+/)
    .filter((word) => /^[a-z0-9]/i.test(word))
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

const Thumbnail = ({ entry }) => (
  <div className="aspect-[3/2] w-full max-w-[240px] overflow-hidden rounded-[4px] border border-rule bg-surface-sunken md:w-[240px]">
    {entry.image ? (
      <img
        src={entry.image.src}
        alt={entry.image.alt ?? ""}
        loading="lazy"
        decoding="async"
        width="240"
        height="160"
        style={{ objectPosition: entry.image.position ?? "top" }}
        className="size-full object-cover opacity-85 transition-opacity duration-200 group-hover:opacity-100 group-has-[a:focus-visible]:opacity-100"
      />
    ) : (
      <div
        aria-hidden="true"
        className="grid size-full place-items-center font-mono text-lg text-accent"
      >
        {initialsOf(entry.title)}
      </div>
    )}
  </div>
);

// The title is a stretched link covering the row; external links sit above it.
const CompactRow = ({ entry }) => {
  const meta = entry.credit ?? [entry.kind, entry.year].filter(Boolean).join(" · ");

  return (
    <li className="group relative grid grid-cols-1 gap-5 md:grid-cols-[240px_minmax(0,1fr)] md:items-center md:gap-x-8">
      <Thumbnail entry={entry} />
      <div className="min-w-0">
        <h3 className="text-[28px] font-normal leading-[1.1] tracking-[-0.03em] md:text-[32px]">
          {entry.href ? (
            <Link
              to={entry.href}
              className="after:absolute after:inset-0 focus-visible:outline-none"
            >
              {entry.title}
            </Link>
          ) : (
            entry.title
          )}
          <span
            aria-hidden="true"
            className="ml-3 inline-block  text-accent transition-[transform,color] duration-200 group-hover:translate-x-1 group-hover:text-mint group-has-[a:focus-visible]:translate-x-1 group-has-[a:focus-visible]:text-mint motion-reduce:translate-x-0!"
          >
            <RxChevronRight className="size-[0.7em] align-[-0.05em]" />
          </span>
        </h3>
        {meta && <p className="label-mono mt-3 text-accent">{meta}</p>}
        {entry.result && (
          <p className="mt-3 flex items-center gap-2 text-text-primary">
            <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-mint" />
            {entry.result}
          </p>
        )}
        <p className="mt-2 max-w-[60ch] text-accent">{firstSentence(entry.summary)}</p>
        <WorkLinks title={entry.title} links={entry.links} className="mt-3" />
      </div>
    </li>
  );
};

export default CompactRow;
