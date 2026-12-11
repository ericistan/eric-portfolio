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
        "Before I design anything, I ask if it should exist, who it's for, and what problem it solves. I want to understand the business, the people it serves, their culture and what they want to be.",
    },
    {
      title: "Systemise",
      Icon: GridIcon,
      description:
        "I frame the problem with the team and map the edge cases, features and tech stack it calls for. Then I build each component in Storybook and prototype every state.",
    },
    {
      title: "Build",
      Icon: BranchIcon,
      description:
        "I build with Claude Code and other models, with T3 Code as the orchestrator. A bigger model plans, smaller models write the code, and I review the changes with tests before a PR goes up.",
    },
    {
      title: "Check",
      Icon: MagnifierIcon,
      description:
        "Before anything ships, agents run review skills on it. Mostly Emil Kowalski's design skills, which help me with UI animation, responsive layouts, accessibility and prototyping.",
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
