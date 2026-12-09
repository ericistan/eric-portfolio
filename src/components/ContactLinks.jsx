import { FaXTwitter } from "react-icons/fa6";
import {
  BiEnvelope,
  BiLogoLinkedinSquare,
  BiLogoGithub,
  BiCopy,
} from "react-icons/bi";
import { RxArrowTopRight } from "react-icons/rx";
import { CopySwap, useCopyEmail } from "./CopyEmailButton";
import ericLinkedinProfileImage from "../assets/eric-linkedin-profile.webp";

// Linktree-style stack: one column of identical 56px pill rows. Email is the
// only filled row (the main action); the rest are outlined like the site's
// secondary pills. Icon slot, label, mono detail, trailing action.
const rowBase =
  "group grid min-h-14 w-full grid-cols-[20px_auto_minmax(0,1fr)_16px] items-center gap-x-4 rounded-full px-5 text-left transition-[color,background-color,border-color,transform] duration-[120ms] ease-out active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint";
const rowPrimary = "bg-mint text-background-primary hover:bg-text-primary";
const rowOutline =
  "border border-rule-strong text-text-primary hover:border-mint";

const RowDetail = ({ children, className = "" }) => (
  <span className={`label-ui min-w-0 justify-self-end truncate ${className}`}>{children}</span>
);

const EmailRow = ({ link }) => {
  const { copied, copy } = useCopyEmail(link.email, `mailto:${link.email}`);

  return (
    <button type="button" onClick={copy} className={`${rowBase} ${rowPrimary}`}>
      <span aria-live="polite" className="sr-only">
        {copied ? "Email copied" : ""}
      </span>
      <link.Icon aria-hidden="true" className="size-5" />
      <CopySwap copied={copied} align="justify-start">
        {link.title}
      </CopySwap>
      <RowDetail>{link.email}</RowDetail>
      <BiCopy aria-hidden="true" className="size-4" />
    </button>
  );
};

const LinkRow = ({ link }) => (
  <a
    href={link.url}
    target="_blank"
    rel="noreferrer"
    className={`${rowBase} ${rowOutline}`}
  >
    <link.Icon aria-hidden="true" className="size-5" />
    <span>{link.title}</span>
    <RowDetail className="text-accent">{link.detail}</RowDetail>
    <RxArrowTopRight
      aria-hidden="true"
      className="size-4 text-accent transition-[transform,color] duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-mint group-focus-visible:text-mint motion-reduce:translate-x-0! motion-reduce:translate-y-0!"
    />
  </a>
);

const ContactLinks = (props) => {
  const { author, email, links } = {
    ...ContactLinksDefaults,
    ...props,
  };

  return (
    <section className="flex min-h-[calc(100dvh-180px)] items-center py-16 md:py-24">
      <div className="page-container">
        <div className="mx-auto flex max-w-md flex-col items-center text-center">
          <img
            src={author.avatar.src}
            alt={author.avatar.alt}
            width={96}
            height={96}
            className="size-24 rounded-full object-cover"
          />
          <h1 className="mt-6 text-4xl font-normal leading-[1.08] tracking-[-0.035em]">
            {author.fullName}
          </h1>
          <p className="label-mono mt-3 text-accent">{author.tagline}</p>
          <p className="mt-4 text-pretty text-accent">{author.bio}</p>

          <ul className="mt-10 flex w-full flex-col gap-3">
            <li>
              <EmailRow link={email} />
            </li>
            {links.map((link) => (
              <li key={link.title}>
                <LinkRow link={link} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};

export const ContactLinksDefaults = {
  author: {
    avatar: {
      src: ericLinkedinProfileImage,
      alt: "Eric Tan",
    },
    fullName: "Eric Tan",
    tagline: "Design engineer · Singapore",
    bio: "Design Engineer at Zenko.gg. I design and build products.",
  },
  email: {
    title: "Email",
    email: "eric.tanms@gmail.com",
    Icon: BiEnvelope,
  },
  links: [
    {
      title: "LinkedIn",
      detail: "/in/ericistan",
      url: "https://www.linkedin.com/in/ericistan",
      Icon: BiLogoLinkedinSquare,
    },
    {
      title: "GitHub",
      detail: "@ericistan",
      url: "https://github.com/ericistan",
      Icon: BiLogoGithub,
    },
    {
      title: "X",
      detail: "@ericistan",
      url: "https://x.com/ericistan",
      Icon: FaXTwitter,
    },
  ],
};

export default ContactLinks;
