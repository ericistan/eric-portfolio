const AboutMeSection = (props) => {
  const { heading, description, milestones } = {
    ...AboutMeSectionDefaults,
    ...props,
  };

  return (
    <section className="px-[5%] py-20 md:py-28 lg:py-32">
      <div className="page-container grid grid-cols-1 gap-12 lg:grid-cols-[360px_1fr] lg:gap-16">
        <div>
          <h2 className="mb-6 text-4xl font-normal leading-[1.08] tracking-[-0.035em] md:text-[48px] md:leading-[52px]">
            {heading}
          </h2>
          <p className="text-accent">{description}</p>
        </div>
        <ol>
          {milestones.map((milestone, index) => (
            <li
              key={index}
              className="grid grid-cols-1 gap-3 border-t border-rule py-8 first:pt-6 md:grid-cols-[220px_1fr] md:gap-x-8"
            >
              <p className="label-mono text-accent">
                {milestone.year ? `${milestone.year} · ` : ""}
                {milestone.label}
              </p>
              <div>
                <h3 className="mb-3 text-[22px] font-normal leading-[1.2] tracking-[-0.01em]">
                  {milestone.heading}
                </h3>
                <p className="whitespace-pre-line text-accent">{milestone.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
};

export const AboutMeSectionDefaults = {
  heading: "How I got here.",
  description:
    "I like to get close to how a thing works for the people using it, then build it. I try new tools early and keep what helps me ship.",
  milestones: [
    {
      year: "2025–now",
      label: "Zenko.gg",
      heading: "Part-time design engineer",
      description:
        "I joined on UX/UI and took on the front-end as well. I design in Paper.design, write the Storybook stories, and ship to production in React every week.",
    },
    {
      year: "2026",
      label: "General Assembly",
      heading: "Software Engineering Bootcamp",
      description:
        "I wanted to build what I design without waiting on a handoff. I built Formjo solo and KoinSight with two teammates.",
    },
    {
      year: "2023–25",
      label: "Metafyed",
      heading: "Co-founder and UX/UI designer",
      description:
        "I led UX/UI from zero to MVP for a marketplace that tokenizes real-world assets, with smart contract flows across 10 live projects. I coordinated with our engineering team in China. I also designed and built the landing page. The platform grew to 57,000+ walleted users and $25M in underlying asset value.\n\nWe went through two Draper University accelerator programs in Silicon Valley. I represented Metafyed at TOKEN2049 in Dubai and Singapore, and ran our HK FinTech Week 2025 events on my own.",
    },
    {
      year: "2021–22",
      label: "Web3 & Freelance",
      heading: "Chainlink Advocate and Webflow sites for founders",
      description:
        "I volunteered as a Chainlink Advocate. I also designed and shipped Webflow sites for founders. One of them was Culminate Security, later acquired by Datadog.",
    },
    {
      year: "2015–18",
      label: "Before design",
      heading: "F&B manufacturing, then design school",
      description:
        "I worked on the factory floor and ran an ERP rollout, which taught me how a business runs end to end. Then I studied UX/UI at Red Academy and Vancouver Film School.",
    },
  ],
};

export default AboutMeSection;
