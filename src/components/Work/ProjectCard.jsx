import { RxChevronRight } from "react-icons/rx";
import { Link } from "react-router";
import { firstSentence } from "../../data/work";
import WorkLinks from "./WorkLinks";

// The title is a stretched link covering the row; external links sit above it.
const ProjectCard = ({ entry }) => {
  const meta = [entry.tagline, entry.credit ?? entry.year].filter(Boolean).join(" · ");

  return (
    <article className="group relative flex flex-col gap-6 lg:flex-row lg:items-center lg:gap-12">
      {entry.image && (
        <div className="overflow-hidden rounded-[4px] lg:order-2 lg:flex-1">
          <img
            src={entry.image.src}
            alt={entry.image.alt}
            loading="lazy"
            decoding="async"
            style={{ objectPosition: entry.image.position ?? "top" }}
            className="aspect-video w-full object-cover opacity-85 transition-opacity duration-200 group-hover:opacity-100 group-has-[a:focus-visible]:opacity-100 lg:aspect-auto lg:h-[340px]"
          />
        </div>
      )}
      <div className="lg:order-1 lg:w-[440px] lg:shrink-0">
        <h3 className="text-4xl font-normal leading-[1.08] tracking-[-0.035em] md:text-[40px] md:leading-[44px]">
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
        <p className="mt-4 text-accent">{firstSentence(entry.summary)}</p>
        <WorkLinks title={entry.title} links={entry.links} className="mt-4" />
      </div>
    </article>
  );
};

export default ProjectCard;
