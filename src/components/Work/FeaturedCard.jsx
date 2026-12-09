import { RxChevronRight } from "react-icons/rx";
import { Link } from "react-router";
import { firstSentence } from "../../data/work";

const FeaturedCard = ({ entry, eager = false }) => {
  const meta = [entry.tagline, entry.credit ?? entry.year].filter(Boolean).join(" · ");

  return (
    <Link
      to={entry.href}
      className="group flex h-full flex-col rounded-[4px] focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-mint"
    >
      {entry.image && (
        <div className="overflow-hidden rounded-[4px]">
          <img
            src={entry.image.src}
            alt={entry.image.alt}
            loading={eager ? "eager" : "lazy"}
            fetchPriority={eager ? "high" : undefined}
            decoding="async"
            style={{ objectPosition: entry.image.position ?? "top" }}
            className="aspect-video w-full object-cover opacity-85 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 lg:aspect-auto lg:h-[340px]"
          />
        </div>
      )}
      <h3 className="mt-6 text-4xl font-normal leading-[1.08] tracking-[-0.035em] md:text-[40px] md:leading-[44px]">
          {entry.title}
          <span
            aria-hidden="true"
            className="ml-3 inline-block  text-accent transition-[transform,color] duration-200 group-hover:translate-x-1 group-hover:text-mint group-focus-visible:translate-x-1 group-focus-visible:text-mint motion-reduce:translate-x-0!"
          >
            <RxChevronRight className="size-[0.7em] align-[-0.05em]" />
          </span>
      </h3>
      {meta && <p className="label-mono mt-3 text-accent">{meta}</p>}
      <p className="mt-4 max-w-[60ch] text-accent">{firstSentence(entry.summary)}</p>
    </Link>
  );
};

export default FeaturedCard;
