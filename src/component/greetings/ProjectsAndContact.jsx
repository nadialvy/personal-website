import { useContext, useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import ProjectCard from "./ProjectCard";
import SocialLink from "./SocialLink";
import { ThemeContext } from "../ThemeContext";
import { projectList } from "../../constant/projectList";
import socialMediaLinks from "../../constant/socialMediaLink";
import SpinningWheel from "../../pages/SpinningWheel";

gsap.registerPlugin(ScrollTrigger);

const STEP = 48;
const FADE = 8 / 9;

function Projects() {
  const { isDark } = useContext(ThemeContext);
  const rootRef = useRef(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray(".card");

      // one timeline second = one viewport of scroll = one card
      const timeline = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: ".cards-container",
          start: "top top",
          end: () =>
            `+=${cards[0].parentElement.offsetHeight * timeline.duration()}`,
          invalidateOnRefresh: true,
          scrub: true,
        },
      });

      timeline.to(".projects-title", { autoAlpha: 0, duration: FADE / 2 }, 0);

      cards.forEach((card, i) => {
        const buried = i + 3 * FADE;
        timeline
          .fromTo(
            card,
            { y: i * STEP },
            { y: (i - buried) * STEP, duration: buried },
            0,
          )
          .to(card, { scale: 0.89, duration: 2 * FADE }, i + FADE)
          .to(card, { autoAlpha: 0, duration: FADE }, i + 2 * FADE);
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={rootRef} className="w-full mt-12">
      <div className="projects-title sticky top-[42lvh] mb-[20lvh]">
        <div
          className={`max-lg:px-3 p-4 ${
            isDark
              ? "bg-[#17171b]/85 shadow-lg rounded-lg backdrop-blur-md border-white/10 border"
              : ""
          }`}
        >
          <p className="font-roboto font-bold text-[24px] max-md:text-[19px]">
            Projects
          </p>
          <p className="font-roboto">
            A glimpse of the stuffs I’ve built along the way!
          </p>
        </div>
      </div>

      <ul className="cards-container relative">
        {projectList.map((project) => (
          <ProjectCard key={project.title} {...project} />
        ))}
      </ul>
    </div>
  );
}

function Contact() {
  return (
    <SpinningWheel>
      <div className="flex flex-col items-start justify-start p-4 max-lg:px-3 max-lg:py-16 lg:pt-[14vh]">
        <p className="text-xl font-semibold">What else?</p>
        <p>
          Lets collaborate, discuss potential opportunities, or connect with me.
        </p>
        <p>You can find me on:</p>

        <div className="flex mt-2 w-full gap-2 flex-wrap justify-start items-start lg:hidden">
          {socialMediaLinks.map((social) => (
            <SocialLink key={social.alt} {...social} isLabelShow isMobile />
          ))}
        </div>
      </div>
    </SpinningWheel>
  );
}

export default function ProjectsAndContact() {
  return (
    <>
      <Projects />
      <Contact />
    </>
  );
}
