import { useRef, useState } from "react";
import Footer from "./Footer.jsx";
import LivingHatch from "./LivingHatch.jsx";

// Framed page shell: every direct child is a bordered box capped at
// --container-page, sitting on the hatched ground. Put content inside
// .page-container so it lines up with the navbar.
// `living` adds the sea life to the hatch. Home only: reading pages stay still.
const PageFrame = ({ children, living = false }) => {
  const groundRef = useRef(null);
  const [live, setLive] = useState(false);
  return (
    <>
      {living && <LivingHatch groundRef={groundRef} onLive={setLive} />}
      <div
        ref={groundRef}
        className="frame-stack relative min-h-dvh"
        data-living={live ? "" : undefined}
      >
        <main>{children}</main>
        <Footer />
      </div>
    </>
  );
};

export default PageFrame;
