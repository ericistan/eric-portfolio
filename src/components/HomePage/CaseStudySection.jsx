import { RxChevronRight } from "react-icons/rx";
import { Link } from "react-router";
import { firstSentence, work } from "../../data/work";

// One link per row. Hover and keyboard focus share the same state: mint top
// rule, the link text ("Read case study", or the entry's cta) turns mint and its chevron nudges 4px, thumbnail
// goes from 85% to full opacity.
// Reduced motion keeps the colour changes and drops the arrow nudge.
const WorkRow = ({ study }) => {
  const meta = [study.type, study.credit].filter(Boolean).join(" · ");

  return (
    <li>
      <Link
        to={study.href}
        aria-label={`${study.heading}: ${study.cta.toLowerCase()}`}
        className="group grid grid-cols-1 gap-6 border-t border-rule py-8 transition-colors hover:border-mint focus-visible:border-mint focus-visible:outline-none md:grid-cols-[1fr_300px] md:gap-x-8 md:py-10 lg:gap-x-12"
      >
        <div className="flex flex-col">
          <h3 className="text-3xl font-normal leading-[1.1] tracking-[-0.02em] md:text-4xl">
            {study.heading}
          </h3>
          <p className="mt-4 max-w-xl text-accent">{study.description}</p>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 md:mt-auto md:pt-6">
            {meta && <p className="label-mono text-accent">{meta}</p>}
            <span
              aria-hidden="true"
              className="label-mono inline-flex items-center gap-1 text-text-primary transition-colors group-hover:text-mint group-focus-visible:text-mint"
            >
              {study.cta}
              <RxChevronRight className="size-4 transition-transform group-hover:translate-x-1 group-focus-visible:translate-x-1 motion-reduce:translate-x-0!" />
            </span>
          </div>
        </div>
        <div className="overflow-hidden rounded-[4px]">
          <img
            src={study.image.src}
            alt={study.image.alt}
            loading="lazy"
            decoding="async"
            className="aspect-[3/2] w-full object-cover object-top opacity-85 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
          />
        </div>
      </Link>
    </li>
  );
};

const CaseStudySection = (props) => {
  const { heading, subheading, studies } = {
    ...CaseStudySectionDefaults,
    ...props,
  };

  return (
    <section className="px-[5%] py-20 md:py-28 lg:py-32">
      <div className="page-container">
        <header className="mb-12 flex flex-col gap-6 md:mb-16 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="max-w-[820px] text-4xl font-normal leading-[1.08] tracking-[-0.035em] md:text-[48px] md:leading-[52px]">
              {heading} <span className="heading-muted">{subheading}</span>
            </h2>
          </div>
          <Link
            to="/work"
            className="label-ui inline-flex min-h-11 items-center text-text-primary transition-colors hover:text-mint focus-visible:text-mint focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mint"
          >
            All work
            <RxChevronRight aria-hidden="true" className="ml-1 size-4" />
          </Link>
        </header>
        <ul className="border-b border-rule">
          {studies.map((study) => (
            <WorkRow key={study.heading} study={study} />
          ))}
        </ul>
      </div>
    </section>
  );
};

export const CaseStudySectionDefaults = {
  heading: "Things I designed and shipped.",
  subheading: "Solo builds, client work, hackathons.",
  studies: work
    .filter((item) => item.home)
    .map((item) => ({
      type: item.tagline,
      heading: item.title,
      description: firstSentence(item.summary),
      credit: item.credit ?? item.year,
      href: item.href,
      image: item.image,
      cta: item.cta ?? "Read case study",
    })),
};

export default CaseStudySection;
