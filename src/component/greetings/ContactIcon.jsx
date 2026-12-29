const icons = {
  GitHub: (
    <path
      fill="currentColor"
      d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"
    />
  ),
  Gmail: (
    <path
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      d="M2.2,14V3.6L8,8.6L13.8,3.6V14"
    />
  ),
  LinkedIn: (
    <g fill="currentColor">
      <circle cx="2.6" cy="2.8" r="1.9" />
      <path d="M1,6H4.2V15H1ZM6.3,6H9.3V7.2C10,6.2 11,5.8 12,5.8C14.4,5.8 15.4,7.4 15.4,9.8V15H12.2V10.3C12.2,9.1 11.8,8.5 10.9,8.5C10,8.5 9.5,9.2 9.5,10.3V15H6.3Z" />
    </g>
  ),
  Instagram: (
    <>
      <g fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="1.2" y="1.2" width="13.6" height="13.6" rx="4" />
        <circle cx="8" cy="8" r="3" />
      </g>
      <circle cx="11.8" cy="4.2" r="1.1" fill="currentColor" />
    </>
  ),
  Medium: (
    <g fill="currentColor">
      <circle cx="4.6" cy="8" r="4.4" />
      <ellipse cx="11.4" cy="8" rx="2.1" ry="4.2" />
      <ellipse cx="15.1" cy="8" rx=".8" ry="3.7" />
    </g>
  ),
};

export default function ContactIcon({ name, size }) {
  if (!icons[name]) return null;
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      className="shrink-0 overflow-visible"
      aria-hidden="true"
    >
      {icons[name]}
    </svg>
  );
}
