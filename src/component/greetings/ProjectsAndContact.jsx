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

function Projects() {
  const { isDark } = useContext(ThemeContext);
  const rootRef = useRef(null);
  const titleRef = useRef(null);
  const stackRef = useRef(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const stack = stackRef.current;
      const cards = gsap.utils.toArray(".card");
      const lastCard = cards[cards.length - 1];

      ScrollTrigger.create({
        trigger: titleRef.current,
        start: "top 40%",
        end: "+=200px",
        pin: true,
      });

      gsap
        .timeline({
          defaults: { ease: "none", duration: 0.5 },
          scrollTrigger: {
            trigger: stack,
            start: "top top",
            end: "+=300%",
            scrub: true,
            pin: true,
            invalidateOnRefresh: true,
          },
        })
        .to(cards.slice(0, -1), { yPercent: -100, stagger: 0.5 })
        // reveal the part of the last card that sits below the fold
        .to(
          lastCard,
          {
            y: () =>
              Math.min(
                0,
                stack.clientHeight -
                  (lastCard.offsetTop + lastCard.offsetHeight) -
                  16
              ),
          },
          "<"
        );
    }, rootRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={rootRef} className="w-full mt-12">
      <div
        ref={titleRef}
        className={`max-lg:mb-4 max-lg:px-3 mb-12 p-4 ${
          isDark
            ? "bg-[#17171b]/85 shadow-lg rounded-lg backdrop-blur-md border-white/10 border"
            : ""
        }`}
      >
        <p className="font-roboto font-bold text-[24px] max-md:text-[19px]">
          Projects
        </p>
        <p className="mb-10 font-roboto">
          A glimpse of the stuffs I’ve built along the way!
        </p>
      </div>

      <div ref={stackRef} className="cards-container max-lg:px-2">
        <ul id="cards" className="lg:p-6 max-w-full">
          {projectList.map((project) => (
            <ProjectCard key={project.title} {...project} />
          ))}
        </ul>
      </div>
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
