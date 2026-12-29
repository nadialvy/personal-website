import { lazy, Suspense, useContext } from "react";
import SmoothScrolling from "../component/SmoothScrolling";
import Cursor from "../component/greetings/Cursor";
import TechStack from "../component/greetings/TechStack";
import About from "../component/greetings/About";
import Greeting from "../component/greetings/Greeting";
import ProjectsAndContact from "../component/greetings/ProjectsAndContact";
import { ThemeContext } from "../component/ThemeContext";

const MeteorBackground = lazy(() => import("./MeteorBackground"));

export default function Greetings() {
  const { isDark } = useContext(ThemeContext);
  return (
    <SmoothScrolling>
      {isDark && (
        <Suspense fallback={null}>
          <MeteorBackground />
        </Suspense>
      )}
      <div className="greetings pt-12 flex justify-start flex-col items-center max-w-4xl mx-auto">
        <Greeting />
        <About />
        <TechStack />
        <ProjectsAndContact />
      </div>
      <Cursor />
    </SmoothScrolling>
  );
}
