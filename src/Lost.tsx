/** The nought in 404. */
export function Zero() {
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <clipPath id="earth">
        <circle cx="100" cy="100" r="99" />
      </clipPath>
      <g clipPath="url(#earth)">
        <circle cx="100" cy="100" r="99" fill="#6fb35a" />
        <circle cx="100" cy="100" r="88" fill="#a9592d" />
        <circle cx="100" cy="100" r="70" fill="#dd6a2c" />
        <circle cx="100" cy="100" r="46" fill="#ffab38" />
        <circle cx="100" cy="100" r="22" fill="#fff0b0" />
        <rect className="shaft" x="88" y="-4" width="24" height="208" rx="12" fill="#21140c" />
      </g>
      <circle className="digger" cx="100" cy="0" r="8" fill="#ffc72e" />
    </svg>
  )
}

/** What lies behind it. */
export function Scene() {
  return (
    <svg viewBox="0 0 1440 400" preserveAspectRatio="none" style={{ height: '100%' }}>
      <path d="M0 130q360-40 720 0t720 0V400H0Z" fill="#21140c" opacity="0.2" />
      <path d="M0 260q360 40 720 0t720 0V400H0Z" fill="#21140c" opacity="0.28" />
    </svg>
  )
}
