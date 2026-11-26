const P: Record<string, string> = {
  bag: 'M5 8h14l-1 12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1z M9 8V6a3 3 0 0 1 6 0v2',
  send: 'M22 2 11 13 M22 2l-7 20-4-9-9-4z',
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  land: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z M9 4v14 M15 6v14',
  car: 'M5 16l1.5-5.5A2 2 0 0 1 8.4 9h7.2a2 2 0 0 1 1.9 1.5L19 16 M3 16h18v3H3z M7 19v1 M17 19v1',
  tech: 'M4 5h16v11H4z M2 19h20',
  sofa: 'M4 11V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3 M3 11a2 2 0 0 1 2 2v2h14v-2a2 2 0 0 1 2-2 M5 15v3 M19 15v3',
  grid: 'M4 4h7v9H4z M13 4h7v5h-7z M13 11h7v9h-7z M4 15h7v5H4z',
  shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z M9 12l2 2 4-4',
  chat: 'M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l1.9-5.6A8.4 8.4 0 1 1 21 11.5Z',
  phone: 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z',
  pin: 'M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z M12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  search: 'M21 21l-4.3-4.3 M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z',
  heart: 'M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z',
  menu: 'M4 6h16 M4 12h16 M4 18h16',
  check: 'M20 6 9 17l-5-5',
  plus: 'M12 5v14 M5 12h14',
  list: 'M8 6h13 M8 12h13 M8 18h13 M3 6h.01 M3 12h.01 M3 18h.01',
  user: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M4 21c0-4 3.5-6 8-6s8 2 8 6',
  users: 'M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M2 21c0-4 3-6 7-6s7 2 7 6 M17 4a4 4 0 0 1 0 7 M22 21c0-3-1.5-5-4-5.5',
  wallet: 'M3 7a2 2 0 0 1 2-2h14v4 M3 7v11a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1V9a1 1 0 0 0-1-1H5a2 2 0 0 1-2-1z M17 14h.01',
  sliders: 'M4 6h10 M18 6h2 M4 12h4 M12 12h8 M4 18h12 M14 4v4 M8 10v4 M16 16v4',
  zap: 'M13 2 4 14h7l-1 8 9-12h-7z',
  clock: 'M12 7v5l3 2 M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
  camera: 'M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z M12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
  upload: 'M12 16V4 M7 9l5-5 5 5 M4 20h16',
  flag: 'M5 21V4 M5 4h13l-2 4 2 4H5',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  shop: 'M3 9l1.5-5h15L21 9 M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0 M5 12v8h14v-8',
  building: 'M4 21V4a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v17 M15 9h4a1 1 0 0 1 1 1v11 M3 21h18 M8 7h3 M8 11h3 M8 15h3',
  swap: 'M7 4 3 8l4 4 M3 8h14 M17 20l4-4-4-4 M21 16H7',
  bed: 'M3 19V6 M3 15h18v4 M21 15v-3a3 3 0 0 0-3-3h-7v6 M7 9.5a1.75 1.75 0 1 0 0 3.5 1.75 1.75 0 0 0 0-3.5z',
  calendar: 'M4 6h16v15H4z M4 10h16 M8 3v4 M16 3v4',
  suitcase: 'M4 8h16v12H4z M9 8V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3 M9 8v12 M15 8v12',
  gavel: 'M14.5 12.5 7 20a2.1 2.1 0 0 1-3-3l7.5-7.5 M16 16l6-6 M8 8l6-6 M9 7l8 8 M21 11l-8-8',
  key: 'M14 4a6 6 0 1 1-4.7 9.7L3 20v1h3v-2h2v-2h2l1.3-1.3A6 6 0 0 1 14 4z M16 8h.01',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 11v5 M12 8h.01',
  chevR: 'M9 6l6 6-6 6', chevL: 'M15 6l-6 6 6 6', chevD: 'M6 9l6 6 6-6', x: 'M6 6l12 12 M18 6 6 18',
  mail: 'M3 5h18v14H3z M3 6l9 7 9-7', globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M3 12h18 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18',
};
export function Icon({ name, size = 20, className = '', fill = 'none', stroke = 'currentColor', sw = 1.7 }: { name: string; size?: number; className?: string; fill?: string; stroke?: string; sw?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={'shrink-0 ' + className}>
      <path d={P[name] ?? P.info} />
    </svg>
  );
}
