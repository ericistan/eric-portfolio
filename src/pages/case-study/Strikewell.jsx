import React from "react";
import {
  Timer,
  Browsers,
  Waveform,
  CalendarCheck,
  PersonArmsSpread,
  RocketLaunch,
  Flag,
  Buildings,
  CalendarBlank,
  IdentificationBadge,
} from "@phosphor-icons/react";
import {
  SiAstro,
  SiTypescript,
  SiCss,
  SiCaldotcom,
  SiNetlify,
  SiClaude,
} from "react-icons/si";
import CaseStudyLayout from "../../components/CaseStudyLayout.jsx";
import CaseStudyImage from "../../components/CaseStudyImage.jsx";
import CaseStudyVideo from "../../components/CaseStudyVideo.jsx";
import BentoHighlights from "../../components/BentoHighlights.jsx";
import heroImage from "../../assets/strikewell/hero.webp";
import heroLoop from "../../assets/strikewell/hero-loop.mp4";
import clockVideo from "../../assets/strikewell/clock.mp4";
import clockPoster from "../../assets/strikewell/clock-poster.webp";
import motionVideo from "../../assets/strikewell/motion.mp4";
import motionPoster from "../../assets/strikewell/motion-poster.webp";
import entranceVideo from "../../assets/strikewell/entrance.mp4";
import entrancePoster from "../../assets/strikewell/entrance-poster.webp";
import stageVideo from "../../assets/strikewell/stage.mp4";
import stagePoster from "../../assets/strikewell/stage-poster.webp";
import cityVideo from "../../assets/strikewell/city.mp4";
import cityPoster from "../../assets/strikewell/city-poster.webp";
import paperAudit from "../../assets/strikewell/paper-audit.webp";
import paperColour from "../../assets/strikewell/paper-colour.webp";
import paperTypeCompare from "../../assets/strikewell/paper-type-t1-t4.webp";
import thenDesktop from "../../assets/strikewell/then-desktop.webp";
import nowDesktop from "../../assets/strikewell/now-desktop.webp";
import thenMobile from "../../assets/strikewell/then-mobile.webp";
import nowMobile from "../../assets/strikewell/now-mobile.webp";

const header = {
  heading: "Strikewell",
  description:
    "Strikewell is the coaching business of Henry Pham, a boxing coach in Vancouver. I built his current Webflow site in 2023. In 2026 I audited my own work and rebuilt the site from scratch in Astro, around one idea: every page is a fight, and its main sections are rounds on a clock. The rebuild is self-initiated and hasn't launched yet.",
  tags: [
    { label: "Web Design" },
    { label: "Motion" },
    { label: "Frontend Development" },
    { label: "Design System" },
    { label: "Client Work" },
    { label: "Solo Project" },
  ],
  details: [
    {
      label: "Client",
      description: "Strikewell Boxing and Performance",
      icon: <Buildings className="size-5" />,
    },
    {
      label: "Date",
      description: "2023, rebuilt 2026",
      icon: <CalendarBlank className="size-5" />,
    },
    {
      label: "Role",
      description: "Solo Designer & Developer",
      icon: <IdentificationBadge className="size-5" />,
    },
    {
      label: "Status",
      description: "Built, not launched yet",
      icon: <Flag className="size-5" />,
    },
  ],
  image: {
    src: heroImage,
    alt: "Strikewell homepage hero with the round clock in the top bar",
  },
  video: {
    src: heroLoop,
    label:
      "The Strikewell hero loading: the photo settles, the wordmark rises and two pills pop in",
  },
};

const builtItems = [
  {
    icon: <Timer className="size-6" />,
    title: "Round Clock",
    description:
      "Driven by scroll. Each round counts down 3:00, the gaps read REST, and the page ends on FINAL BELL.",
  },
  {
    icon: <Browsers className="size-6" />,
    title: "Seven Pages",
    description:
      "Home, private training, group training, City classes, booking, privacy and terms, plus a 404.",
  },
  {
    icon: <Waveform className="size-6" />,
    title: "Motion System",
    description:
      "Two easing tokens and one heading reveal, skipped under reduced motion. Hover effects only run on devices that hover.",
  },
  {
    icon: <CalendarCheck className="size-6" />,
    title: "Booking",
    description:
      "An inline Cal.com calendar with a no-JavaScript fallback, and an Instagram DM for people who'd rather message.",
  },
  {
    icon: <PersonArmsSpread className="size-6" />,
    title: "Accessibility",
    description:
      "A skip link, a native dialog menu that returns focus, visible focus states and 44px tap targets.",
  },
  {
    icon: <RocketLaunch className="size-6" />,
    title: "Launch Plumbing",
    description:
      "Canonical and Open Graph tags, a sitemap, robots.txt, and a Netlify config with long cache headers for fonts.",
  },
];

const techStack = [
  {
    label: "Astro",
    icon: <SiAstro className="size-10" style={{ color: "#FF5D01" }} />,
  },
  {
    label: "TypeScript",
    icon: <SiTypescript className="size-10" style={{ color: "#3178C6" }} />,
  },
  {
    label: "CSS",
    icon: <SiCss className="size-10" style={{ color: "#663399" }} />,
  },
  {
    label: "Cal.com",
    icon: <SiCaldotcom className="size-10" style={{ color: "#FFFFFF" }} />,
  },
  {
    label: "Netlify",
    icon: <SiNetlify className="size-10" style={{ color: "#00C7B7" }} />,
  },
  {
    label: "Claude Code",
    icon: <SiClaude className="size-10" style={{ color: "#D97757" }} />,
  },
];

// Two images side by side, each with a mono label above it.
const Pair = ({ items, className = "sm:grid-cols-2" }) => (
  <div className={`my-8! grid grid-cols-1 gap-4 md:my-10! ${className}`}>
    {items.map((item) => (
      <figure key={item.label}>
        <figcaption className="mb-2 font-mono text-sm text-text-primary/60">
          {item.label}
        </figcaption>
        <CaseStudyImage
          src={item.src}
          alt={item.alt}
          spacing={false}
          className="rounded-[4px] border border-rule"
        />
      </figure>
    ))}
  </div>
);

const sections = [
  {
    id: "story",
    label: "The story",
    content: (
      <>
        <p>
          This is the third version of Henry's site, and the second one I've
          built.
        </p>
        <p>
          Henry Pham coaches boxing across Vancouver. His first website was
          built by an overseas agency. The design was inconsistent and replies
          were slow, so he ended that arrangement. I took over in 2023 and
          rebuilt the site in Webflow. That version is still live.
        </p>
        <p>
          Strikewell has no venue of its own. Henry and Meghan Zafaralla coach
          at community centres and partner venues across the city. The site has
          one job: send each visitor to the right path, whether that's 1-on-1
          coaching, a small group or a City of Vancouver class.
        </p>
        <p>
          Since 2023 I've got better at design and at building, and I'd been
          holding onto ideas for this site. In December 2026 I started again
          from an empty file. Nobody asked for it and it isn't a paid brief. I
          chose to do it for a real client, with a real business behind it.
        </p>
      </>
    ),
  },
  {
    id: "audit",
    label: "The audit",
    content: (
      <>
        <p>I started by taking apart my own site.</p>
        <p>
          Before designing anything, I marked up the live homepage in Paper, the
          design tool I used for this project. Most of these were my own
          decisions from 2023.
        </p>
        <ul>
          <li>
            <strong>The hero shows the name and hides the offer.</strong> No
            headline, no location and no call to action above the fold.
          </li>
          <li>
            <strong>Three calls to action, no stated next step.</strong> A
            visitor can't tell if they're about to book, call or register.
          </li>
          <li>
            <strong>The proof is hidden.</strong> A carousel showed one
            testimonial at a time, in grey text that fails AA contrast.
          </li>
          <li>
            <strong>Heavy for what it does.</strong> 17 TTF font files, 96
            images with 90 missing their dimensions, and six Google Maps iframes
            on the home page.
          </li>
          <li>
            <strong>Motion without a job.</strong> 62 Webflow interactions, with
            30 elements starting at opacity 0.
          </li>
        </ul>
        <CaseStudyImage
          src={paperAudit}
          alt="Paper board titled Homepage teardown: the old Strikewell homepage with eleven numbered problems annotated beside it"
        />
      </>
    ),
  },
  {
    id: "concept",
    label: "The concept",
    content: (
      <>
        <p>Every page is a fight.</p>
        <p>
          My first high-fidelity homepage was calm and editorial. It was tidy
          and it had no pulse, so I threw it out. I built three motion
          directions as one page with a picker. Round by Round framed the page
          as a timed fight. Impact was a kinetic type poster. Under the Lights
          used a spotlight and captions.
        </p>
        <CaseStudyVideo
          src={motionVideo}
          poster={motionPoster}
          label="A prototype page switching between three homepage motion directions, each scrolled a few screens"
          caption="Three directions, one prototype page. I clicked through them and scrolled each one."
        />
        <p>
          I picked parts of each. The black-and-white photo, the rise motion and
          the fight clock came from Round by Round. The list of training paths
          that reacts to hover came from Impact. I cut a full-screen bell wipe
          because it stopped the scroll, and a cursor spotlight because it hid
          the offer.
        </p>
        <p>
          Two ideas came back after the first build. The slit that opens into a
          photo, from Under the Lights, now sits under the private training
          hero. The scroll-scrubbed combo from Round by Round runs on the group
          training page. Both use still photos where the prototypes planned
          video.
        </p>
        <h3>The round clock</h3>
        <p>
          The main sections of a page are its rounds. Each one gets a 3:00
          countdown, scaled to its own scroll height, so a long section and a
          short one both take three minutes. Between rounds it reads REST and
          counts down 1:00. After the last round it reads FINAL BELL.
        </p>
        <CaseStudyVideo
          src={clockVideo}
          poster={clockPoster}
          label="The Strikewell homepage scrolled from top to bottom while the round clock in the top bar counts down, rests and ends on FINAL BELL"
          caption="One scroll from top to bottom. Watch the clock in the top bar."
        />
        <p>
          The clock reads scroll position, so it still works with reduced motion
          turned on. Below 768px it's hidden, because on a phone it covered
          content.
        </p>
      </>
    ),
  },
  {
    id: "system",
    label: "The system",
    content: (
      <>
        <p>The system started from what the brand already had.</p>
        <h3>Colour</h3>
        <p>
          The old site already used a red and a blue. In a ring those are the
          two corners, so I gave each one a job. During the build blue became
          the primary colour, and red was cut down to one thing: the live dot in
          the clock.
        </p>
        <CaseStudyImage
          src={paperColour}
          alt="Design system page titled Red corner, blue corner, with colour ramps and semantic tokens for day and night"
        />
        <h3>Type</h3>
        <p>
          Henry already holds a Helvetica Now licence. I tested it against
          Bricolage Grotesque in the hero, by day and by night, and kept
          Helvetica Now. The licence has no Condensed cut, so the condensed
          headlines are Display Black squashed to 79% width with{" "}
          <code>scaleX</code>. It's a workaround.
        </p>
        <CaseStudyImage
          src={paperTypeCompare}
          alt="Four hero studies comparing Helvetica Now and Bricolage Grotesque in light and dark themes"
        />
        <h3>Motion</h3>
        <p>
          Entrances share one easing token,{" "}
          <code>cubic-bezier(0.23, 1, 0.32, 1)</code>, and headings below the
          fold rise from behind their baseline once. Under{" "}
          <code>prefers-reduced-motion</code> the entrances become a plain fade
          and the rest is skipped.
        </p>
      </>
    ),
  },
  {
    id: "stack",
    label: "The stack",
    content: (
      <>
        <p>Static pages, plain CSS and a little script.</p>
        <div className="flex flex-wrap gap-x-8 gap-y-6 py-2">
          {techStack.map((tech) => (
            <div key={tech.label} className="flex flex-col items-center gap-2">
              {tech.icon}
              <span className="text-sm text-text-primary/70">{tech.label}</span>
            </div>
          ))}
        </div>
        <ul>
          <li>
            <strong>Astro, with no framework on the page.</strong> Every page is
            static HTML. The clock, the menu and the pinned sections are small
            TypeScript scripts.
          </li>
          <li>
            <strong>Plain CSS on tokens.</strong> Colour, type, spacing and
            easing live in custom properties, written up in the Paper design
            system first.
          </li>
          <li>
            <strong>Cal.com and Netlify.</strong> The booking embed resizes with
            its content and falls back to a plain iframe without JavaScript.
            Netlify builds a preview of every pull request.
          </li>
          <li>
            <strong>
              Claude Code for the build, with me making the calls.
            </strong>{" "}
            I set the direction, wrote the briefs and picked every option,
            including the ones in the prototype clips below. Claude Code built
            the prototype pages and much of the production code from those
            briefs, which is why I could try three wordmark entrances and four
            City layouts. The commits carry its co-author line.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "prototypes",
    label: "Prototypes",
    content: (
      <>
        <p>When I couldn't decide from a static frame, I built the options.</p>
        <p>
          Each open question got a throwaway page with a picker. I looked at the
          options moving, chose one, and deleted the page. The clips below are
          those pages, restored from old checkpoints.
        </p>
        <h3>How the wordmark enters</h3>
        <CaseStudyVideo
          src={entranceVideo}
          poster={entrancePoster}
          label="A prototype switching between four wordmark entrances: none, Combination, Impact and Rise"
          caption="Current (no entrance), Combination, Impact, then Rise."
        />
        <p>
          Rise shipped: the whole word comes up from behind its baseline in
          900ms. A shine clipped to the letters sweeps every five seconds.
        </p>
        <h3>Three steps, two photos and one vertical video</h3>
        <CaseStudyVideo
          src={stageVideo}
          poster={stagePoster}
          label="A prototype switching the What you get section between four layouts, each scrolled through"
          caption="Current, Reveal, Full-bleed, then Pinned stage."
        />
        <p>
          In the old stacked rows the vertical video never matched the photos.
          Pinned stage shipped: one 4:5 frame stays still while the steps change
          beside it. Below 1024px and under reduced motion it falls back to
          stacked rows.
        </p>
        <h3>A City classes page with no timetable</h3>
        <CaseStudyVideo
          src={cityVideo}
          poster={cityPoster}
          label="A prototype switching the City of Vancouver classes page between five layouts, each scrolled through"
          caption="Current, Pathway, Centres, No timetable, then Streamlined."
        />
        <p>
          The City of Vancouver runs registration on ActiveNet. An earlier
          version synced a timetable from it, which meant a build job and a
          stale-data state, all to repeat what ActiveNet already shows.
          Streamlined shipped. The page only shows facts that don't change by
          season, and every class button goes to ActiveNet.
        </p>
      </>
    ),
  },
  {
    id: "booking",
    label: "Booking",
    content: (
      <>
        <p>
          On the Webflow site, booking was an email form. It drew spam, and the
          real enquiries arrived with no context.
        </p>
        <p>
          The rebuild has two routes. The main one is a free intro call booked
          on Cal.com, embedded in the page. The other is an Instagram DM, for
          people who'd rather message.
        </p>
      </>
    ),
  },
  {
    id: "then-and-now",
    label: "Then and now",
    content: (
      <>
        <p>The 2023 hero had two ideas worth keeping.</p>
        <p>
          It had a ghosted, condensed wordmark and two floating pills. I kept
          both. The new hero still leads with the name. It now shows the
          location. The wordmark rises on load, and the pills sit clear of the
          letters with their own icons. The top bar gained the clock and a
          single booking button.
        </p>
        <Pair
          items={[
            {
              label: "2023, Webflow",
              src: thenDesktop,
              alt: "The 2023 Webflow homepage hero on desktop",
            },
            {
              label: "2026, Astro",
              src: nowDesktop,
              alt: "The 2026 Astro homepage hero on desktop",
            },
          ]}
        />
        <p>
          On a phone the new lockup goes tall and condensed again. That's a
          deliberate echo of the old one.
        </p>
        <Pair
          className="mx-auto max-w-xl grid-cols-2!"
          items={[
            {
              label: "2023, Webflow",
              src: thenMobile,
              alt: "The 2023 Webflow homepage hero on a phone",
            },
            {
              label: "2026, Astro",
              src: nowMobile,
              alt: "The 2026 Astro homepage hero on a phone",
            },
          ]}
        />
      </>
    ),
  },
  {
    id: "built",
    label: "What I built",
    content: (
      <div className="flex justify-center">
        <BentoHighlights items={builtItems} />
      </div>
    ),
  },
  {
    id: "open",
    label: "What's open",
    content: (
      <>
        <p>It's built and it isn't live. There are no results to report yet.</p>
        <ul>
          <li>
            <strong>Launch.</strong> strikewell.ca still points at the Webflow
            site. The booking calendar uses a test event until Henry's Cal.com
            account is set up.
          </li>
          <li>
            <strong>Real devices.</strong> I checked it from 360px to 1440px
            with reduced motion and emulated touch. I haven't tested it on a
            real phone.
          </li>
          <li>
            <strong>Editing.</strong> Henry can't run a dev environment, so
            content editing has to happen in a browser. Sanity is the plan and
            it isn't built.
          </li>
        </ul>
        <p>
          Once it's live, the first thing I'll watch is whether people book
          intro calls.
        </p>
      </>
    ),
  },
];

const Strikewell = () => {
  return <CaseStudyLayout header={header} sections={sections} />;
};

export default Strikewell;
