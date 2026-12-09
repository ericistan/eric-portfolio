import { Link, useLocation } from "react-router";
import { RxChevronRight } from "react-icons/rx";
import { work } from "../data/work";

const caseStudies = work.filter((entry) => entry.href?.startsWith("/case-study/"));

// Ends every case study with the others, so a reader who finished one has
// somewhere to go before the contact CTA.
const MoreCaseStudies = () => {
  const { pathname } = useLocation();
  const others = caseStudies.filter((entry) => entry.href !== pathname.replace(/\/$/, ""));

  if (others.length === 0) return null;

  return (
    <section aria-labelledby="more-case-studies" className="py-20 md:py-28 lg:py-32">
      <div className="page-container">
        <header className="mb-12 flex flex-col gap-6 md:mb-16 md:flex-row md:items-end md:justify-between">
          <h2
            id="more-case-studies"
            className="max-w-[820px] text-4xl font-normal leading-[1.08] tracking-[-0.035em] md:text-[48px] md:leading-[52px]"
          >
            More case studies. <span className="heading-muted">Keep reading.</span>
          </h2>
          <Link
            to="/work"
            className="label-ui inline-flex min-h-11 items-center text-text-primary transition-colors hover:text-mint focus-visible:text-mint focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mint"
          >
            All work
            <RxChevronRight aria-hidden="true" className="ml-1 size-4" />
          </Link>
        </header>
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {others.map((entry) => (
            <li key={entry.slug}>
              {/* Outlined like the How I work steps. The title link stretches over
                  the card so the whole card is clickable without one big <a>. */}
              <article className="group relative flex h-full flex-col border border-rule p-6 transition-colors duration-200 hover:border-mint has-[a:focus-visible]:border-mint">
                {entry.image && (
                  <div className="overflow-hidden rounded-[4px]">
                    <img
                      src={entry.image.src}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="aspect-[3/2] w-full object-cover object-top opacity-85 transition-opacity group-hover:opacity-100 group-has-[a:focus-visible]:opacity-100"
                    />
                  </div>
                )}
                {entry.tagline && (
                  <p className="label-mono mt-6 text-accent">{entry.tagline}</p>
                )}
                <h3 className="mb-3 mt-3 text-[22px] font-normal leading-[1.2] tracking-[-0.01em]">
                  <Link
                    to={entry.href}
                    className="after:absolute after:inset-0 focus-visible:outline-none"
                  >
                    {entry.title}
                  </Link>
                </h3>
                <p className="line-clamp-3 text-accent">{entry.summary}</p>
                <span
                  aria-hidden="true"
                  className="label-mono mt-auto inline-flex items-center gap-1 pt-6 text-text-primary transition-colors group-hover:text-mint group-has-[a:focus-visible]:text-mint"
                >
                  Read case study
                  <RxChevronRight className="size-4 transition-transform group-hover:translate-x-1 group-has-[a:focus-visible]:translate-x-1 motion-reduce:translate-x-0!" />
                </span>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default MoreCaseStudies;
