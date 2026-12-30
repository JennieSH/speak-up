const PATHS = {
  practice: <path d="M20 4H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h3v4l5-4h8a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1ZM8 9v3M12 7.5v6M16 9v3" />,
  capture: <path d="M12 20h9M4 20l1-4L16 5a2.1 2.1 0 0 1 3 3L8 19l-4 1ZM14 7l3 3" />,
  sentences: <path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01" />,
  settings: (
    <>
      <path d="M3 7h9M18 7h3M3 17h3M12 17h9" />
      <circle cx="15" cy="7" r="3" />
      <circle cx="9" cy="17" r="3" />
    </>
  ),
  again: <path d="M4 5v5h5M4.5 10A8 8 0 1 1 4 13" />,
  hard: <path d="M3 13c3-5 6-5 9-1s6 4 9-1" />,
  mic: <path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />,
  play: <path className="solid" d="M8 5.5v13l10.5-6.5Z" />,
  pause: <path d="M8.5 6v12M15.5 6v12" />,
  stop: <rect className="solid" x="7" y="7" width="10" height="10" rx="1.5" />,
  speak: <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5ZM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />,
  slow: <path d="M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16ZM12 8v4.5l3 1.5" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  add: <path d="M12 5v14M5 12h14" />,
  newest: <path d="M7 5v14M3 15l4 4 4-4M14 7h7M14 12h5M14 17h3" />,
  oldest: <path d="M7 19V5M3 9l4-4 4 4M14 7h3M14 12h5M14 17h7" />,
  down: <path d="m6 9 6 6 6-6" />,
  next: <path d="m9 6 6 6-6 6" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
}

export function Icon({ name }: { name: keyof typeof PATHS }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      {PATHS[name]}
    </svg>
  )
}
