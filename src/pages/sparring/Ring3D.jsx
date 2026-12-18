import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { loadHall } from "./ring3d/load";

// The hall in 3D, in the same layer as the SVG Ring and fed the same numbers,
// plus at (his drift), wobble (the ropes) and time. It draws in a layout
// effect, so the canvas and the fighter above it change in the same paint.
// onShown(true) once it fully covers the SVG ring; onShown(false) if the
// context is lost. onFail when WebGL can't start at all.
const Ring3D = ({ onShown, onFail, ...props }) => {
  const canvas = useRef(null);
  const hall = useRef(null);
  const latest = useRef(props);
  latest.current = props;
  const [visible, setVisible] = useState(false);
  const report = useRef({ onShown, onFail });
  report.current = { onShown, onFail };

  useEffect(() => {
    let gone = false;
    let made = null;
    const lost = () => {
      setVisible(false);
      report.current.onShown(false);
    };
    loadHall()
      .then(async ({ createHall }) => {
        if (gone) return;
        made = createHall(canvas.current, { onLost: lost, onRestored: () => setVisible(true) });
        await made.warm(latest.current);
        if (gone) return;
        hall.current = made;
        if (import.meta.env.DEV) window.__hall = made;
        setVisible(true);
      })
      .catch(() => !gone && report.current.onFail());
    return () => {
      gone = true;
      hall.current = null;
      made?.dispose();
    };
  }, []);

  useLayoutEffect(() => {
    hall.current?.draw(props);
  });

  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      className={`absolute inset-0 size-full ${visible ? "opacity-100 transition-opacity duration-200 ease-out" : "opacity-0"}`}
      onTransitionEnd={() => visible && report.current.onShown(true)}
    />
  );
};

export default Ring3D;
