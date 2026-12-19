import React from "react";
import HeroSection from "../components/HomePage/HeroSection.jsx";
import CaseStudySection from "../components/HomePage/CaseStudySection.jsx";
import HowIWorkSection from "../components/HomePage/HowIWorkSection.jsx";
import TechStack from "../components/HomePage/TechStack.jsx";
import AboutMeSection from "../components/HomePage/AboutMeSection.jsx";
import CtaSection from "../components/HomePage/CtaSection.jsx";
import PageFrame from "../components/PageFrame.jsx";

const HomePage = () => {
  return (
    <PageFrame living>
      <HeroSection />
      <CaseStudySection />
      <HowIWorkSection />
      <TechStack />
      <AboutMeSection />
      <CtaSection />
    </PageFrame>
  );
};

export default HomePage;
