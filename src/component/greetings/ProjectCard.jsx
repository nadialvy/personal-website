import PropTypes from "prop-types";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

const ProjectCard = ({
  title,
  role,
  duration,
  description,
  link,
  techStack,
  bgImage,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const hasLink = link !== "-";

  useEffect(() => {
    if (!isModalOpen) return;
    const root = document.documentElement;
    const onKeyDown = (e) => e.key === "Escape" && setIsModalOpen(false);
    root.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      root.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isModalOpen]);

  const trimmedText = `${description.slice(0, 100)}...`;
  return (
    <>
      <li className="h-[100lvh] sticky top-0 grid content-center max-lg:px-3 pointer-events-none">
        <div className="card pointer-events-auto h-[80lvh] w-full origin-top flex flex-col overflow-hidden rounded-3xl max-lg:rounded-xl max-w-full grayscale hover:grayscale-0 transition-[filter] duration-300">
          <div
            className={`flex-1 min-h-0 w-full ${bgImage} bg-top bg-no-repeat bg-cover`}
          />

          <div className="w-full shrink-0 bg-[#141417] border-t border-white/10 p-6 max-lg:p-4 text-[14px]">
            <div className="flex w-full justify-between items-center gap-4 text-[14px] max-lg:text-[12px]">
              <p className="force-white opacity-70">{role}</p>
              <p className="force-white opacity-70 text-end">{duration}</p>
            </div>

            <div className="flex w-full justify-between items-center gap-4 mt-2 mb-3">
              <h2 className="text-white text-[24px] max-lg:text-[18px] font-semibold">
                {title}
              </h2>
              {hasLink && (
                <a
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 text-white max-lg:text-[12px] px-4 py-1 border border-white/50 hover:border-white hover:text-black hover:bg-white duration-150 transition-colors"
                >
                  View Project
                </a>
              )}
            </div>

            <p className="force-white opacity-90 leading-relaxed lg:hidden">
              {trimmedText}{" "}
              <button
                type="button"
                className="text-yellow-400 font-medium underline"
                onClick={() => setIsModalOpen(true)}
              >
                Read more
              </button>
            </p>
            <p className="force-white opacity-90 leading-relaxed hidden lg:block">
              {description}
            </p>

            <div className="flex w-full flex-wrap gap-2 mt-4">
              {techStack.map((tech) => (
                <span
                  key={tech}
                  className="text-white text-[10px] lg:text-[13px] bg-white/10 border border-white/25 px-3 py-[2px]"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
        </div>
      </li>

      {isModalOpen &&
        createPortal(
          // biome-ignore lint/a11y/useKeyWithClickEvents: <explanation>
          <div
            className="project-modal fixed inset-0 z-[60] flex px-3 items-center justify-center bg-black bg-opacity-60"
            onClick={() => setIsModalOpen(false)}
            data-lenis-prevent
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={title}
              className="bg-white rounded-xl p-6 max-w-lg w-full max-h-[85vh] overflow-y-auto text-black relative"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                aria-label="Close"
                onClick={() => setIsModalOpen(false)}
                className="absolute top-2 right-2 px-2 text-gray-500 hover:text-black text-xl font-bold"
              >
                &times;
              </button>
              <h3 className="text-xl font-semibold mb-4">{title}</h3>
              <p className="text-justify whitespace-pre-line text-[14px]">
                {description}
              </p>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
};

ProjectCard.propTypes = {
  title: PropTypes.string.isRequired,
  role: PropTypes.string.isRequired,
  duration: PropTypes.string.isRequired,
  description: PropTypes.string.isRequired,
  link: PropTypes.string.isRequired,
  techStack: PropTypes.arrayOf(PropTypes.string).isRequired,
  bgImage: PropTypes.string.isRequired,
};

export default ProjectCard;
