export default function About() {
  return (
    <div className="flex max-lg:px-3 flex-col text-[15px] lg:text-[16px] gap-y-4 relative p-4 cursor-default">
      <p
        data-wave
        className="font-roboto font-bold text-[24px] max-md:text-[19px]"
      >
        About Me
      </p>
      <p data-wave className=" z-20 font-roboto -mt-3 text-justify">
        I didn’t plan to dive deep into frontend dev, but here I am, hooked
        since 2020.{" "}
        <span className="font-semibold cursor-target font-roboto">
          It's pure magic to see ideas transform into interactive interfaces.
        </span>{" "}
        but I started wondering what happens behind the scenes. That curiosity{" "}
        <span className="font-semibold cursor-target font-roboto">
          led me to explore backend development,
        </span>{" "}
        and before I knew it, I was knee-deep in APIs and databases. Now, I’m
        having fun figuring out how to make both sides of the web work in
        harmony.
      </p>
      <p data-wave className="font-roboto z-20 text-justify">
        Right now, I’m a{" "}
        <span className="font-roboto cursor-target font-semibold">
          Product Engineer
        </span>{" "}
        at Marinachain while also rocking the role of{" "}
        <span className="font-roboto cursor-target font-semibold">
          Project Manager
        </span>{" "}
        in some different projects. I graduated from ITS with an Information
        Systems degree, and in 2027 I’m off to Bali for the{" "}
        <span className="font-roboto cursor-target font-semibold">
          Apple Developer Academy
        </span>
        , still working while I’m there. I love mixing tech with management
        whether it’s aligning timelines, brainstorming ideas, or making sure
        things don’t go off the rails. I like it better when I get to do a bit
        of everything.
      </p>
      <p data-wave className="font-roboto z-20 text-justify">
        Outside of work, I’m trying all the things I didn’t get to in college:
        painting (my first beach turned out ugly), ice skating (I’ve lost count
        of the falls, and one is on video), yoga, pilates, and a lot more books.
      </p>
    </div>
  );
}
