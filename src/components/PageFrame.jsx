import Footer from "./Footer.jsx";

// Framed page shell: every direct child is a bordered box capped at
// --container-page, sitting on the hatched ground. Put content inside
// .page-container so it lines up with the navbar.
const PageFrame = ({ children }) => (
  <div className="frame-stack relative min-h-dvh">
    <main>{children}</main>
    <Footer />
  </div>
);

export default PageFrame;
