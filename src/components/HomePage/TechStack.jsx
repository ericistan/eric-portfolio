import {
  SiJavascript,
  SiReact,
  SiTailwindcss,
  SiFigma,
  SiWebflow,
  SiClaude,
  SiStorybook,
  SiThreedotjs,
  SiFramer,
  SiGreensock,
  SiTypescript,
  SiVite,
  SiNetlify,
  SiLottiefiles,
  SiRive,
  SiMeta,
  SiVercel,
  SiDeepseek,
  SiMoonshotai,
} from "react-icons/si";
import { RiGrokAiFill, RiOpenaiFill } from "react-icons/ri";
import FallingText from "../FallingText";
import { useSafeReducedMotion } from "../../lib/useSafeReducedMotion";
import PaperIcon from "../icons/PaperIcon";

const TechStack = (props) => {
  const { heading, dropHint, groups } = {
    ...TechStackDefaults,
    ...props,
  };
  const reducedMotion = useSafeReducedMotion();

  return (
    <section className="px-[5%] py-20 md:py-28 lg:py-32">
      <div className="page-container">
        <div className="mb-12 md:mb-16">
          <h2 className="max-w-[820px] text-4xl font-normal leading-[1.08] tracking-[-0.035em] md:text-[48px] md:leading-[52px]">
            {heading}
            {/* Only promise the drop when it can happen. */}
            {!reducedMotion && (
              <>
                {" "}
                <span className="heading-muted">{dropHint}</span>
              </>
            )}
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:gap-8">
          {groups.map((group) => (
            <div key={group.label}>
              <p className="label-mono mb-3 text-accent">{group.label}</p>
              <div className="bg-dots h-[300px] overflow-hidden rounded-[4px] border border-rule md:h-[400px]">
                <FallingText
                  items={group.items}
                  trigger="click"
                  gravity={1.5}
                  fontSize="0.9375rem"
                  mouseConstraintStiffness={0.9}
                  figure={group.figure}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

const iconClass = "size-4 shrink-0";

export const TechStackDefaults = {
  heading: "Tools I work with.",
  dropHint: "Click a box to drop them.",
  groups: [
    {
      label: "Design",
      figure: "stickman",
      items: [
        { label: "Paper.design", icon: <PaperIcon className={iconClass} />, highlight: true },
        { label: "Figma", icon: <SiFigma className={iconClass} />, highlight: true },
        { label: "Storybook", icon: <SiStorybook className={iconClass} /> },
        { label: "Framer Motion", icon: <SiFramer className={iconClass} /> },
        { label: "LottieFiles Creator", icon: <SiLottiefiles className={iconClass} /> },
        { label: "Rive", icon: <SiRive className={iconClass} /> },
        { label: "Mobbin" },
      ],
    },
    {
      label: "Build",
      figure: "duck",
      items: [
        { label: "React", icon: <SiReact className={iconClass} />, highlight: true },
        { label: "JavaScript", icon: <SiJavascript className={iconClass} />, highlight: true },
        { label: "TypeScript", icon: <SiTypescript className={iconClass} /> },
        { label: "Tailwind", icon: <SiTailwindcss className={iconClass} />, highlight: true },
        { label: "GSAP", icon: <SiGreensock className={iconClass} /> },
        { label: "Three.js", icon: <SiThreedotjs className={iconClass} /> },
        { label: "Vite", icon: <SiVite className={iconClass} /> },
        { label: "Netlify", icon: <SiNetlify className={iconClass} /> },
        { label: "Webflow", icon: <SiWebflow className={iconClass} /> },
        { label: "Vercel", icon: <SiVercel className={iconClass} /> },
      ],
    },
    {
      label: "AI",
      figure: "bot",
      items: [
        { label: "Claude Code", icon: <SiClaude className={iconClass} />, highlight: true },
        { label: "Grok", icon: <RiGrokAiFill className={iconClass} /> },
        { label: "Muse", icon: <SiMeta className={iconClass} /> },
        { label: "Codex", icon: <RiOpenaiFill className={iconClass} /> },
        { label: "DeepSeek", icon: <SiDeepseek className={iconClass} /> },
        { label: "Kimi", icon: <SiMoonshotai className={iconClass} /> },
        { label: "Emil Kowalski skills" },
        { label: "gstack" },
        { label: "Matt Pocock skills" },
      ],
    },
  ],
};

export default TechStack;
