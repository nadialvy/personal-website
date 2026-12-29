import { useRef, useState, useEffect } from "react";
import gsap from "gsap";
import SelectionBox from "./SelectionBox";
import SoundToggle from "./SoundToggle";
import ThemeToggle from "./ThemeToggle";

const greetings = [
  "Hello 👋",
  "Halo 👋",
  "Hola 👋",
  "Ciao 👋",
  "Olá 👋",
  "Hoi 👋",
];

export default function Greeting() {
  const greetingsRef = useRef(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const tl = gsap.timeline({
      repeat: -1,
      onRepeat: () => setCurrentIndex((prev) => (prev + 1) % greetings.length),
    });

    tl.fromTo(
      greetingsRef.current,
      { y: 50 },
      { y: 0, duration: 1, ease: "power2.inOut" },
    ).to(greetingsRef.current, {
      y: -50,
      duration: 1,
      delay: 1.5,
      ease: "power2.inOut",
    });

    return () => tl.kill();
  }, []);

  return (
    <div className="flex w-full z-20 justify-between items-center z-50">
      <div className="flex w-full justify-start items-center max-lg:px-3">
        <div
          data-wave
          className="h-[40px] w-[100px] sm:w-[110px] md:w-[120px] lg:w-[138px] flex justify-center items-center overflow-hidden relative"
        >
          <div className="relative w-full h-[40px] overflow-hidden">
            <div
              ref={greetingsRef}
              style={{ willChange: "transform" }}
              className="absolute max-md:text-[18px] w-full z-20 w-fit text-2xl font-roboto font-bold flex justify-start items-center h-full"
            >
              {greetings[currentIndex]}
            </div>
          </div>
        </div>
        <p className="max-lg:text-[18px] text-[24px] font-roboto z-20">
          <span data-wave>I'm</span>{" "}
          <SelectionBox>
            <span className="font-semibold font-roboto">Nadia</span>
          </SelectionBox>{" "}
          <span data-wave>Lovely</span>
        </p>
      </div>
      <div data-wave className="hidden lg:flex py-3">
        <SoundToggle />
        <ThemeToggle />
      </div>
    </div>
  );
}
