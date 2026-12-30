import { useEffect, useRef } from "react";
import { SectionLine } from "./CanvasGrid";
import SoundToggle from "./SoundToggle";
import socialMediaLinks from "../../constant/socialMediaLink";
import { sound } from "../../utils/sound";

const constellations = [
  ["gmail", "Gmail"],
  ["medium", "Medium"],
  ["cv", "CV"],
  ["github", "GitHub"],
  ["linkedin", "LinkedIn"],
  ["instagram", "Instagram"],
];

const magnitudes = [8, 6, 4, 3, 2, 1];

const hrefOf = (name) => socialMediaLinks.find(({ alt }) => alt === name).href;

function Constellation({ figure, href, children, ...props }) {
  const isMail = href.startsWith("mailto:");
  return (
    <a
      href={href}
      target={isMail ? undefined : "_blank"}
      rel={isMail ? undefined : "noopener noreferrer"}
      draggable={false}
      data-figure={figure}
      onClick={() => sound.play("open")}
      className="sky__link"
      {...props}
    >
      <span className="sky__hit" />
      <span className="sky__frame">
        <i />
        <i />
        <i />
        <i />
      </span>
      {children}
    </a>
  );
}

export default function Footer() {
  const rootRef = useRef(null);

  useEffect(() => {
    let active = true;
    let destroy;
    const load = async () => {
      const { default: prepareSky } = await import("./sky/createSky");
      if (!active) return;
      const start = await prepareSky(rootRef.current);
      if (active) destroy = start();
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        // without the chart the links stay as a plain list
        load().catch(() => {});
      },
      { rootMargin: "200% 0px" },
    );
    observer.observe(rootRef.current);

    return () => {
      active = false;
      observer.disconnect();
      destroy?.();
    };
  }, []);

  return (
    <div className="relative w-full">
      <footer ref={rootRef} className="sky" aria-label="Contact">
        <canvas data-sky="stars" aria-hidden="true" />
        <canvas data-sky="chart" aria-hidden="true" />
        <h2 className="sky__title">say hi</h2>
        <span
          data-sky="pole"
          data-cursor="hold still"
          className="sky__pole"
          aria-hidden="true"
        />
        <nav data-sky="links" aria-label="Contact links">
          {constellations.map(([figure, name]) => (
            <Constellation
              key={figure}
              figure={figure}
              href={hrefOf(name)}
              data-cursor="open"
            >
              <span className="sky__name">
                {name}
                <small aria-hidden="true" />
              </span>
            </Constellation>
          ))}
          <Constellation
            figure="hi"
            href={hrefOf("Gmail")}
            data-cursor="hi"
            tabIndex={-1}
            aria-hidden="true"
          />
        </nav>
        <div data-sky="legend" className="sky__legend" aria-hidden="true">
          {magnitudes.map((size, i) => (
            <span key={size}>
              <i style={{ width: size, height: size }} />
              {i + 1}
            </span>
          ))}
          <span>mag</span>
        </div>
        <p data-sky="note" className="sky__note">
          Constellations not found in any catalogue.
        </p>
        <div className="lg:hidden absolute top-1 right-1">
          <SoundToggle />
        </div>
      </footer>
      <SectionLine label="04 contact" />
    </div>
  );
}
