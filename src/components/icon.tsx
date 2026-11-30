type IconName = "arrow" | "close" | "send";

const paths: Record<IconName, React.ReactNode> = {
  arrow: <path d="M7 17 17 7M8 7h9v9" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  send: (
    <>
      <path d="m21 3-7.5 18-3.3-7.2L3 10.5 21 3Z" />
      <path d="m10.2 13.8 4.2-4.2" />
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
