// Decorative feed behind the "How I work" heading: things I say at each stage
// of a project, in order, from the first question to the PR. Taken from my own
// working messages, so keep the lowercase and the phrasing.
const FEED = [
  ["who's the audience, and where are they coming from?", "frame"],
  ["does this create confusion?", "frame"],
  ["what happens if the user wants to see more?", "frame"],
  ["draw it on paper first", "design"],
  ["i wonder if we can keep this simple", "design"],
  ["pros and cons between the two?", "design"],
  ["prototype this so i can see what you mean", "prototype"],
  ["too strong. tone it down", "prototype"],
  ["push back if you disagree", "prototype"],
  ["show me all the states and edge cases", "build"],
  ["how does it look on mobile?", "build"],
  ["lgtm. open the PR", "build"],
];

// The list is rendered twice and moves up by half its height, so the loop has
// no seam. Motion and fades live in index.css under .how-feed.
const HowIWorkFeed = () => (
  <div
    aria-hidden="true"
    className="how-feed absolute -bottom-10 -top-24 right-0 hidden w-[44%] select-none overflow-hidden min-[1024px]:block min-[1200px]:w-[62%]"
  >
    <div className="how-feed-track">
      {[...FEED, ...FEED].map(([thought, stage], i) => (
        <div
          key={i}
          className="label-ui flex h-10 items-center justify-end whitespace-pre text-border-strong/70"
        >
          {`${thought}  → `}
          <span className="text-accent">{stage}</span>
        </div>
      ))}
    </div>
  </div>
);

export default HowIWorkFeed;
