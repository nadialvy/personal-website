import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import SocialLink from "../component/greetings/SocialLink";
import socialMediaLinks from "../constant/socialMediaLink";

gsap.registerPlugin(ScrollTrigger);

const wheelItems = [...socialMediaLinks, ...socialMediaLinks];

const SpinningWheel = ({ children }) => {
  const sectionRef = useRef(null);
  const wheelRef = useRef(null);

  useLayoutEffect(() => {
    const mm = gsap.matchMedia();

    mm.add("(min-width: 1024px)", () => {
      const section = sectionRef.current;

      ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: "+=150%",
        pin: true,
        pinSpacing: false,
      });

      gsap.fromTo(
        wheelRef.current,
        { rotation: 60 },
        {
          rotation: -180,
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: "top bottom",
            end: () => `+=${window.innerHeight * 2.5}`,
            scrub: true,
            invalidateOnRefresh: true,
          },
        },
      );
    });

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      data-cursor="say hi"
      className="relative w-full lg:h-screen lg:overflow-hidden"
    >
      {children}
      <div ref={wheelRef} data-wheel className="wheel hidden lg:block">
        {wheelItems.map((social, index) => {
          const isDuplicate = index >= socialMediaLinks.length;
          return (
            <div
              key={`${social.alt}-${index}`}
              className="wheel__card"
              style={{ "--angle": `${(360 / wheelItems.length) * index}deg` }}
              aria-hidden={isDuplicate || undefined}
            >
              <SocialLink {...social} tabIndex={isDuplicate ? -1 : undefined} />
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default SpinningWheel;
