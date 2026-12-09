import {
  BranchIcon,
  CompassIcon,
  GridIcon,
  MagnifierIcon,
} from "./HowIWorkIcons";

export const HowIWorkSectionDefaults = {
  heading: "How I work.",
  subheading: "I try new tools early and keep what helps me ship.",
  steps: [
    {
      title: "Explore",
      Icon: CompassIcon,
      description:
        "Before I design anything, I ask if it should exist, who it's for, and what problem it solves. I want to understand the business, the people it serves, their culture and what they want to be.\n\nI talk to the people behind the product and listen for what they care about. Those details end up shaping the build. Small, personal, on-brand touches are what I enjoy building most.",
    },
    {
      title: "Systemise",
      Icon: GridIcon,
      description:
        "I frame the problem with the team and go back and forth on what the product needs. Together we map the edge cases, the features and the tech stack they call for.\n\nOnce a design leaves Figma or Paper.design, I build its components in Storybook to prototype every state.",
    },
    {
      title: "Build",
      Icon: BranchIcon,
      description:
        "I build with Claude Code and other models, with T3 Code as the orchestrator. A bigger model plans, smaller models write the code, and several agents run at once.\n\nI review every diff before I open a PR, so the design and architecture calls stay mine.",
    },
    {
      title: "Check",
      Icon: MagnifierIcon,
      description:
        "Before anything ships, agents run review skills on it. Mostly Emil Kowalski's design skills, which help me with UI animation, responsive layouts, accessibility and prototyping.\n\nThen I ask the last question myself: does this make sense?",
    },
  ],
};

const HowIWorkSection = (props) => {
  const { heading, subheading, steps } = {
    ...HowIWorkSectionDefaults,
    ...props,
  };

  return (
    <section className="px-[5%] py-20 md:py-28 lg:py-32">
      <div className="page-container">
        <h2 className="mb-10 max-w-[820px] text-4xl font-normal leading-[1.08] tracking-[-0.035em] md:mb-12 md:text-[48px] md:leading-[52px]">
          {heading} <span className="heading-muted">{subheading}</span>
        </h2>
        <ol className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {steps.map((step) => (
            <li
              key={step.title}
              className="how-step border border-rule p-6 transition-colors duration-200 hover:border-mint"
            >
              <step.Icon />
              <h3 className="mb-4 mt-5 text-[22px] font-normal leading-[1.2] tracking-[-0.01em]">
                {step.title}
              </h3>
              <p className="whitespace-pre-line text-accent">
                {step.description}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
};

export default HowIWorkSection;
