import { useContext } from "react";
import { ThemeContext } from "../ThemeContext";
import TechStackItem from "./TechStackItem";
import { techStack } from "../../constant/techStack";

export default function TechStack() {
  const { isDark } = useContext(ThemeContext);

  return (
    <div
      className={`flex max-lg:px-3 flex-col justify-start items-start w-full text-[15px] p-4 gap-y-4 mt-12 cursor-default ${
        isDark
          ? "bg-[#17171b]/85 shadow-lg rounded-lg backdrop-blur-md border-white/10 border"
          : ""
      }`}
    >
      <p className="font-roboto font-bold text-[24px] max-md:text-[19px]">
        Stacks
      </p>
      <div className="w-full md:columns-2 gap-12 -mt-4">
        {techStack.map(({ title, items }) => (
          <div key={title} className="break-inside-avoid pb-4 md:pb-8">
            <p className="font-roboto text-[16px] font-medium lg:font-semibold mb-1">
              {title}
            </p>
            <div className="flex justify-start flex-wrap items-center gap-2">
              {items.map((item) => (
                <TechStackItem key={item.label} {...item} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
