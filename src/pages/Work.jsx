import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { motion } from "framer-motion";
import PageFrame from "../components/PageFrame.jsx";
import CtaSection from "../components/HomePage/CtaSection.jsx";
import FeaturedCard from "../components/Work/FeaturedCard.jsx";
import ProjectCard from "../components/Work/ProjectCard.jsx";
import CompactRow from "../components/Work/CompactRow.jsx";
import { WORK_TYPES, work } from "../data/work";

const chipBase =
  "label-mono inline-flex min-h-10 items-center gap-2 rounded-full px-4 transition-[color,background-color,border-color,transform] duration-[120ms] ease-out active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint";
const chipStates = {
  active: "border border-text-primary bg-text-primary text-background-primary",
  inactive:
    "border border-rule-strong text-text-primary hover:border-text-primary",
};

const Tier = ({ type, entries }) => {
  if (type.tier === "featured") {
    return (
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-12">
        {entries.map((entry, index) => (
          <FeaturedCard key={entry.slug} entry={entry} eager={index === 0} />
        ))}
      </div>
    );
  }
  if (type.tier === "standard") {
    return (
      <div className="flex flex-col gap-12">
        {entries.map((entry) => (
          <ProjectCard key={entry.slug} entry={entry} />
        ))}
      </div>
    );
  }
  return (
    <ul className="flex flex-col gap-12">
      {entries.map((entry) => (
        <CompactRow key={entry.slug} entry={entry} />
      ))}
    </ul>
  );
};

const Work = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [fixtures, setFixtures] = useState([]);
  // The prerendered HTML has no query string, so ignore ?type= until after
  // hydration; otherwise the first client render wouldn't match it.
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const wantsFixtures = import.meta.env.DEV && searchParams.has("fixtures");

  useEffect(() => {
    if (!wantsFixtures) {
      setFixtures([]);
      return;
    }
    import("../data/work.fixtures.js").then((m) => setFixtures(m.workFixtures));
  }, [wantsFixtures]);

  const entries = wantsFixtures ? [...work, ...fixtures] : work;
  const groups = WORK_TYPES.map((type) => ({
    type,
    entries: entries.filter((entry) => entry.type === type.id),
  })).filter((group) => group.entries.length > 0);

  const requested = hydrated ? searchParams.get("type") : null;
  const activeId = groups.some((g) => g.type.id === requested) ? requested : "all";
  const visible =
    activeId === "all" ? groups : groups.filter((g) => g.type.id === activeId);
  const visibleCount = visible.reduce((n, g) => n + g.entries.length, 0);
  // Section headings already group the work. Filters only earn their place
  // once the list is long enough to need narrowing.
  const showFilters = groups.length > 1 && entries.length >= 8;

  const selectType = (id) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (id === "all") next.delete("type");
        else next.set("type", id);
        return next;
      },
      { replace: true, preventScrollReset: true },
    );
  };

  const chips = [
    { id: "all", label: "All", count: entries.length },
    ...groups.map((g) => ({
      id: g.type.id,
      label: g.type.label,
      count: g.entries.length,
    })),
  ];

  return (
    <PageFrame>
        <section className="pb-16 pt-20 md:pb-20 md:pt-32 lg:pt-[120px]">
          <div className="page-container">
            <header>
              <h1 className="max-w-[12ch] text-[clamp(3rem,9vw,6rem)] font-normal leading-[0.92] tracking-[-0.04em] md:max-w-4xl md:leading-[88px]">
                Everything I&apos;ve designed and built.
              </h1>
              <p className="mt-8 max-w-[560px] text-xl text-accent">
                Case studies show the full process. Below them are client work
                and side quests, like hackathons and experiments.
              </p>
            </header>
          </div>
        </section>

        {showFilters && (
          <div className="py-5">
            <div className="page-container">
              <div
                role="group"
                aria-label="Filter by type"
                className="flex flex-wrap gap-2"
              >
                {chips.map((chip) => {
                  const active = chip.id === activeId;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => selectType(chip.id)}
                      className={`${chipBase} ${active ? chipStates.active : chipStates.inactive}`}
                    >
                      {chip.label}
                      <span className={active ? "opacity-60" : "text-accent"}>
                        {String(chip.count).padStart(2, "0")}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <section className="py-16 md:py-24">
          <div className="page-container">
            <p className="sr-only" aria-live="polite">
              Showing {visibleCount} {visibleCount === 1 ? "project" : "projects"}
            </p>

            <motion.div
              key={activeId}
              initial={{ opacity: 0.4 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
              className="flex flex-col gap-20 md:gap-24"
            >
              {visible.map(({ type, entries: items }) => (
                <section key={type.id} aria-labelledby={`work-${type.id}`}>
                  <div className="mb-8 border-t border-rule pt-6 md:mb-10">
                    <h2
                      id={`work-${type.id}`}
                      className="text-4xl font-normal leading-[1.1] tracking-[-0.03em] md:text-[40px] md:leading-[44px]"
                    >
                      {type.label}
                    </h2>
                  </div>
                  <Tier type={type} entries={items} />
                </section>
              ))}
            </motion.div>
          </div>
        </section>
        <CtaSection />
    </PageFrame>
  );
};

export default Work;
