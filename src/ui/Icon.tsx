// صفحه راست‌به‌چپ است؛ «بعدی» به چپ اشاره می‌کند
const paths = {
  next: 'M15 5l-7 7 7 7',
  prev: 'M9 5l7 7-7 7',
  play: 'M17 5v14L6 12z',
  pause: 'M8 5v14M16 5v14',
  replay: 'M5 12a7 7 0 1 0 2.5-5.4M5 4v4h4',
  shuffle: 'M4 7h4l8 10h4M4 17h4l2-2.500M14 9.500L16 7h4M18 5l2 2-2 2M18 15l2 2-2 2',
  check: 'M5 12.500l4.500 4.500L19 7.500',
  cross: 'M6 6l12 12M18 6L6 18',
  ask: 'M9 9a3 3 0 1 1 4.500 2.600c-1 .6-1.500 1.200-1.500 2.400M12 17.500v.1',
}

export const Icon = ({ name }: { name: keyof typeof paths }) => (
  <svg className={`icon icon-${name}`} viewBox="0 0 24 24" aria-hidden="true">
    <path d={paths[name]} />
  </svg>
)
