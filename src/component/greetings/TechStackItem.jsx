import React, { useContext } from "react";
import { ThemeContext } from "../ThemeContext";

const TechStackItem = ({ icon, label }) => {
  const { isDark } = useContext(ThemeContext);
  return (
    <div className="flex bg-white/40 text-black justify-start items-center gap-2 px-2 py-1 min-h-[34px] max-lg:min-h-[30px] border border-gray-600">
      {icon && (
        <img
          src={`/images/stack/${icon}`}
          alt=""
          className={`w-6 h-6 max-lg:w-5 max-lg:h-5 ${isDark ? "glow" : ""}`}
        />
      )}
      <p className="font-roboto text-[14px] max-lg:text-[12px] text-black">{label}</p>
    </div>
  );
};

export default TechStackItem;
