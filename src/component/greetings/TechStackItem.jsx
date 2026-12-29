const TechStackItem = ({ icon, label }) => {
  return (
    <div
      data-wave
      className="flex justify-start items-center gap-2 px-2 py-1 min-h-[34px] max-lg:min-h-[30px] border border-ink/60"
    >
      {icon && (
        <img
          src={`/images/stack/${icon}`}
          alt=""
          className="ink-icon w-6 h-6 max-lg:w-5 max-lg:h-5"
        />
      )}
      <p className="font-roboto text-[14px] max-lg:text-[12px]">{label}</p>
    </div>
  );
};

export default TechStackItem;
