/** The site's mark, the same shape as public/favicon.svg. */
export function Mark() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path fill="currentColor" d="M24.5 5.1V37a7.5 7.5 0 0 0 15 0V5.1a28 28 0 1 1-15 0Z"/>
      <circle fill="var(--mark, #ffb23e)" cx="32" cy="32" r="4.5"/>
    </svg>
  )
}
