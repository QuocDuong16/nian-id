type IconName =
  | "arrow"
  | "orbit"
  | "galaxy"
  | "home"
  | "user"
  | "max"
  | "close"
  | "message"
  | "send"
  | "play"
  | "pause"
  | "prev"
  | "next"
  | "volume"
  | "label"
  | "asteroids"
  | "clock"
  | "rewind"
  | "sliders";

const paths: Record<IconName, React.ReactNode> = {
  arrow: <path d="M7 17 17 7M8 7h9v9" />,
  orbit: (
    <>
      <circle cx="12" cy="12" r="2.5" />
      <path d="M4.4 8.4c-1.8 3.1.2 7.7 4.5 10.2s9.3 1.8 11.1-1.3-.2-7.7-4.5-10.2S6.2 5.3 4.4 8.4Z" />
    </>
  ),
  galaxy: (
    <>
      <path d="M20 12c0 3.9-5.1 7-10.2 5.7-4-1-6.5-4.8-4.8-7.8C6.6 7 11.5 5.8 15 7.7c2.6 1.4 3.3 4.2 1.9 6.1-1.2 1.7-4.1 2.4-6.1 1.1-1.5-1-1.7-2.8-.8-3.9.7-.9 2.2-1.1 3-.4" />
      <circle cx="12.5" cy="12.2" r="1" />
    </>
  ),
  home: <path d="M4 12a8 8 0 1 0 2.3-5.7L4 8.6M4 4v4.6h4.6" />,
  user: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5.5 20c.5-4 2.7-6 6.5-6s6 2 6.5 6" />
    </>
  ),
  max: <path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  message: (
    <>
      <path d="M20 15a3 3 0 0 1-3 3H9l-5 3v-6a3 3 0 0 1-1-2.2V7a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3Z" />
      <path d="M8 9h8M8 13h5" />
    </>
  ),
  send: (
    <>
      <path d="m21 3-7.5 18-3.3-7.2L3 10.5 21 3Z" />
      <path d="m10.2 13.8 4.2-4.2" />
    </>
  ),
  play: <path d="m9 6 9 6-9 6Z" />,
  pause: <path d="M9 7v10M15 7v10" />,
  prev: <path d="M7 6v12M18 7l-8 5 8 5Z" />,
  next: <path d="M17 6v12M6 7l8 5-8 5Z" />,
  volume: <path d="M5 10v4h3l4 4V6L8 10H5ZM16 9c1.6 1.7 1.6 4.3 0 6M19 6c3.4 3.3 3.4 8.7 0 12" />,
  label: (
    <>
      <path d="M4 5h10l6 6-9 9-7-7Z" />
      <circle cx="9" cy="10" r="1" />
    </>
  ),
  asteroids: (
    <>
      <path d="M3.5 14c3.4-3.3 11.7-5.2 17-2.8" />
      <circle cx="6.5" cy="11.6" r="1.4" />
      <circle cx="12.4" cy="9.6" r="1" />
      <circle cx="17.8" cy="10.2" r="1.7" />
      <circle cx="10" cy="15.6" r="0.8" />
      <circle cx="15.3" cy="14.2" r="1.1" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  rewind: <path d="M4 5v14M20 6l-9 6 9 6Z" />,
  sliders: (
    <>
      <path d="M4 7h9M17.5 7H20M4 12h4M12 12h8M4 17h11M19 17h1" />
      <circle cx="15" cy="7" r="1.8" />
      <circle cx="10" cy="12" r="1.8" />
      <circle cx="17" cy="17" r="1.8" />
    </>
  ),
};

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}
