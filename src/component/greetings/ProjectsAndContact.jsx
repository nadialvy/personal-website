import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import ProjectCard from "./ProjectCard";
import { GridLayer, SectionLine } from "./CanvasGrid";
import useDrawOnScroll from "./useDrawOnScroll";
import { projectGrid } from "../../constant/canvasGrid";
import SocialLink from "./SocialLink";
import { projectList } from "../../constant/projectList";
import socialMediaLinks from "../../constant/socialMediaLink";
import SpinningWheel from "../../pages/SpinningWheel";

gsap.registerPlugin(ScrollTrigger);

const STEP = 48;
const FADE = 8 / 9;
const FULLY_VISIBLE = 0.08;
const COLUMN = 896;

const gridState = (side, i) => {
  const [x, y] = projectGrid[i % projectGrid.length][side];
  const margin = () => (window.innerWidth - COLUMN) / 2;
  return {
    x: () => (side === "left" ? -1 : 1) * margin() * x,
    y: () => window.innerHeight * y,
  };
};

function Projects() {
  const rootRef = useRef(null);
  const gridRef = useRef(null);
  useDrawOnScroll(gridRef);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray(".card");

      const colorActiveCard = ({ progress }) => {
        const reached = Math.floor(
          progress * timeline.duration() + FULLY_VISIBLE
        );
        const active = progress > 0 ? Math.min(reached, cards.length - 1) : -1;
        cards.forEach((card, i) =>
          card.toggleAttribute("data-active", i === active)
        );
      };

      // one timeline second = one viewport of scroll = one card
      const timeline = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: ".cards-container",
          start: "top top",
          end: () =>
            `+=${cards[0].parentElement.offsetHeight * timeline.duration()}`,
          invalidateOnRefresh: true,
          onUpdate: colorActiveCard,
          onRefresh: colorActiveCard,
          scrub: true,
        },
      });

      timeline.to(".projects-title", { autoAlpha: 0, duration: FADE / 2 }, 0);

      ["left", "right"].forEach((side) => {
        const [vertical, horizontal, node] = ["v", "h", "node"].map(
          (part) => `.grid-${side}-${part}`
        );
        cards.forEach((_, i) => {
          const { x, y } = gridState(side, i);
          if (i === 0) {
            gsap.set(vertical, { x });
            gsap.set(horizontal, { y });
            gsap.set(node, { x, y });
            return;
          }
          const move = { duration: 0.6, ease: "power2.inOut" };
          timeline
            .to(vertical, { x, ...move }, i - 0.7)
            .to(horizontal, { y, ...move }, i - 0.7)
            .to(node, { x, y, ...move }, i - 0.7);
        });
      });

      cards.forEach((card, i) => {
        const buried = i + 3 * FADE;
        timeline
          .fromTo(
            card,
            { y: i * STEP },
            { y: (i - buried) * STEP, duration: buried },
            0
          )
          .to(card, { scale: 0.89, duration: 2 * FADE }, i + FADE)
          .to(card, { autoAlpha: 0, duration: FADE }, i + 2 * FADE);
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={rootRef} className="relative w-full mt-12 lg:mt-0 pt-6">
      <SectionLine label="03 projects" />
      <div ref={gridRef} className="absolute inset-0 pointer-events-none">
        <div
          className="canvas-grid sticky top-0 h-[100lvh] invisible lg:visible"
          aria-hidden="true"
        >
          <div
            data-draw="down"
            className="canvas-line absolute left-0 inset-y-0 w-[var(--stroke)] origin-top"
          />
          <div
            data-draw="down"
            className="canvas-line absolute right-0 inset-y-0 w-[var(--stroke)] origin-top"
          />
          <div
            data-draw="down"
            className="origin-top canvas-line grid-left-v absolute left-0 inset-y-0 w-[var(--stroke)]"
          />
          <div
            data-draw="down"
            className="origin-top canvas-line grid-right-v absolute right-0 inset-y-0 w-[var(--stroke)]"
          />
          <div
            data-draw="right"
            data-at={projectGrid[0].left[1]}
            className="origin-left canvas-line grid-left-h absolute top-0 right-full h-[var(--stroke)] w-[var(--margin)]"
          />
          <div
            data-draw="right"
            data-at={projectGrid[0].right[1]}
            className="origin-left canvas-line grid-right-h absolute top-0 left-full h-[var(--stroke)] w-[var(--margin)]"
          />
          <div
            data-draw="fade"
            data-at={projectGrid[0].left[1]}
            className="canvas-tile--ink grid-left-node absolute top-0 left-0 w-9 h-9"
          />
          <div
            data-draw="fade"
            data-at={projectGrid[0].right[1]}
            className="canvas-tile--hatch grid-right-node absolute top-0 right-0 w-20 h-14"
          />
        </div>
      </div>
      <div className="projects-title sticky top-[42lvh] mb-[20lvh]">
        <div data-wave className="max-lg:px-3 p-4">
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
      <div className="relative w-full">
        <SectionLine label="04 contact" />
        <GridLayer name="contact" />
        <Contact />
      </div>
    </>
  );
}
