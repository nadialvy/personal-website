import { useCallback, useRef, useState } from "react";
import SmoothScrolling from "../component/SmoothScrolling";
import Cursor from "../component/greetings/Cursor";
import TechStack from "../component/greetings/TechStack";
import About from "../component/greetings/About";
import Greeting from "../component/greetings/Greeting";
import Intro, {
  IntroContext,
  shouldPlayIntro,
} from "../component/greetings/Intro";
import ProjectsAndContact from "../component/greetings/ProjectsAndContact";
import { CanvasSection, GridLayer } from "../component/greetings/CanvasGrid";

export default function Greetings() {
  const [phase, setPhase] = useState(() =>
    shouldPlayIntro() ? "loading" : "done"
  );
  const cursorRef = useRef(null);
  const reveal = useCallback(() => setPhase("reveal"), []);
  const finish = useCallback(() => setPhase("done"), []);

  return (
    <IntroContext.Provider value={phase !== "loading"}>
      <SmoothScrolling>
        <div className="greetings pt-12 flex justify-start flex-col items-center max-w-4xl mx-auto">
          <div className="relative w-full">
            <GridLayer name="header" className="-top-12 -bottom-6" />
            <Greeting />
          </div>
          <CanvasSection
            name="about"
            label="01 about"
            className="mt-6 pt-6 lg:pb-10"
          >
            <About />
          </CanvasSection>
          <CanvasSection
            name="stacks"
            label="02 stacks"
            className="pt-6 lg:pt-12 lg:pb-12"
          >
            <TechStack />
          </CanvasSection>
          <ProjectsAndContact />
        </div>
        <Cursor ref={cursorRef} held={phase !== "done"} />
        {phase !== "done" && (
          <Intro cursorRef={cursorRef} onReveal={reveal} onDone={finish} />
        )}
      </SmoothScrolling>
    </IntroContext.Provider>
  );
}
