import {
  lazy,
  Suspense,
  useCallback,
  useRef,
  useState,
  useEffect,
} from "react";
import Matter from "matter-js";
import { useSafeReducedMotion } from "../lib/useSafeReducedMotion";
import { TOOL_FIGURES, TOOL_FIGURES_SRC } from "./toolFigures";

// Loaded only once the box is near the viewport.
const RiveFigure = lazy(() => import("./RiveFigure"));
const DEG_15 = (15 * Math.PI) / 180;
// Extra reach, in px, around a character's body for grabbing it.
const GRAB_PAD = 10;
// Gap, in px, kept between a character's drawing and the box edge.
const FIGURE_EDGE = 2;

const FallingText = ({
  text = "",
  highlightWords = [],
  items,
  trigger = "auto",
  gravity = 1,
  mouseConstraintStiffness = 0.2,
  fontSize = "1rem",
  hint,
  // Adds a character the pills can land on and knock around: a key of
  // TOOL_FIGURES ("stickman", "duck", "bot"). `true` means the stickman.
  figure = false,
  // Optional controlled mode, so several boxes can drop together.
  started,
  onTrigger,
}) => {
  const containerRef = useRef(null);
  const textRef = useRef(null);
  const figureRef = useRef(null);
  const figureDef = figure
    ? TOOL_FIGURES[figure === true ? "stickman" : figure]
    : null;
  // Pose signals from the Rive file, once it has loaded.
  const riveRef = useRef(null);
  const hoveredRef = useRef(false);
  const walkXRef = useRef(0);
  const [riveStatus, setRiveStatus] = useState("idle");
  const [nearView, setNearView] = useState(false);

  const reducedMotion = useSafeReducedMotion();
  const [startedInternally, setEffectStarted] = useState(false);
  // With reduced motion the pills stay in their resting rows: no physics.
  const effectStarted = !reducedMotion && (started ?? startedInternally);

  const wordItems =
    items ??
    text
      .split(" ")
      .filter(Boolean)
      .map((word) => ({
        label: word,
        highlight: highlightWords.some((hw) => word.startsWith(hw)),
      }));

  useEffect(() => {
    if (reducedMotion) return;
    if (trigger === "auto") {
      setEffectStarted(true);
      return;
    }
    if (trigger === "scroll" && containerRef.current) {
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setEffectStarted(true);
            observer.disconnect();
          }
        },
        { threshold: 0.8 },
      );
      observer.observe(containerRef.current);
      return () => observer.disconnect();
    }
  }, [trigger, reducedMotion]);

  const showRiveFigure =
    Boolean(figureDef) && !reducedMotion && riveStatus !== "failed";

  useEffect(() => {
    if (!showRiveFigure || nearView || !containerRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNearView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [showRiveFigure, nearView]);

  const handleRiveReady = useCallback((signals) => {
    riveRef.current = signals;
    if (signals) {
      signals.set("hover", hoveredRef.current);
      setRiveStatus("ready");
    }
  }, []);
  const handleRiveError = useCallback(() => {
    riveRef.current = null;
    setRiveStatus("failed");
  }, []);

  const setHover = (value) => {
    if (effectStarted || reducedMotion) return;
    hoveredRef.current = value;
    riveRef.current?.set("hover", value);
  };

  useEffect(() => {
    if (!effectStarted) return;
    hoveredRef.current = false;
    riveRef.current?.set("hover", false);
  }, [effectStarted]);

  // Before the drop the character paces the box floor: it walks, pauses now
  // and then, turns at the walls and stops while the box is hovered. Only
  // once Rive is drawing it, so the SVG fallback never slides. The offset is
  // a transform, so the physics body starts wherever it is standing.
  useEffect(() => {
    if (!figureDef || effectStarted || reducedMotion || riveStatus !== "ready")
      return;
    const elem = figureRef.current;
    const box = containerRef.current;
    const signals = riveRef.current;
    if (!elem || !box || !signals) return;

    const margin = 12;
    const minX = margin - elem.offsetLeft;
    const maxX = box.clientWidth - margin - elem.offsetWidth - elem.offsetLeft;
    const speed = figureDef.walkSpeed;
    let x = Math.min(maxX, Math.max(minX, walkXRef.current));
    let dir = -1;
    let pauseFor = 0.6;
    let walkFor = 0;
    let walking = null;
    let last = 0;
    let frame = 0;
    let visible = true;

    const setWalking = (value) => {
      if (value === walking) return;
      walking = value;
      signals.set("walking", value);
    };
    const turn = (next) => {
      dir = next;
      signals.set("flip", dir < 0 ? 1 : 0);
    };
    turn(dir);

    const tick = (now) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      if (hoveredRef.current) {
        setWalking(false);
      } else if (pauseFor > 0) {
        pauseFor -= dt;
        setWalking(false);
        if (pauseFor <= 0) walkFor = 2.5 + Math.random() * 3.5;
      } else {
        setWalking(true);
        x += dir * speed * dt;
        walkFor -= dt;
        if (x <= minX || x >= maxX) {
          x = Math.min(maxX, Math.max(minX, x));
          turn(-dir);
          pauseFor = 0.8 + Math.random();
        } else if (walkFor <= 0) {
          pauseFor = 1.2 + Math.random() * 2;
          if (Math.random() < 0.35) turn(-dir);
        }
        walkXRef.current = x;
        elem.style.transform = `translate3d(${x}px, 0, 0)`;
      }
      if (visible) frame = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(frame);
      last = 0;
      if (visible) frame = requestAnimationFrame(tick);
      else setWalking(false);
    });
    observer.observe(box);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      signals.set("walking", false);
    };
  }, [figureDef, effectStarted, reducedMotion, riveStatus]);

  useEffect(() => {
    if (!effectStarted) return;

    const {
      Engine,
      World,
      Bodies,
      Body,
      Runner,
      Mouse,
      MouseConstraint,
      Events,
    } = Matter;

    const container = containerRef.current;
    const containerRect = container.getBoundingClientRect();
    const width = containerRect.width;
    const height = containerRect.height;

    if (width <= 0 || height <= 0) return;

    const engine = Engine.create();
    engine.gravity.y = gravity;

    const boundaryOptions = { isStatic: true };
    const walls = [
      Bodies.rectangle(width / 2, height + 25, width, 50, boundaryOptions),
      Bodies.rectangle(-25, height / 2, 50, height, boundaryOptions),
      Bodies.rectangle(width + 25, height / 2, 50, height, boundaryOptions),
      Bodies.rectangle(width / 2, -25, width, 50, boundaryOptions),
    ];

    // Measure every pill before moving any of them, so the reads don't
    // interleave with style writes.
    const wordBodies = [...textRef.current.children].map((elem) => {
      const rect = elem.getBoundingClientRect();
      const x = rect.left - containerRect.left + rect.width / 2;
      const y = rect.top - containerRect.top + rect.height / 2;

      const body = Bodies.rectangle(x, y, rect.width, rect.height, {
        chamfer: { radius: rect.height / 2 },
        // Low bounce and little air drag: pills drop with weight and settle
        // quickly instead of floating and bouncing around.
        restitution: 0.25,
        frictionAir: 0.004,
        friction: 0.3,
      });
      Body.setVelocity(body, { x: (Math.random() - 0.5) * 3, y: 0 });
      Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.04);

      return { elem, body, halfW: rect.width / 2, halfH: rect.height / 2 };
    });

    // The character is one body, a capsule or a circle. Hits never re-render React: the pose
    // goes to the Rive view model (hit, impact, direction, upright, buried)
    // and to a data attribute for the SVG fallback.
    function createFigure() {
      const elem = figureRef.current;
      const rect = elem.getBoundingClientRect();
      const halfW = rect.width / 2;
      const halfH = rect.height / 2;
      const cx = rect.left - containerRect.left + halfW;
      const cy = rect.top - containerRect.top + halfH;
      const material = {
        restitution: 0.45,
        frictionAir: 0.02,
        friction: 0.4,
        density: 0.002,
      };
      const radius =
        figureDef.body === "circle"
          ? Math.min(halfW, halfH)
          : (rect.width * 0.7) / 2;
      // Half the length of the capsule's spine; 0 for the circle.
      const spine =
        figureDef.body === "circle" ? 0 : Math.max(0, halfH - radius);
      const body =
        figureDef.body === "circle"
          ? Bodies.circle(cx, cy, radius, material)
          : Bodies.rectangle(cx, cy, radius * 2, rect.height, {
              ...material,
              chamfer: { radius },
            });

      // Grab zone: the body plus GRAB_PAD all round, so a thin stickman or
      // a small duck is as easy to catch as a pill. Returns the offset from
      // the body's centre to hold it by, or null when the point misses.
      const grabOffset = (point) => {
        const dx = point.x - body.position.x;
        const dy = point.y - body.position.y;
        const cos = Math.cos(body.angle);
        const sin = Math.sin(body.angle);
        const ly = -dx * sin + dy * cos;
        const lx = dx * cos + dy * sin;
        const along = Math.max(-spine, Math.min(spine, ly));
        const dist = Math.hypot(lx, ly - along);
        if (dist > radius + GRAB_PAD) return null;
        // Inside the body, hold where it was touched. In the padding, hold
        // the nearest point on the spine so it doesn't spin on pickup.
        return dist <= radius
          ? { x: dx, y: dy }
          : { x: -along * sin, y: along * cos };
      };
      elem.style.left = "0";
      elem.style.top = "0";
      elem.style.right = "auto";
      elem.style.bottom = "auto";
      elem.style.willChange = "transform";

      let poseTimer;
      const react = (other) => {
        const rel = Math.hypot(
          other.velocity.x - body.velocity.x,
          other.velocity.y - body.velocity.y,
        );
        if (rel < 1.5) return;
        // About 1.5 maps to 0 and 10 or more to 100. 60 and up is a knockdown.
        const impact = Math.min(100, Math.max(0, ((rel - 1.5) / 8.5) * 100));
        // Side the hit came from: -1 left, 1 right, blended in between.
        const side = Math.max(
          -1,
          Math.min(1, (other.position.x - body.position.x) / halfW),
        );
        riveRef.current?.hit(impact, side);
        elem.dataset.pose = impact >= 60 ? "knocked" : "hit";
        elem.style.setProperty("--fig-dir", side < 0 ? "1" : "-1");
        clearTimeout(poseTimer);
        poseTimer = setTimeout(() => {
          elem.dataset.pose = "idle";
        }, 700);
      };
      const onCollide = ({ pairs }) => {
        for (const { bodyA, bodyB } of pairs) {
          if (bodyA === body && !bodyB.isStatic) react(bodyB);
          else if (bodyB === body && !bodyA.isStatic) react(bodyA);
        }
      };
      // Weeble: a gentle pull back to upright, so he gets up after a hit.
      const rightSelf = () => {
        Body.setAngularVelocity(
          body,
          body.angularVelocity * 0.96 - body.angle * 0.004,
        );
      };
      // The body is narrower than the drawing (arms, the duck's tail), and
      // the walls only stop the body. So after each step, pull the body back
      // until its drawing, at its current angle, sits inside the box.
      const keepInside = () => {
        const cos = Math.abs(Math.cos(body.angle));
        const sin = Math.abs(Math.sin(body.angle));
        const extX = halfW * cos + halfH * sin + FIGURE_EDGE;
        const extY = halfW * sin + halfH * cos + FIGURE_EDGE;
        const { x, y } = body.position;
        const nx = Math.min(width - extX, Math.max(extX, x));
        const ny = Math.min(height - extY, Math.max(extY, y));
        if (nx === x && ny === y) return;
        Body.setPosition(body, { x: nx, y: ny });
        // Drop the speed into the wall, keep the rest.
        Body.setVelocity(body, {
          x: nx === x ? body.velocity.x : 0,
          y: ny === y ? body.velocity.y : 0,
        });
      };
      // upright and buried are checked a few times a second, and only sent
      // when they change.
      let lastCheck = 0;
      let upright = true;
      let buried = false;
      const checkState = () => {
        const now = performance.now();
        if (now - lastCheck < 120) return;
        lastCheck = now;
        const tilt = Math.atan2(Math.sin(body.angle), Math.cos(body.angle));
        const nextUpright =
          Math.abs(tilt) < DEG_15 &&
          body.speed < 0.5 &&
          Math.abs(body.angularVelocity) < 0.02;
        let resting = 0;
        for (const pair of engine.pairs.list) {
          if (!pair.isActive) continue;
          const other =
            pair.bodyA === body
              ? pair.bodyB
              : pair.bodyB === body
                ? pair.bodyA
                : null;
          if (other && !other.isStatic && other.position.y < body.position.y)
            resting++;
        }
        const nextBuried = resting >= 2;
        if (nextUpright !== upright) {
          upright = nextUpright;
          riveRef.current?.set("upright", upright);
        }
        if (nextBuried !== buried) {
          buried = nextBuried;
          riveRef.current?.set("buried", buried);
        }
      };
      Events.on(engine, "collisionStart", onCollide);
      Events.on(engine, "beforeUpdate", rightSelf);
      Events.on(engine, "afterUpdate", keepInside);
      Events.on(engine, "afterUpdate", checkState);

      return {
        body,
        elem,
        halfW,
        halfH,
        grabOffset,
        cleanup: () => {
          clearTimeout(poseTimer);
          Events.off(engine, "collisionStart", onCollide);
          Events.off(engine, "beforeUpdate", rightSelf);
          Events.off(engine, "afterUpdate", keepInside);
          Events.off(engine, "afterUpdate", checkState);
        },
      };
    }

    // Position with transform only (compositor-friendly), never left/top.
    const sync = () => {
      for (const { elem, body, halfW, halfH } of wordBodies) {
        const { x, y } = body.position;
        elem.style.transform = `translate3d(${x - halfW}px, ${y - halfH}px, 0) rotate(${body.angle}rad)`;
      }
      if (figureState) {
        const { elem, body, halfW, halfH } = figureState;
        const { x, y } = body.position;
        elem.style.transform = `translate3d(${x - halfW}px, ${y - halfH}px, 0) rotate(${body.angle}rad)`;
      }
    };

    // Measured with the pills, before any style writes.
    const figureState = figureDef && figureRef.current ? createFigure() : null;

    wordBodies.forEach(({ elem }) => {
      elem.style.position = "absolute";
      elem.style.left = "0";
      elem.style.top = "0";
      elem.style.margin = "0";
      elem.style.willChange = "transform";
    });
    sync();

    const mouse = Mouse.create(containerRef.current);
    // Matter captures the wheel by default, which blocks page scrolling
    // while the pointer is over a box.
    mouse.element.removeEventListener("wheel", mouse.mousewheel);
    mouse.element.removeEventListener("mousewheel", mouse.mousewheel);
    mouse.element.removeEventListener("DOMMouseScroll", mouse.mousewheel);

    // Matter grabs the first body under the pointer, and the pills come
    // first, so a pill lying on the character used to win. This runs just
    // before Matter's own pick (listeners fire in the order they're added)
    // and takes the character whenever the press lands in its grab zone.
    // It also shows a grab cursor over that zone.
    let cursor = "";
    const pickFigure = () => {
      const { constraint } = mouseConstraint;
      const offset = figureState.grabOffset(mouse.position);
      if (mouse.button === 0 && !constraint.bodyB && offset) {
        constraint.pointA = mouse.position;
        constraint.bodyB = mouseConstraint.body = figureState.body;
        constraint.pointB = offset;
        constraint.angleB = figureState.body.angle;
      }
      const next =
        constraint.bodyB === figureState.body
          ? "grabbing"
          : offset && !constraint.bodyB
            ? "grab"
            : "";
      if (next !== cursor) {
        cursor = next;
        container.style.cursor = next;
      }
    };
    if (figureState) Events.on(engine, "beforeUpdate", pickFigure);

    const mouseConstraint = MouseConstraint.create(engine, {
      mouse,
      constraint: { stiffness: mouseConstraintStiffness },
    });

    World.add(engine.world, [
      ...walls,
      mouseConstraint,
      ...wordBodies.map((wb) => wb.body),
      ...(figureState ? [figureState.body] : []),
    ]);

    // One loop: the runner steps physics on rAF and we write the DOM right
    // after each tick, so rendering never drifts from the simulation.
    const runner = Runner.create();
    Events.on(runner, "afterTick", sync);
    Runner.run(runner, engine);
    let running = true;

    const visibilityObserver = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !running) {
        Runner.run(runner, engine);
        running = true;
      } else if (!entry.isIntersecting && running) {
        Runner.stop(runner);
        running = false;
      }
    });
    visibilityObserver.observe(containerRef.current);

    return () => {
      figureState?.cleanup();
      Events.off(engine, "beforeUpdate", pickFigure);
      container.style.cursor = "";
      visibilityObserver.disconnect();
      Events.off(runner, "afterTick", sync);
      Runner.stop(runner);
      World.clear(engine.world);
      Engine.clear(engine);
    };
  }, [effectStarted, gravity, mouseConstraintStiffness, figureDef]);

  const handleTrigger = () => {
    if (!effectStarted && (trigger === "click" || trigger === "hover")) {
      if (onTrigger) onTrigger();
      else setEffectStarted(true);
    }
  };

  const isClickable = !reducedMotion && trigger === "click" && !effectStarted;

  return (
    <div
      ref={containerRef}
      className={`relative z-[1] h-full w-full overflow-hidden px-4 pt-8 text-center focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-mint ${isClickable ? "cursor-pointer" : ""}`}
      onClick={trigger === "click" ? handleTrigger : undefined}
      onMouseEnter={trigger === "hover" ? handleTrigger : undefined}
      onPointerEnter={figureDef ? () => setHover(true) : undefined}
      onPointerLeave={figureDef ? () => setHover(false) : undefined}
      role={isClickable ? "button" : undefined}
      tabIndex={isClickable ? 0 : undefined}
      aria-label={isClickable ? "Drop the tech stack" : undefined}
      onKeyDown={
        isClickable
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleTrigger();
              }
            }
          : undefined
      }
    >
      <ul className="sr-only">
        {wordItems.map((item, index) => (
          <li key={index}>{item.label}</li>
        ))}
      </ul>
      <div
        ref={textRef}
        aria-hidden="true"
        className="inline-block"
        style={{
          fontSize,
          lineHeight: 1.4,
        }}
      >
        {wordItems.map((item, index) => (
          <div
            key={index}
            className={`m-1 inline-flex select-none items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 align-middle ${
              item.highlight
                ? "border-text-primary bg-text-primary text-background-primary"
                : "border-rule-strong bg-pill text-text-primary"
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </div>
        ))}
      </div>

      {figureDef && (
        <div
          ref={figureRef}
          aria-hidden="true"
          data-pose="idle"
          className="tool-figure pointer-events-none absolute bottom-0 right-[22%]"
        >
          <figureDef.Svg
            className={riveStatus === "ready" ? "invisible" : undefined}
          />
          {showRiveFigure && nearView && (
            <Suspense fallback={null}>
              <RiveFigure
                src={TOOL_FIGURES_SRC}
                artboard={figureDef.artboard}
                onReady={handleRiveReady}
                onError={handleRiveError}
              />
            </Suspense>
          )}
        </div>
      )}

      {hint && !effectStarted && !reducedMotion && (
        <p className="label-mono pointer-events-none absolute inset-x-0 bottom-4 text-accent">
          {hint}
        </p>
      )}
    </div>
  );
};

export default FallingText;
