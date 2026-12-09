import React from "react";
import {
  SiReact,
  SiVite,
  SiTailwindcss,
  SiJavascript,
  SiPython,
  SiFlask,
  SiPostgresql,
} from "react-icons/si";
import {
  Database,
  Palette,
  Microphone,
  YoutubeLogo,
  ChatsCircle,
  Gauge,
  Buildings,
  CalendarBlank,
  IdentificationBadge,
  Timer,
} from "@phosphor-icons/react";
import CaseStudyLayout from "../../components/CaseStudyLayout.jsx";
import CaseStudyImage from "../../components/CaseStudyImage.jsx";
import BentoHighlights from "../../components/BentoHighlights.jsx";
import formjoHeroImage from "../../assets/case-study_formjo-hero.webp";
import formjoLofiWireframe from "../../assets/formjo-lofi-wireframe.webp";
import formjoDatabaseSchema from "../../assets/formjo-db-erd.webp";
import formjoPainPoints from "../../assets/formjo_pain-points.webp";
import formjoHowMightWe from "../../assets/formjo_how-might-we.webp";
import formjoStyleGuide from "../../assets/formjo-styleguide.webp";
import formjoCoachApp from "../../assets/formjo-coach-app.webp";
import formjoScreens from "../../assets/formjo-screens.webp";

const header = {
  heading: "Formjo",
  description:
    "Coaches at my boxing gym tracked their clients over WhatsApp. Videos got buried, and nobody could look back on a client's progress. I designed and built Formjo solo in two weeks at General Assembly. Coaches assign training, athletes send video back, and coaches reply with notes or a voice memo. I showed it to the gym's coaches and they loved the idea. It isn't running as a full product yet.",
  tags: [
    { label: "Coaching Platform" },
    { label: "Full-Stack Development" },
    { label: "Product Design" },
    { label: "UX Research" },
    { label: "Branding" },
    { label: "Solo Project" },
  ],
  details: [
    {
      label: "Client",
      description: "Independent project, GA bootcamp",
      icon: <Buildings className="size-5" />,
    },
    {
      label: "Date",
      description: "2026",
      icon: <CalendarBlank className="size-5" />,
    },
    {
      label: "Role",
      description: "Solo Full-Stack Developer & Designer",
      icon: <IdentificationBadge className="size-5" />,
    },
    {
      label: "Timeline",
      description: "2 weeks",
      icon: <Timer className="size-5" />,
    },
  ],
  image: {
    src: formjoHeroImage,
    alt: "Formjo hero image",
  },
};

const techStack = [
  {
    label: "React",
    icon: <SiReact className="size-10" style={{ color: "#61DAFB" }} />,
  },
  {
    label: "Vite",
    icon: <SiVite className="size-10" style={{ color: "#646CFF" }} />,
  },
  {
    label: "Tailwind",
    icon: <SiTailwindcss className="size-10" style={{ color: "#38BDF8" }} />,
  },
  {
    label: "JavaScript",
    icon: <SiJavascript className="size-10" style={{ color: "#F7DF1E" }} />,
  },
  {
    label: "Python",
    icon: <SiPython className="size-10" style={{ color: "#3776AB" }} />,
  },
  {
    label: "Flask",
    icon: <SiFlask className="size-10" style={{ color: "#FFFFFF" }} />,
  },
  {
    label: "PostgreSQL",
    icon: <SiPostgresql className="size-10" style={{ color: "#4169E1" }} />,
  },
];

const resultsItems = [
  {
    icon: <Database className="size-6" />,
    title: "Full CRUD Workflows",
    description:
      "Create, read, update and delete flows for lessons, modules, assignments, submissions, and feedback.",
  },
  {
    icon: <Palette className="size-6" />,
    title: "Deterministic Cover Art",
    description:
      "Gradient lesson covers generated from the module ID. Each lesson gets its own look with no image assets.",
  },
  {
    icon: <Microphone className="size-6" />,
    title: "In-Browser Voice Feedback",
    description:
      "Recorded with the Web Audio API and MediaRecorder, uploaded to Cloudinary, and gated by a localStorage consent flow.",
  },
  {
    icon: <YoutubeLogo className="size-6" />,
    title: "Universal YouTube Embeds",
    description:
      "A single regex turns any YouTube URL format into an embeddable video ID.",
  },
  {
    icon: <ChatsCircle className="size-6" />,
    title: "Threaded Submission Comments",
    description:
      "Back-and-forth commenting between coach and student on every submission.",
  },
  {
    icon: <Gauge className="size-6" />,
    title: "Automatic Progress Tracking",
    description:
      "Marking a lesson complete recalculates progress against the module. The assignment flips to completed once every lesson is done.",
  },
];

const sections = [
  {
    id: "problem",
    label: "The problem",
    content: (
      <>
        <p>WhatsApp was free, and everyone already had it open.</p>
        <p>
          Several coaches at my boxing gym do personal training. They shared
          videos and tracked their clients' progress in WhatsApp. As the chats
          grew, old videos and recordings got buried, and there was no easy way
          to look back on how a client was doing. One of the coaches asked me
          if there was a better way.
        </p>
        <p>
          Anything that replaced WhatsApp had to be less work than a chat
          thread, or the coaches would drift back to it.
        </p>
        <CaseStudyImage src={formjoPainPoints} alt="Formjo pain points" />
        <CaseStudyImage src={formjoHowMightWe} alt="Formjo how might we" />
      </>
    ),
  },
  {
    id: "decision",
    label: "Key decision",
    content: (
      <>
        <p>I tried Notion first. It didn't stick.</p>
        <p>
          My first answer was a shared Notion workspace. It was free and
          flexible, and it stalled within three weeks. Coaches forgot to check
          in and clients forgot to log updates. The flexibility was the
          problem: every coach had to work out how to set it up.
        </p>
        <blockquote className="border-l-2 border-mint pl-4 text-text-primary">
          "There were too many pages and steps to navigate in Notion. I don't
          understand how to set things up for my clients."
          <footer className="mt-2 font-mono text-sm text-text-primary/60">
            Leonel, boxing coach
          </footer>
        </blockquote>
        <p>
          So Formjo does three fixed jobs, and nothing else. I gave up
          flexibility to get a loop coaches and clients would actually close.
        </p>
        <ul>
          <li>
            <strong>Assign.</strong> Coaches build structured programs with
            reps, sets, and video demos.
          </li>
          <li>
            <strong>Submit.</strong> Athletes send their training videos back
            against each lesson.
          </li>
          <li>
            <strong>Review.</strong> Coaches reply on the submission, in text
            or by voice.
          </li>
        </ul>
        <h3>Voice notes over typing</h3>
        <p>
          Typing feedback between sessions was slow, so comments can carry a
          voice note recorded in the browser with <code>getUserMedia</code> and{" "}
          <code>MediaRecorder</code>. Speed for coaches cost me a consent step
          and a second upload path, since a recording only exists as an
          in-memory <code>Blob</code>.
        </p>
      </>
    ),
  },
  {
    id: "shipped",
    label: "What shipped",
    content: (
      <>
        <p>
          A coach app and a student app on one codebase, built from lo-fi
          wireframes and a 13-table Postgres schema.
        </p>
        <CaseStudyImage src={formjoCoachApp} alt="Formjo coach app" />
        <CaseStudyImage src={formjoScreens} alt="Formjo app screens" />
        <h3>Design system</h3>
        <p>
          The visual language comes from the dojo at my gym, built on three
          ideas: Kata (型), deliberate repetition. Shoshin (初心), beginner's
          mind. Ma (間), negative space. Amber Fire is the one accent, warm
          off-whites stay easy on the eye under gym lighting, and Bamboo green
          only ever means success. Bebas Neue carries the athletic display type
          and DM Sans the body.
        </p>
        <CaseStudyImage src={formjoStyleGuide} alt="Formjo style guide" />
        <h3>Build decisions</h3>
        <p>
          A Flask REST API talks to a React and Vite frontend over JWT, with
          Postgres as the source of truth.
        </p>
        <div className="flex flex-wrap gap-x-8 gap-y-6 py-2">
          {techStack.map((tech) => (
            <div key={tech.label} className="flex flex-col items-center gap-2">
              {tech.icon}
              <span className="text-sm text-text-primary/70">{tech.label}</span>
            </div>
          ))}
        </div>
        <ul className="space-y-4">
          <li>
            <strong>Raw SQL over an ORM.</strong> With 13 tables and multi-table
            joins for assignment progress, I wanted to read the exact query
            being run. psycopg2 with RealDictCursor returns plain dicts. The
            cost is more SQL to write and maintain by hand.
          </li>
          <li>
            <strong>Uploads go straight to Cloudinary.</strong> Video and voice
            files skip the Flask backend. File and YouTube uploads use the
            Upload Widget, and voice notes use a plain <code>fetch</code> with{" "}
            <code>FormData</code>.
          </li>
          <li>
            <strong>Role-based theming.</strong> Coaches get dark mode and
            students get light. <code>AuthContext</code> flips a class on{" "}
            <code>&lt;html&gt;</code> at login, so the "student and master" idea
            lives in the code as well as the style guide. There's no manual
            toggle yet.
          </li>
        </ul>
        <h3>How I used AI</h3>
        <p>
          I wrote the code myself, with Google and AI as guides. I chose the
          stack, then used AI to learn how to set it up properly, alongside the
          practices my instructor taught. Before each feature, I'd share my
          implementation plan with AI and explore the options with it. The
          YouTube regex came out of one of those sessions.
        </p>
        <CaseStudyImage
          src={formjoDatabaseSchema}
          alt="Formjo database schema"
        />
        <CaseStudyImage
          src={formjoLofiWireframe}
          alt="Formjo lo-fi wireframe"
        />
        <h3>Features</h3>
        <div className="flex justify-center">
          <BentoHighlights items={resultsItems} />
        </div>
      </>
    ),
  },
  {
    id: "reflection",
    label: "What I'd change",
    content: (
      <>
        <p>
          There are no usage numbers. I showed Formjo to the coaches at my gym
          and they loved the idea, but it isn't running as a full product yet.
        </p>
        <p>
          The original failure was people forgetting to check in. Formjo
          doesn't send notifications yet, so it doesn't fix that part. That's
          the next thing I'd build.
        </p>
        <ul>
          <li>
            Test with the coaches earlier, with heuristic reviews and user
            testing before building, not after.
          </li>
          <li>
            Keep reviewing the schema while building. Features I hadn't planned
            exposed mistakes in the API design.
          </li>
          <li>
            Use TanStack Query for data fetching and caching. It would have
            simplified the frontend.
          </li>
          <li>
            Handle validation and protected routes from day one, so no user can
            reach another user's data.
          </li>
        </ul>
      </>
    ),
  },
];

const Formjo = () => {
  return (
    <CaseStudyLayout
      header={header}
      sections={sections}
      githubUrl="https://github.com/ericistan/Formjo"
    />
  );
};

export default Formjo;
