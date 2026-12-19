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
import menuVideo from "../../assets/strikewell/menu.mp4";
import menuPoster from "../../assets/strikewell/menu-poster.webp";
import stageVideo from "../../assets/strikewell/stage.mp4";
import stagePoster from "../../assets/strikewell/stage-poster.webp";
import cityVideo from "../../assets/strikewell/city.mp4";
import cityPoster from "../../assets/strikewell/city-poster.webp";
import paperAudit from "../../assets/strikewell/paper-audit.webp";
import paperColour from "../../assets/strikewell/paper-colour.webp";
import paperType from "../../assets/strikewell/paper-type.webp";
import paperTypeCompare from "../../assets/strikewell/paper-type-t1-t4.webp";
import paperStructure from "../../assets/strikewell/paper-structure.webp";
import paperProofVariants from "../../assets/strikewell/paper-proof-variants.webp";
import cityCobrand from "../../assets/strikewell/city-cobrand.webp";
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
          Since then I've got better at design and at building. I'd also been
          holding onto ideas for this site, like a clock that runs as you
          scroll. In December 2026 I started again from an empty file.
        </p>
        <p>
          Nobody asked for this rebuild. It isn't a paid brief. I chose to do it
          for a real client, with a real business behind it.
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
          Before designing anything, I captured the live homepage and marked up
          what was wrong with it in Paper, the design tool I used for this
          project. Most of these were my own decisions from 2023.
        </p>
        <ul>
          <li>
            <strong>The hero shows the name and hides the offer.</strong> A
            ghosted wordmark over a dimmed photo. No headline, no location and
            no call to action above the fold.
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
          <li>
            <strong>Loose ends.</strong> Two price tables that disagree, two H1s
            on the home page, and leftover lorem ipsum.
          </li>
        </ul>
        <CaseStudyImage
          src={paperAudit}
          alt="Paper board titled Homepage teardown: the old Strikewell homepage with eleven numbered problems annotated beside it"
        />
        <h3>What the business needs</h3>
        <p>
          Strikewell has no venue of its own. Henry and Meghan Zafaralla coach
          at community centres and partner venues across the city. City of
          Vancouver classes needed more room on the site. 1-on-1 coaching is the
          part Henry wants to grow. The site has to send each visitor down the
          right path.
        </p>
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
          My first high-fidelity homepage was calm and editorial. The design
          system I'd written even cut scroll reveals and count-ups. It was tidy
          and it had no pulse, so I threw it out.
        </p>
        <p>
          I built three motion directions as one page with a picker. Round by
          Round framed the page as a timed fight. Impact was a kinetic type
          poster. Under the Lights used a spotlight and captions.
        </p>
        <CaseStudyVideo
          src={motionVideo}
          poster={motionPoster}
          label="A prototype page switching between three homepage motion directions, each scrolled a few screens"
          caption="Three directions, one prototype page. I clicked through them and scrolled each one."
        />
        <p>
          I didn't pick one direction. I picked parts of each. The
          black-and-white photo, the rise motion and the fight clock came from
          Round by Round. The list of training paths that reacts to hover came
          from Impact. Its punch marquee became a simpler scrolling band of
          keywords.
        </p>
        <h3>What I cut</h3>
        <ul>
          <li>
            <strong>A full-screen ROUND 2 bell wipe.</strong> It stopped the
            scroll. The clock in the bar keeps the round idea without getting in
            the way.
          </li>
          <li>
            <strong>A frame-scrubbed first round.</strong> It needs real footage
            converted to image sequences, and a long pinned section is fragile
            on mobile.
          </li>
          <li>
            <strong>A cursor spotlight hero.</strong> It was the most expensive
            effect and it hid the offer.
          </li>
          <li>
            <strong>A pinned video and a captioned section with Henry.</strong>{" "}
            Both came from Under the Lights. I planned to keep them and cut them
            during the build.
          </li>
          <li>
            <strong>Opt-in sound.</strong> Dropped for now.
          </li>
        </ul>
        <h3>The round clock</h3>
        <p>
          The main sections of a page are its rounds. Each one gets a 3:00
          countdown, scaled to its own scroll height. A long section and a short
          one both take three minutes on the clock. In the gap between rounds it
          reads REST and counts down 1:00. After the last round it reads FINAL
          BELL.
        </p>
        <CaseStudyVideo
          src={clockVideo}
          poster={clockPoster}
          label="The Strikewell homepage scrolled from top to bottom while the round clock in the top bar counts down, rests and ends on FINAL BELL"
          caption="One scroll from top to bottom. Watch the clock in the top bar."
        />
        <ul>
          <li>The home page has five rounds. The booking page has two.</li>
          <li>
            The clock reads scroll position, so it still works with reduced
            motion turned on.
          </li>
          <li>
            Below 768px the clock is hidden. On a phone it covered content.
          </li>
          <li>The red dot is the only red left on the site.</li>
        </ul>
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
          two corners, so I gave each one a job: red acts, blue places. During
          the build blue became the primary colour. Red was cut down to one
          thing, the live dot in the clock.
        </p>
        <CaseStudyImage
          src={paperColour}
          alt="Design system page titled Red corner, blue corner, with colour ramps and semantic tokens for day and night"
        />
        <h3>Type</h3>
        <p>
          Henry already holds a Helvetica Now licence. I tested it against
          Bricolage Grotesque in the hero, by day and by night, and kept
          Helvetica Now.
        </p>
        <CaseStudyImage
          src={paperTypeCompare}
          alt="Four hero studies comparing Helvetica Now and Bricolage Grotesque in light and dark themes"
        />
        <p>
          The licence has no Condensed cut. The condensed headlines are Display
          Black squashed to 79% width with <code>scaleX</code>. It's a
          workaround.
        </p>
        <CaseStudyImage
          src={paperType}
          alt="Design system page titled One family, two stances, showing the full type scale"
        />
        <h3>One theme</h3>
        <p>
          The first plan switched between a day and a night theme by the
          visitor's local time. You can still see the toggle in the studies
          above. I dropped it once I approved the dark landing page as the
          source of truth for code.
        </p>
        <h3>Motion and structure</h3>
        <p>
          Entrances share one easing token,{" "}
          <code>cubic-bezier(0.23, 1, 0.32, 1)</code>. Pills use a second one
          with a small overshoot. Headings below the fold rise from behind their
          baseline once, over 900ms. Under <code>prefers-reduced-motion</code>{" "}
          the entrances become a plain fade and the rest is skipped. Hover
          effects only run on devices that actually hover.
        </p>
        <CaseStudyImage
          src={paperStructure}
          alt="Design system page titled Square corners, no tricks, showing the spacing scale and 12-column grid"
        />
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
          Combination raises each letter 38ms apart. Impact snaps in from a
          blur. Rise shipped: the whole word comes up from behind its baseline
          in 900ms. A shine clipped to the letters was added later. It sweeps
          every five seconds.
        </p>
        <h3>The menu button</h3>
        <CaseStudyVideo
          src={menuVideo}
          poster={menuPoster}
          width={1920}
          height={640}
          label="A prototype switching the top bar menu button between four styles"
          caption="Current, Icon + label, Icon button, then Outlined."
        />
        <p>
          Outlined shipped. It's a real button with a hairline border, the same
          44px height as the booking button beside it. On phones it collapses to
          an icon.
        </p>
        <h3>Three steps, two photos and one vertical video</h3>
        <CaseStudyVideo
          src={stageVideo}
          poster={stagePoster}
          label="A prototype switching the What you get section between four layouts, each scrolled through"
          caption="Current, Reveal, Full-bleed, then Pinned stage."
        />
        <ul>
          <li>
            <strong>Current, stacked rows.</strong> The vertical video's frame
            never matched the photos.
          </li>
          <li>
            <strong>Reveal.</strong> The lowest risk. It left the ratio problem
            and added less.
          </li>
          <li>
            <strong>Full-bleed.</strong> The longest scroll, and the photos look
            soft at half a screen.
          </li>
          <li>
            <strong>Pinned stage, shipped.</strong> One 4:5 frame stays still
            while the steps change beside it. Each new image wipes up in 500ms.
            Below 1024px and under reduced motion it falls back to plain stacked
            rows.
          </li>
        </ul>
        <h3>A City classes page with no timetable</h3>
        <CaseStudyVideo
          src={cityVideo}
          poster={cityPoster}
          label="A prototype switching the City of Vancouver classes page between five layouts, each scrolled through"
          caption="Current, Pathway, Centres, No timetable, then Streamlined."
        />
        <p>
          The City of Vancouver runs registration on ActiveNet. An earlier
          version synced a timetable from it. That needed a build job, a saved
          copy and a stale-data state, all to repeat what ActiveNet already
          shows. Pathway repeated the same classes inside each step. Centres was
          long and tied to one season's listings.
        </p>
        <p>
          Streamlined shipped. The page only shows facts that don't change by
          season, and every class button goes to ActiveNet.
        </p>
        <h3>Six ways to show the testimonials</h3>
        <p>
          The old stepper showed one voice at a time. I drew six layouts in
          Paper before building any of them. I prototyped the athlete story
          split, with one featured story. The build shipped something simpler:
          the stats, then every quote on a rail you can swipe or step through.
        </p>
        <CaseStudyImage
          src={paperProofVariants}
          alt="Six testimonial section layouts drawn in Paper, in light and dark versions"
        />
      </>
    ),
  },
  {
    id: "details",
    label: "The details",
    content: (
      <>
        <p>Three smaller decisions that changed how the site works.</p>
        <h3>Booking with context</h3>
        <p>
          On the Webflow site, booking was an email form. It drew spam, and the
          real enquiries arrived with no context. The rebuild has two routes.
          The main one is a free intro call booked on Cal.com. The other is an
          Instagram DM, for people who'd rather message.
        </p>
        <p>
          I built a working mock of the flow first: pick a date, pick a time,
          then answer a few questions about goals, experience and injuries. Then
          I swapped in the real Cal.com embed. It resizes with its content and
          falls back to a plain iframe without JavaScript.
        </p>
        <h3>The City of Vancouver partnership</h3>
        <p>
          Classes at Hillcrest, Killarney and Kerrisdale community centres run
          with the City of Vancouver. The hero on that page carries a co-branded
          logo, so the partnership is clear before anyone reads a word.
        </p>
        <CaseStudyImage
          src={cityCobrand}
          alt="City classes page hero with the Strikewell and City of Vancouver logos side by side"
        />
        <h3>Mobile</h3>
        <ul>
          <li>
            <strong>A photo strip you can take over.</strong> It drifts on its
            own. On a touch screen a swipe takes control, and the drift resumes
            2.5 seconds after you let go.
          </li>
          <li>
            <strong>Testimonials that reflow.</strong> Container queries show
            three cards, then two, then one.
          </li>
          <li>
            <strong>44px tap targets.</strong> That includes the wordmark link,
            which got extra padding to reach it.
          </li>
        </ul>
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
    id: "ai",
    label: "How I used AI",
    content: (
      <>
        <p>I used AI throughout, and I made the calls.</p>
        <p>
          I set the direction, wrote the briefs and picked every option in the
          clips above. Claude Code built the prototype pages and much of the
          production code from those briefs. That's why I could try three
          wordmark entrances and four City layouts. The commits carry its
          co-author line.
        </p>
        <p>
          Paper held the audit, the design system and the wireframes for every
          page, so I settled each decision there before writing code.
        </p>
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
            <strong>Hosting.</strong> The Netlify config is written. The site
            isn't connected yet.
          </li>
          <li>
            <strong>Booking.</strong> The calendar points at a test event until
            Henry's Cal.com account is set up.
          </li>
          <li>
            <strong>Real devices.</strong> I checked it from 360px to 1440px,
            with reduced motion and emulated touch. I haven't tested it on a
            real phone.
          </li>
          <li>
            <strong>Legal.</strong> The privacy and terms pages need a review
            before launch.
          </li>
          <li>
            <strong>Editing.</strong> Henry can't run a dev environment, so
            content editing has to happen in a browser. Sanity is the plan and
            it isn't built.
          </li>
          <li>
            <strong>Handover.</strong> The accounts sit under my name for now
            and move to Henry at launch.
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
