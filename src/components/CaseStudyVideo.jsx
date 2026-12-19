import { useEffect, useRef } from "react";
import { useSafeReducedMotion } from "../lib/useSafeReducedMotion";

// A muted, looping demo clip for case studies. It only plays while it is on
// screen, so a page with several clips never decodes them all at once. Under
// reduced motion it stays on its poster and shows controls instead.
const CaseStudyVideo = ({
  src,
  poster,
  label,
  caption,
  width = 1920,
  height = 1200,
  spacing = true,
  eager = false,
}) => {
  const ref = useRef(null);
  const reduced = useSafeReducedMotion();

  useEffect(() => {
    const video = ref.current;
    if (!video || reduced) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          // play() rejects when the browser blocks autoplay; the poster and
          // a tap on the video cover that case.
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [reduced]);

  return (
    <figure className={spacing ? "my-8! md:my-10!" : ""}>
      <video
        ref={ref}
        muted
        loop
        playsInline
        controls={reduced}
        preload={eager ? "auto" : "none"}
        poster={poster}
        aria-label={label}
        width={width}
        height={height}
        onClick={(event) => {
          if (reduced) return;
          const video = event.currentTarget;
          if (video.paused) video.play().catch(() => {});
          else video.pause();
        }}
        className="h-auto w-full rounded-[4px] border border-rule bg-black"
      >
        <source src={src} type="video/mp4" />
      </video>
      {caption && (
        <figcaption className="mt-3 font-mono text-sm leading-5 text-text-primary/60">
          {caption}
        </figcaption>
      )}
    </figure>
  );
};

export default CaseStudyVideo;
