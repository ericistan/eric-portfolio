import { BiLogoLinkedinSquare } from "react-icons/bi";
import CopyEmailButton from "../CopyEmailButton";
import { pillBase, pillOutline, pillPrimary } from "../pill";

const EMAIL = "eric.tanms@gmail.com";

const CtaSection = (props) => {
  const { heading, description, linkedinUrl } = {
    ...CtaSectionDefaults,
    ...props,
  };

  return (
    <section className="px-[5%] py-16 md:py-24 lg:py-28">
      <div className="page-container">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
          <h2 className="text-[clamp(3.5rem,9vw,6rem)] font-normal leading-none tracking-[-0.04em]">
            {heading}
          </h2>
          <div className="flex max-w-md flex-col gap-6">
            <p className="text-md text-pretty text-accent">{description}</p>
            <div className="flex flex-wrap items-center gap-3">
              <CopyEmailButton
                email={EMAIL}
                className={`${pillBase} ${pillPrimary}`}
              />
              <a
                href={linkedinUrl}
                target="_blank"
                rel="noreferrer"
                className={`${pillBase} ${pillOutline}`}
              >
                <BiLogoLinkedinSquare className="size-4" />
                LinkedIn
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export const CtaSectionDefaults = {
  heading: "Let's talk.",
  description:
    "I'm looking for a full-time design engineer role. Email or LinkedIn is the fastest way to reach me.",
  linkedinUrl: "https://www.linkedin.com/in/ericistan",
};

export default CtaSection;
